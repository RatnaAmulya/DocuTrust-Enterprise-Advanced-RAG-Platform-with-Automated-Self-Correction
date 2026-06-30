import json
from fastapi import APIRouter, HTTPException, Depends, status
from fastapi.responses import StreamingResponse, Response
from pydantic import BaseModel
from typing import Optional, List
from fpdf import FPDF
import io
from app.database import db
from app.security import get_current_user_id
from app.services.rag_service import rag_service

router = APIRouter(prefix="/api/chat", tags=["chat"])

class SessionCreate(BaseModel):
    title: str

class QueryRequest(BaseModel):
    session_id: str
    query: str

class MessageResponse(BaseModel):
    role: str
    content: str
    citations: Optional[List[dict]] = []
    confidence: Optional[float] = 100.0
    query_rewritten: Optional[str] = None
    steps: Optional[List[dict]] = []
    created_at: str

# Sessions routes
@router.post("/sessions", status_code=status.HTTP_201_CREATED)
async def create_session(session_in: SessionCreate, user_id: str = Depends(get_current_user_id)):
    session_dict = {
        "user_id": user_id,
        "title": session_in.title
    }
    new_sess = await db.create_chat_session(session_dict)
    await db.log_activity(user_id, "chat_create", f"Created chat session: {session_in.title}")
    return new_sess

@router.get("/sessions")
async def list_sessions(user_id: str = Depends(get_current_user_id)):
    return await db.list_chat_sessions(user_id)

@router.delete("/sessions/{session_id}")
async def delete_session(session_id: str, user_id: str = Depends(get_current_user_id)):
    deleted = await db.delete_chat_session(session_id, user_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found or access denied."
        )
    return {"message": "Chat session deleted successfully."}

@router.get("/sessions/{session_id}/messages")
async def get_session_messages(session_id: str, user_id: str = Depends(get_current_user_id)):
    session = await db.get_chat_session(session_id)
    if not session or session["user_id"] != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found or access denied."
        )
    return await db.get_chat_messages(session_id)

# Stream Query Route
@router.post("/query")
async def query_rag(req: QueryRequest, user_id: str = Depends(get_current_user_id)):
    session = await db.get_chat_session(req.session_id)
    if not session or session["user_id"] != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found or access denied."
        )

    # 1. Save user query message to DB
    user_message = {
        "session_id": req.session_id,
        "role": "user",
        "content": req.query,
        "citations": [],
        "confidence": 100.0,
        "query_rewritten": None,
        "steps": []
    }
    await db.add_chat_message(user_message)

    # 2. Get streaming response generator from RAG service
    async def sse_event_generator():
        full_content = ""
        citations = []
        confidence = 100.0
        query_rewritten = None
        steps = []
        
        async for chunk_str in rag_service.query(user_id, req.query, req.session_id):
            try:
                data = json.loads(chunk_str.strip())
                if data["type"] == "steps":
                    steps = data["data"]
                elif data["type"] == "content":
                    full_content += data["data"]
                elif data["type"] == "metadata":
                    citations = data["data"].get("citations") or []
                    confidence = data["data"].get("confidence") or 100.0
                    query_rewritten = data["data"].get("query_rewritten")
            except Exception:
                pass
            yield f"data: {chunk_str.strip()}\n\n"

        # 3. Save assistant message after stream finishes
        assistant_message = {
            "session_id": req.session_id,
            "role": "assistant",
            "content": full_content,
            "citations": citations,
            "confidence": float(confidence),
            "query_rewritten": query_rewritten,
            "steps": steps
        }
        await db.add_chat_message(assistant_message)
        
        # Log activity
        await db.log_activity(user_id, "chat_query", f"Asked question: '{req.query[:40]}...'")

    return StreamingResponse(sse_event_generator(), media_type="text/event-stream")

# PDF export route
@router.get("/export/{session_id}")
async def export_chat_pdf(session_id: str, user_id: str = Depends(get_current_user_id)):
    session = await db.get_chat_session(session_id)
    if not session or session["user_id"] != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found or access denied."
        )
        
    messages = await db.get_chat_messages(session_id)
    
    # Generate PDF
    pdf = FPDF()
    pdf.add_page()
    
    # Set margin
    pdf.set_margins(15, 15, 15)
    
    # Font
    pdf.add_font("Helvetica", "", style="")
    pdf.add_font("Helvetica", "B", style="B")
    
    # Header
    pdf.set_font("Helvetica", "B", 20)
    pdf.set_text_color(26, 37, 48) # Dark blue/gray
    pdf.cell(0, 15, "DocuTrust RAG Chat Export", ln=True, align="C")
    
    pdf.set_font("Helvetica", "", 10)
    pdf.set_text_color(100, 110, 120)
    pdf.cell(0, 5, f"Session Title: {session['title']}", ln=True, align="C")
    pdf.cell(0, 5, f"Date Exported: {session['updated_at'][:10]}", ln=True, align="C")
    pdf.ln(10)
    
    # Divider line
    pdf.set_draw_color(220, 225, 230)
    pdf.line(15, 45, 195, 45)
    pdf.ln(5)
    
    for msg in messages:
        role = msg["role"]
        content = msg["content"]
        
        if role == "user":
            pdf.set_font("Helvetica", "B", 11)
            pdf.set_text_color(40, 116, 240) # Indigo blue
            pdf.cell(0, 8, "User Question:", ln=True)
            pdf.set_font("Helvetica", "", 10.5)
            pdf.set_text_color(40, 40, 40)
            pdf.multi_cell(0, 6, content)
            pdf.ln(4)
        else:
            pdf.set_font("Helvetica", "B", 11)
            pdf.set_text_color(16, 124, 65) # Green / AI Accent
            confidence = msg.get("confidence") or 100
            pdf.cell(0, 8, f"DocuTrust AI response ({confidence:.0f}% confidence):", ln=True)
            pdf.set_font("Helvetica", "", 10.5)
            pdf.set_text_color(45, 45, 45)
            pdf.multi_cell(0, 6, content)
            
            # Print citations if present
            citations = msg.get("citations") or []
            if citations:
                pdf.ln(2)
                pdf.set_font("Helvetica", "B", 9)
                pdf.set_text_color(120, 120, 120)
                pdf.cell(0, 5, "Sources Cited:", ln=True)
                pdf.set_font("Helvetica", "", 8.5)
                for c in citations:
                    pdf.multi_cell(0, 5, f"[{c['id']}] Document: {c['source']} (Page {c['page']})")
            
            pdf.ln(8)
            
        # Draw a subtle separator
        pdf.set_draw_color(240, 242, 245)
        pdf.cell(0, 1, "", border="T", ln=True)
        pdf.ln(4)
        
    pdf_output = io.BytesIO()
    pdf_data = pdf.output(dest="S")
    
    return Response(
        content=bytes(pdf_data),
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename=docutrust_export_{session_id[:8]}.pdf"
        }
    )
