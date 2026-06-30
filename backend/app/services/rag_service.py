import os
import json
import re
import logging
from typing import List, Dict, Any, AsyncGenerator
from langchain_google_genai import ChatGoogleGenerativeAI
from app.config import settings
from app.services.vector_store import vector_store_manager

logger = logging.getLogger("docutrust.rag_service")

class RAGService:
    def __init__(self):
        self._llm = None
        self._llm_initialized = False

    def _init_llm(self):
        if self._llm_initialized:
            return
            
        api_key = settings.GEMINI_API_KEY
        if not api_key:
            logger.warning("GEMINI_API_KEY is not set. RAG service will run in DEMO/MOCK mode.")
            self._llm = None
        else:
            try:
                # We use gemini-1.5-flash for fast responses
                self._llm = ChatGoogleGenerativeAI(
                    model="gemini-1.5-flash",
                    google_api_key=api_key,
                    temperature=0.2
                )
                self._llm_initialized = True
                logger.info("LangChain Gemini LLM initialized successfully.")
            except Exception as e:
                logger.error(f"Failed to initialize Gemini LLM: {e}")
                self._llm = None

    async def generate_summary(self, filename: str, doc_text: str) -> str:
        self._init_llm()
        if not self._llm:
            # Fallback simple summary
            words = doc_text.split()
            preview = " ".join(words[:45])
            return f"Preview of {filename}: {preview}... [Add GEMINI_API_KEY for a detailed summary]"
            
        prompt = (
            f"You are an expert document analyst. Provide a professional, concise summary (3-4 sentences) "
            f"of the document '{filename}' based on the following text content. Focus on the main topics, "
            f"intended audience, and key findings. Do not include any introductory remarks like 'Sure, here is'.\n\n"
            f"Content:\n{doc_text[:10000]}"
        )
        
        try:
            response = await self._llm.ainvoke(prompt)
            return response.content.strip()
        except Exception as e:
            logger.error(f"Error generating summary: {e}")
            return f"Summary unavailable due to error. Content preview: {doc_text[:200]}..."

    async def query(self, user_id: str, query_text: str, session_id: str) -> AsyncGenerator[str, None]:
        self._init_llm()
        steps = []
        
        # 1. Retrieve initial chunks
        steps.append({"type": "info", "message": f"Initiating search for query: '{query_text}'"})
        chunks = vector_store_manager.search(user_id, query_text, k=5, hybrid=True)
        
        if not chunks:
            steps.append({"type": "error", "message": "No relevant document chunks found in your library."})
            yield json.dumps({"type": "steps", "data": steps}) + "\n"
            yield json.dumps({"type": "content", "data": "I couldn't find any documents in your library. Please upload a document first."}) + "\n"
            yield json.dumps({"type": "metadata", "data": {"confidence": 0, "citations": []}}) + "\n"
            return
            
        steps.append({"type": "info", "message": f"Retrieved {len(chunks)} chunks using keyword-semantic hybrid search."})
        
        # 2. Evaluate relevance
        relevant_chunks = []
        rewritten_query = None
        
        if not self._llm:
            # Mock / Demo Flow
            steps.append({"type": "grade", "message": "[DEMO MODE] Evaluating retrieval relevance..."})
            steps.append({"type": "grade", "message": "[DEMO MODE] All chunks accepted. Retrieval quality is high."})
            relevant_chunks = chunks
        else:
            steps.append({"type": "grade", "message": "Evaluating retrieval relevance of chunks using Gemini..."})
            
            # Format chunks for evaluation
            chunks_input = ""
            for i, c in enumerate(chunks):
                chunks_input += f"ID: {i}\nContent: {c['text'][:300]}...\n---\n"
                
            eval_prompt = (
                f"You are a retriever evaluator. Evaluate the relevance of the following retrieved document chunks to the user's question.\n"
                f"Question: {query_text}\n\n"
                f"Chunks:\n{chunks_input}\n"
                f"Output a JSON object mapping the chunk index ID (e.g. \"0\", \"1\", etc.) to either \"YES\" or \"NO\".\n"
                f"Use \"YES\" if the chunk contains information directly relevant or helpful to answering the question, and \"NO\" otherwise.\n"
                f"Format your response strictly as a JSON object, without markdown blocks or other text. Example:\n"
                f"{{\n  \"0\": \"YES\",\n  \"1\": \"NO\"\n}}"
            )
            
            try:
                eval_res = await self._llm.ainvoke(eval_prompt)
                clean_json = eval_res.content.strip()
                if "```json" in clean_json:
                    clean_json = clean_json.split("```json")[1].split("```")[0].strip()
                elif "```" in clean_json:
                    clean_json = clean_json.split("```")[1].split("```")[0].strip()
                
                grades = json.loads(clean_json)
                
                for idx, chunk in enumerate(chunks):
                    grade = grades.get(str(idx)) or grades.get(idx) or "NO"
                    if grade == "YES":
                        relevant_chunks.append(chunk)
                        
                rel_pct = (len(relevant_chunks) / len(chunks)) * 100
                steps.append({"type": "grade", "message": f"Relevance assessment: {len(relevant_chunks)}/{len(chunks)} chunks are relevant ({rel_pct:.0f}%)."})
                
                # Self-correction check (Threshold: 50%)
                if rel_pct < 50:
                    steps.append({"type": "warning", "message": f"Relevance score ({rel_pct:.0f}%) is below threshold. Triggering query rewrite self-correction..."})
                    
                    rewrite_prompt = (
                        f"You are a search query optimizer. The user asked: '{query_text}'.\n"
                        f"The initial document retrieval yielded low relevance results.\n"
                        f"Rewrite this query to be more descriptive, expand technical terms, and include synonyms that would improve vector database search. "
                        f"Provide ONLY the rewritten query text. Do not write any explanations."
                    )
                    
                    rewrite_res = await self._llm.ainvoke(rewrite_prompt)
                    rewritten_query = rewrite_res.content.strip()
                    steps.append({"type": "rewrite", "message": f"Rewrote query to: '{rewritten_query}'"})
                    
                    # Second retrieval
                    steps.append({"type": "info", "message": "Executing second retrieval phase..."})
                    new_chunks = vector_store_manager.search(user_id, rewritten_query, k=5, hybrid=True)
                    
                    # Merge unique chunks
                    existing_texts = {c["text"].lower().strip() for c in relevant_chunks}
                    added_count = 0
                    for nc in new_chunks:
                        nc_text_clean = nc["text"].lower().strip()
                        if nc_text_clean not in existing_texts:
                            relevant_chunks.append(nc)
                            existing_texts.add(nc_text_clean)
                            added_count += 1
                            
                    steps.append({"type": "info", "message": f"Second retrieval added {added_count} new chunks to the context pool."})
                else:
                    steps.append({"type": "grade", "message": "Retrieval quality verified. Proceeding to answer generation."})
                    
            except Exception as e:
                logger.error(f"Error in self-correction evaluation: {e}")
                steps.append({"type": "error", "message": f"Self-correction pipeline encountered an error: {e}. Falling back to initial chunks."})
                relevant_chunks = chunks

        # Yield steps so far
        yield json.dumps({"type": "steps", "data": steps}) + "\n"

        # 3. Answer Generation
        citations = []
        for idx, chunk in enumerate(relevant_chunks):
            citation_id = idx + 1
            meta = chunk["metadata"]
            citations.append({
                "id": citation_id,
                "source": meta.get("source"),
                "page": meta.get("page"),
                "text": chunk["text"]
            })

        context_blocks = ""
        for i, c in enumerate(relevant_chunks):
            context_blocks += f"[{i+1}] Source: {c['metadata'].get('source')} Page: {c['metadata'].get('page')}\nContent: {c['text']}\n\n"

        if not self._llm:
            # Simulated answer for demo
            yield json.dumps({"type": "content", "data": "**[DEMO MODE - GEMINI API KEY MISSING]**\n\nI am running in demo mode. Here are the text extracts retrieved from your documents:\n\n"}) + "\n"
            for c in citations:
                yield json.dumps({"type": "content", "data": f"- **[{c['id']}] {c['source']} (Page {c['page']})**\n  > *{c['text'][:250]}...*\n\n"}) + "\n"
            
            yield json.dumps({"type": "content", "data": "To activate live LLM answers and see query rewriting and self-correction in action, please set a valid `GEMINI_API_KEY`."}) + "\n"
            yield json.dumps({"type": "metadata", "data": {"confidence": 75, "citations": citations, "query_rewritten": rewritten_query}}) + "\n"
            return

        # Prompt for Gemini
        system_prompt = (
            "You are DocuTrust AI, a professional enterprise-grade QA system. "
            "Your goal is to answer the user's question accurately using ONLY the provided document chunks.\n"
            "Rules:\n"
            "1. Be extremely objective and professional. Do not say 'Based on the text' or 'In the provided document'.\n"
            "2. Use inline citations using bracket numbers corresponding to the context blocks (e.g. [1], [2], or [1][3]) whenever you state a fact from that chunk.\n"
            "3. If the context does not contain enough information to answer the question, state: 'The uploaded documents do not contain sufficient information to answer this question.' and do not try to make up an answer.\n"
            "4. Start your response with a line matching: 'CONFIDENCE: <number between 0 and 100>'\n"
            "5. After that, write 'ANSWER:' and then the markdown formatted answer text.\n\n"
            f"Context:\n{context_blocks}\n"
            f"Question: {query_text}"
        )

        try:
            # We stream the response
            confidence_extracted = 90
            answer_started = False
            confidence_buffer = ""
            
            async for chunk in self._llm.astream(system_prompt):
                content = chunk.content
                if not answer_started:
                    confidence_buffer += content
                    # Look for "ANSWER:"
                    if "ANSWER:" in confidence_buffer:
                        # Extract confidence
                        conf_match = re.search(r'CONFIDENCE:\s*(\d+)', confidence_buffer, re.IGNORECASE)
                        if conf_match:
                            try:
                                confidence_extracted = int(conf_match.group(1))
                            except:
                                pass
                        
                        # Send remaining text
                        remaining = confidence_buffer.split("ANSWER:")[1]
                        if remaining.strip():
                            yield json.dumps({"type": "content", "data": remaining}) + "\n"
                        answer_started = True
                else:
                    yield json.dumps({"type": "content", "data": content}) + "\n"
            
            # Send final metadata
            yield json.dumps({"type": "metadata", "data": {
                "confidence": confidence_extracted,
                "citations": citations,
                "query_rewritten": rewritten_query
            }}) + "\n"

        except Exception as e:
            logger.error(f"Error streaming Gemini response: {e}")
            yield json.dumps({"type": "content", "data": f"\n\nError during generation: {e}"}) + "\n"
            yield json.dumps({"type": "metadata", "data": {"confidence": 0, "citations": citations}}) + "\n"

rag_service = RAGService()
