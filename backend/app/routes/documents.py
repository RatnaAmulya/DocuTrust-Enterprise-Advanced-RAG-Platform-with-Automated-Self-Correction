import os
import json
import shutil
from typing import List
from fastapi import APIRouter, HTTPException, UploadFile, File, Depends, status
from app.config import settings
from app.database import db
from app.security import get_current_user_id
from app.services.doc_processor import DocumentProcessor
from app.services.vector_store import vector_store_manager
from app.services.rag_service import rag_service

router = APIRouter(prefix="/api/documents", tags=["documents"])

# Ensure uploads dir exists helper
def get_user_upload_dir(user_id: str) -> str:
    path = os.path.join(settings.STORAGE_DIR, "uploads", user_id)
    os.makedirs(path, exist_ok=True)
    return path

# Read and write chunks helper
def get_user_chunks_file(user_id: str) -> str:
    path = os.path.join(settings.STORAGE_DIR, "vector_store", user_id)
    os.makedirs(path, exist_ok=True)
    return os.path.join(path, "chunks.json")

def load_user_chunks(user_id: str) -> List[dict]:
    filepath = get_user_chunks_file(user_id)
    if os.path.exists(filepath):
        try:
            with open(filepath, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return []
    return []

def save_user_chunks(user_id: str, chunks: List[dict]):
    filepath = get_user_chunks_file(user_id)
    with open(filepath, "w", encoding="utf-8") as f:
        json.dump(chunks, f, indent=2, ensure_ascii=False)

@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    user_id: str = Depends(get_current_user_id)
):
    # Validate extension
    filename = file.filename
    ext = os.path.splitext(filename)[1].lower()
    if ext not in [".pdf", ".docx", ".doc", ".txt", ".md"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file extension. Only PDF, DOCX, and TXT are supported."
        )
        
    # Check if document already exists for user in DB
    existing_docs = await db.list_documents(user_id)
    if any(d["filename"].lower() == filename.lower() for d in existing_docs):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A document with this name already exists in your library."
        )

    # Save physical file
    user_dir = get_user_upload_dir(user_id)
    file_path = os.path.join(user_dir, filename)
    
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to save file: {e}"
        )

    try:
        # Extract text & chunk
        pages_content = DocumentProcessor.process_file(file_path, filename)
        chunks = DocumentProcessor.chunk_text(pages_content, filename)
        
        if not chunks:
            # Cleanup file
            if os.path.exists(file_path):
                os.remove(file_path)
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Document text extraction failed or file is empty."
            )

        # Generate summary using the RAG service
        full_raw_text = "\n\n".join(item["text"] for item in pages_content)
        summary = await rag_service.generate_summary(filename, full_raw_text)

        # Update local chunks JSON file
        existing_chunks = load_user_chunks(user_id)
        existing_chunks.extend(chunks)
        save_user_chunks(user_id, existing_chunks)

        # Update FAISS Index
        vector_store_manager.add_chunks(user_id, chunks)

        # Get file size
        size_bytes = os.path.getsize(file_path)

        # Save metadata to DB
        doc_metadata = {
            "user_id": user_id,
            "filename": filename,
            "file_type": ext[1:].upper(),
            "size_bytes": size_bytes,
            "chunk_count": len(chunks),
            "summary": summary
        }
        
        saved_doc = await db.create_document(doc_metadata)
        await db.log_activity(user_id, "doc_upload", f"Uploaded document: {filename} ({len(chunks)} chunks)")

        return saved_doc

    except Exception as e:
        # Cleanup file on error
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to process document: {str(e)}"
        )

@router.get("/list")
async def list_documents(user_id: str = Depends(get_current_user_id)):
    return await db.list_documents(user_id)

@router.delete("/{doc_id}")
async def delete_document(doc_id: str, user_id: str = Depends(get_current_user_id)):
    doc = await db.get_document(doc_id)
    if not doc or doc["user_id"] != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found or access denied."
        )
        
    filename = doc["filename"]

    # Delete physical file
    user_dir = get_user_upload_dir(user_id)
    file_path = os.path.join(user_dir, filename)
    if os.path.exists(file_path):
        os.remove(file_path)

    # Update local chunks JSON file, filtering out the deleted document's chunks
    existing_chunks = load_user_chunks(user_id)
    remaining_chunks = [c for c in existing_chunks if c["metadata"]["source"] != filename]
    save_user_chunks(user_id, remaining_chunks)

    # Rebuild FAISS index
    vector_store_manager.rebuild_index(user_id, remaining_chunks)

    # Delete from DB
    deleted = await db.delete_document(doc_id, user_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete document metadata from database."
        )

    await db.log_activity(user_id, "doc_delete", f"Deleted document: {filename}")
    return {"message": f"Successfully deleted {filename}"}
