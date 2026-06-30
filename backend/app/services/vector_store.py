import os
import shutil
import re
from typing import List, Dict, Any
from langchain_community.vectorstores import FAISS
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_core.documents import Document as LC_Document
from app.config import settings

class VectorStoreManager:
    def __init__(self):
        self._embeddings = None

    @property
    def embeddings(self):
        if self._embeddings is None:
            self._embeddings = HuggingFaceEmbeddings(
                model_name="sentence-transformers/all-MiniLM-L6-v2",
                model_kwargs={'device': 'cpu'}
            )
        return self._embeddings

    def get_index_path(self, user_id: str) -> str:
        return os.path.join(settings.STORAGE_DIR, "vector_store", user_id)

    def add_chunks(self, user_id: str, chunks: List[Dict[str, Any]]):
        if not chunks:
            return
            
        lc_docs = [
            LC_Document(
                page_content=chunk["text"],
                metadata=chunk["metadata"]
            )
            for chunk in chunks
        ]
        
        index_path = self.get_index_path(user_id)
        if os.path.exists(os.path.join(index_path, "index.faiss")):
            # Load and append
            db = FAISS.load_local(index_path, self.embeddings, allow_dangerous_deserialization=True)
            db.add_documents(lc_docs)
            db.save_local(index_path)
        else:
            # Create new
            db = FAISS.from_documents(lc_docs, self.embeddings)
            db.save_local(index_path)

    def search(self, user_id: str, query: str, k: int = 5, hybrid: bool = True) -> List[Dict[str, Any]]:
        index_path = self.get_index_path(user_id)
        if not os.path.exists(os.path.join(index_path, "index.faiss")):
            return []
            
        db = FAISS.load_local(index_path, self.embeddings, allow_dangerous_deserialization=True)
        
        if hybrid:
            # For hybrid search, pull more candidates from FAISS, then rerank with keyword matches
            candidates = db.similarity_search_with_relevance_scores(query, k=k * 3)
            
            # Extract clean keyword terms from query
            query_words = set(re.findall(r'\w+', query.lower()))
            
            scored_candidates = []
            for doc, semantic_score in candidates:
                doc_text_lower = doc.page_content.lower()
                
                # Simple keyword score: fraction of query words present in the document chunk
                matches = sum(1 for word in query_words if word in doc_text_lower)
                keyword_score = matches / len(query_words) if query_words else 0.0
                
                # Normalize scores
                # FAISS relevance scores are cosine similarity (0 to 1 normally, but can be scaled)
                sem_score = max(0.0, min(1.0, float(semantic_score)))
                
                # Hybrid score = 70% Semantic + 30% Keyword Matching
                hybrid_score = (0.7 * sem_score) + (0.3 * keyword_score)
                
                scored_candidates.append({
                    "text": doc.page_content,
                    "metadata": doc.metadata,
                    "score": hybrid_score,
                    "semantic_score": sem_score,
                    "keyword_score": keyword_score
                })
            
            # Sort by hybrid score descending and pick top k
            scored_candidates.sort(key=lambda x: x["score"], reverse=True)
            return scored_candidates[:k]
        else:
            results = db.similarity_search_with_relevance_scores(query, k=k)
            return [
                {
                    "text": doc.page_content,
                    "metadata": doc.metadata,
                    "score": float(score),
                    "semantic_score": float(score),
                    "keyword_score": 0.0
                }
                for doc, score in results
            ]

    def rebuild_index(self, user_id: str, all_chunks: List[Dict[str, Any]]):
        index_path = self.get_index_path(user_id)
        if os.path.exists(index_path):
            shutil.rmtree(index_path)
            
        if not all_chunks:
            return
            
        self.add_chunks(user_id, all_chunks)

vector_store_manager = VectorStoreManager()
