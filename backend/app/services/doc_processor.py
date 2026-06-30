import os
from typing import List, Dict, Any
from pypdf import PdfReader
import docx

class DocumentProcessor:
    @staticmethod
    def extract_text_from_pdf(file_path: str) -> List[Dict[str, Any]]:
        pages_content = []
        try:
            reader = PdfReader(file_path)
            for i, page in enumerate(reader.pages):
                text = page.extract_text() or ""
                pages_content.append({
                    "text": text.strip(),
                    "page": i + 1
                })
        except Exception as e:
            raise ValueError(f"Error reading PDF file: {e}")
        return pages_content

    @staticmethod
    def extract_text_from_docx(file_path: str) -> List[Dict[str, Any]]:
        try:
            doc = docx.Document(file_path)
            full_text = []
            for para in doc.paragraphs:
                if para.text.strip():
                    full_text.append(para.text.strip())
            combined_text = "\n\n".join(full_text)
            return [{"text": combined_text, "page": 1}]
        except Exception as e:
            raise ValueError(f"Error reading DOCX file: {e}")

    @staticmethod
    def extract_text_from_txt(file_path: str) -> List[Dict[str, Any]]:
        try:
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                text = f.read()
            return [{"text": text.strip(), "page": 1}]
        except Exception as e:
            raise ValueError(f"Error reading TXT file: {e}")

    @classmethod
    def process_file(cls, file_path: str, filename: str) -> List[Dict[str, Any]]:
        ext = os.path.splitext(filename)[1].lower()
        if ext == ".pdf":
            return cls.extract_text_from_pdf(file_path)
        elif ext in [".docx", ".doc"]:
            return cls.extract_text_from_docx(file_path)
        elif ext in [".txt", ".md"]:
            return cls.extract_text_from_txt(file_path)
        else:
            raise ValueError(f"Unsupported file format: {ext}")

    @staticmethod
    def chunk_text(pages_content: List[Dict[str, Any]], filename: str, chunk_size: int = 800, overlap: int = 100) -> List[Dict[str, Any]]:
        chunks = []
        chunk_idx = 0
        
        for item in pages_content:
            text = item["text"]
            page_num = item["page"]
            if not text:
                continue
                
            start = 0
            while start < len(text):
                end = start + chunk_size
                if end < len(text):
                    # Adjust chunk end to a clean boundary
                    boundary = -1
                    for search_char in ["\n\n", ". ", "? ", "! "]:
                        pos = text.rfind(search_char, end - overlap, end)
                        if pos != -1:
                            boundary = pos + len(search_char)
                            break
                    if boundary != -1:
                        end = boundary
                
                chunk_text = text[start:end].strip()
                if chunk_text:
                    chunks.append({
                        "id": f"{filename}_p{page_num}_c{chunk_idx}",
                        "text": chunk_text,
                        "metadata": {
                            "source": filename,
                            "page": page_num,
                            "chunk_index": chunk_idx
                        }
                    })
                    chunk_idx += 1
                
                start = end - overlap
                if start >= len(text) or end >= len(text):
                    break
        return chunks
