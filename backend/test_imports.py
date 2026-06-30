import sys
import os

print("--- Testing Python Modules Import for DocuTrust API ---")
try:
    import fastapi
    print("[OK] fastapi")
    import uvicorn
    print("[OK] uvicorn")
    import pydantic
    print("[OK] pydantic")
    import motor
    print("[OK] motor")
    import jose
    print("[OK] python-jose")
    import passlib
    print("[OK] passlib")
    import langchain
    print("[OK] langchain")
    import langchain_community
    print("[OK] langchain_community")
    import langchain_google_genai
    print("[OK] langchain_google_genai")
    import pypdf
    print("[OK] pypdf")
    import docx
    print("[OK] python-docx")
    import fpdf
    print("[OK] fpdf2")
    import faiss
    print("[OK] faiss")
except ImportError as e:
    print(f"[FAIL] Missing package: {e}")
    sys.exit(1)

print("\n--- Testing Local SQLite Fallback Database ---")
try:
    # Setup dummy env settings for import
    os.environ["GEMINI_API_KEY"] = "dummy_key"
    os.environ["MONGODB_URI"] = ""
    os.environ["STORAGE_DIR"] = "./storage_test"
    
    from app.database import db
    print(f"[OK] Database initialized. SQLite fallback path: {db.sqlite_path}")
    
    # Cleanup storage_test folder
    import shutil
    if os.path.exists("./storage_test"):
        shutil.rmtree("./storage_test")
        print("[OK] Cleaned up test database storage folder.")
except Exception as e:
    print(f"[FAIL] Database initialization failed: {e}")
    sys.exit(1)

print("\nAll imports and fallback database checks passed successfully!")
sys.exit(0)
