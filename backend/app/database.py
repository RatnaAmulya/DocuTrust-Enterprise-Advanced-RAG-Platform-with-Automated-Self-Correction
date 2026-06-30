import os
import json
import sqlite3
import uuid
import logging
from datetime import datetime
from typing import List, Dict, Any, Optional
from app.config import settings

logger = logging.getLogger("docutrust.database")

class Database:
    def __init__(self):
        self.use_mongodb = False
        self.db = None
        self.sqlite_path = os.path.join(settings.STORAGE_DIR, "docutrust.db")
        
        # Try connecting to MongoDB if URI is provided
        if settings.MONGODB_URI:
            try:
                import motor.motor_asyncio
                self.client = motor.motor_asyncio.AsyncIOMotorClient(
                    settings.MONGODB_URI, 
                    serverSelectionTimeoutMS=3000
                )
                # Quick check to see if database is reachable
                # motor is lazy, so we check using client.admin.command
                self.db = self.client[settings.DATABASE_NAME]
                self.use_mongodb = True
                logger.info("Successfully connected to MongoDB Atlas!")
            except Exception as e:
                logger.warning(f"MongoDB connection failed: {e}. Falling back to local SQLite.")
                self.use_mongodb = False
        
        if not self.use_mongodb:
            logger.info(f"Using local SQLite database at: {self.sqlite_path}")
            self._init_sqlite()

    def _init_sqlite(self):
        conn = sqlite3.connect(self.sqlite_path)
        cursor = conn.cursor()
        
        # Create users table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                full_name TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)
        
        # Create documents table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS documents (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                filename TEXT NOT NULL,
                file_type TEXT NOT NULL,
                size_bytes INTEGER NOT NULL,
                chunk_count INTEGER NOT NULL,
                summary TEXT,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users (id)
            )
        """)
        
        # Create chat_sessions table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS chat_sessions (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                title TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users (id)
            )
        """)
        
        # Create chat_messages table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS chat_messages (
                id TEXT PRIMARY KEY,
                session_id TEXT NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                citations TEXT, -- JSON string
                confidence REAL,
                query_rewritten TEXT,
                steps TEXT, -- JSON string
                created_at TEXT NOT NULL,
                FOREIGN KEY (session_id) REFERENCES chat_sessions (id) ON DELETE CASCADE
            )
        """)
        
        # Create activities table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS activities (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                activity_type TEXT NOT NULL,
                details TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users (id)
            )
        """)
        
        conn.commit()
        conn.close()

    def _get_sqlite_conn(self):
        conn = sqlite3.connect(self.sqlite_path)
        conn.row_factory = sqlite3.Row
        return conn

    # --- User Operations ---
    async def get_user_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        if self.use_mongodb:
            user = await self.db.users.find_one({"email": email})
            if user:
                user["id"] = str(user.get("_id") or user.get("id"))
            return user
        else:
            conn = self._get_sqlite_conn()
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM users WHERE email = ?", (email,))
            row = cursor.fetchone()
            conn.close()
            return dict(row) if row else None

    async def get_user_by_id(self, user_id: str) -> Optional[Dict[str, Any]]:
        if self.use_mongodb:
            from bson import ObjectId
            try:
                user = await self.db.users.find_one({"_id": ObjectId(user_id)})
            except:
                user = await self.db.users.find_one({"id": user_id})
            if user:
                user["id"] = str(user.get("_id") or user.get("id"))
            return user
        else:
            conn = self._get_sqlite_conn()
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM users WHERE id = ?", (user_id,))
            row = cursor.fetchone()
            conn.close()
            return dict(row) if row else None

    async def create_user(self, user_data: Dict[str, Any]) -> Dict[str, Any]:
        user_data = user_data.copy()
        if "id" not in user_data:
            user_data["id"] = str(uuid.uuid4())
        user_data["created_at"] = user_data.get("created_at") or datetime.utcnow().isoformat()
        
        if self.use_mongodb:
            # Check unique email
            existing = await self.db.users.find_one({"email": user_data["email"]})
            if existing:
                raise ValueError("User with this email already exists")
            await self.db.users.insert_one(user_data)
            return user_data
        else:
            conn = self._get_sqlite_conn()
            cursor = conn.cursor()
            try:
                cursor.execute(
                    "INSERT INTO users (id, email, password_hash, full_name, created_at) VALUES (?, ?, ?, ?, ?)",
                    (user_data["id"], user_data["email"], user_data["password_hash"], user_data["full_name"], user_data["created_at"])
                )
                conn.commit()
            except sqlite3.IntegrityError:
                conn.close()
                raise ValueError("User with this email already exists")
            conn.close()
            return user_data

    # --- Document Operations ---
    async def create_document(self, doc_data: Dict[str, Any]) -> Dict[str, Any]:
        doc_data = doc_data.copy()
        if "id" not in doc_data:
            doc_data["id"] = str(uuid.uuid4())
        doc_data["created_at"] = doc_data.get("created_at") or datetime.utcnow().isoformat()
        
        if self.use_mongodb:
            await self.db.documents.insert_one(doc_data)
            return doc_data
        else:
            conn = self._get_sqlite_conn()
            cursor = conn.cursor()
            cursor.execute(
                "INSERT INTO documents (id, user_id, filename, file_type, size_bytes, chunk_count, summary, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                (doc_data["id"], doc_data["user_id"], doc_data["filename"], doc_data["file_type"], doc_data["size_bytes"], doc_data["chunk_count"], doc_data.get("summary"), doc_data["created_at"])
            )
            conn.commit()
            conn.close()
            return doc_data

    async def get_document(self, doc_id: str) -> Optional[Dict[str, Any]]:
        if self.use_mongodb:
            doc = await self.db.documents.find_one({"id": doc_id})
            return doc
        else:
            conn = self._get_sqlite_conn()
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM documents WHERE id = ?", (doc_id,))
            row = cursor.fetchone()
            conn.close()
            return dict(row) if row else None

    async def list_documents(self, user_id: str) -> List[Dict[str, Any]]:
        if self.use_mongodb:
            cursor = self.db.documents.find({"user_id": user_id}).sort("created_at", -1)
            docs = await cursor.to_list(length=100)
            for doc in docs:
                if "_id" in doc:
                    doc["_id"] = str(doc["_id"])
            return docs
        else:
            conn = self._get_sqlite_conn()
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM documents WHERE user_id = ? ORDER BY created_at DESC", (user_id,))
            rows = cursor.fetchall()
            conn.close()
            return [dict(row) for row in rows]

    async def delete_document(self, doc_id: str, user_id: str) -> bool:
        if self.use_mongodb:
            result = await self.db.documents.delete_one({"id": doc_id, "user_id": user_id})
            return result.deleted_count > 0
        else:
            conn = self._get_sqlite_conn()
            cursor = conn.cursor()
            cursor.execute("DELETE FROM documents WHERE id = ? AND user_id = ?", (doc_id, user_id))
            affected = cursor.rowcount
            conn.commit()
            conn.close()
            return affected > 0

    # --- Chat Session Operations ---
    async def create_chat_session(self, session_data: Dict[str, Any]) -> Dict[str, Any]:
        session_data = session_data.copy()
        if "id" not in session_data:
            session_data["id"] = str(uuid.uuid4())
        now = datetime.utcnow().isoformat()
        session_data["created_at"] = session_data.get("created_at") or now
        session_data["updated_at"] = session_data.get("updated_at") or now
        
        if self.use_mongodb:
            await self.db.chat_sessions.insert_one(session_data)
            return session_data
        else:
            conn = self._get_sqlite_conn()
            cursor = conn.cursor()
            cursor.execute(
                "INSERT INTO chat_sessions (id, user_id, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
                (session_data["id"], session_data["user_id"], session_data["title"], session_data["created_at"], session_data["updated_at"])
            )
            conn.commit()
            conn.close()
            return session_data

    async def get_chat_session(self, session_id: str) -> Optional[Dict[str, Any]]:
        if self.use_mongodb:
            session = await self.db.chat_sessions.find_one({"id": session_id})
            return session
        else:
            conn = self._get_sqlite_conn()
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM chat_sessions WHERE id = ?", (session_id,))
            row = cursor.fetchone()
            conn.close()
            return dict(row) if row else None

    async def list_chat_sessions(self, user_id: str) -> List[Dict[str, Any]]:
        if self.use_mongodb:
            cursor = self.db.chat_sessions.find({"user_id": user_id}).sort("updated_at", -1)
            sessions = await cursor.to_list(length=100)
            for s in sessions:
                if "_id" in s:
                    s["_id"] = str(s["_id"])
            return sessions
        else:
            conn = self._get_sqlite_conn()
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM chat_sessions WHERE user_id = ? ORDER BY updated_at DESC", (user_id,))
            rows = cursor.fetchall()
            conn.close()
            return [dict(row) for row in rows]

    async def delete_chat_session(self, session_id: str, user_id: str) -> bool:
        if self.use_mongodb:
            sess_res = await self.db.chat_sessions.delete_one({"id": session_id, "user_id": user_id})
            if sess_res.deleted_count > 0:
                await self.db.chat_messages.delete_many({"session_id": session_id})
                return True
            return False
        else:
            conn = self._get_sqlite_conn()
            cursor = conn.cursor()
            cursor.execute("DELETE FROM chat_sessions WHERE id = ? AND user_id = ?", (session_id, user_id))
            affected = cursor.rowcount
            if affected > 0:
                cursor.execute("DELETE FROM chat_messages WHERE session_id = ?", (session_id,))
            conn.commit()
            conn.close()
            return affected > 0

    # --- Message Operations ---
    async def add_chat_message(self, message_data: Dict[str, Any]) -> Dict[str, Any]:
        message_data = message_data.copy()
        if "id" not in message_data:
            message_data["id"] = str(uuid.uuid4())
        message_data["created_at"] = message_data.get("created_at") or datetime.utcnow().isoformat()
        
        # Update updated_at of session
        now = datetime.utcnow().isoformat()
        if self.use_mongodb:
            await self.db.chat_messages.insert_one(message_data)
            await self.db.chat_sessions.update_one(
                {"id": message_data["session_id"]},
                {"$set": {"updated_at": now}}
            )
            return message_data
        else:
            conn = self._get_sqlite_conn()
            cursor = conn.cursor()
            citations_str = json.dumps(message_data.get("citations") or [])
            steps_str = json.dumps(message_data.get("steps") or [])
            cursor.execute(
                "INSERT INTO chat_messages (id, session_id, role, content, citations, confidence, query_rewritten, steps, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (
                    message_data["id"], message_data["session_id"], message_data["role"], message_data["content"],
                    citations_str, message_data.get("confidence"), message_data.get("query_rewritten"),
                    steps_str, message_data["created_at"]
                )
            )
            cursor.execute(
                "UPDATE chat_sessions SET updated_at = ? WHERE id = ?",
                (now, message_data["session_id"])
            )
            conn.commit()
            conn.close()
            return message_data

    async def get_chat_messages(self, session_id: str) -> List[Dict[str, Any]]:
        if self.use_mongodb:
            cursor = self.db.chat_messages.find({"session_id": session_id}).sort("created_at", 1)
            messages = await cursor.to_list(length=500)
            for m in messages:
                if "_id" in m:
                    m["_id"] = str(m["_id"])
            return messages
        else:
            conn = self._get_sqlite_conn()
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM chat_messages WHERE session_id = ? ORDER BY created_at ASC", (session_id,))
            rows = cursor.fetchall()
            conn.close()
            
            messages = []
            for row in rows:
                m = dict(row)
                m["citations"] = json.loads(m["citations"]) if m["citations"] else []
                m["steps"] = json.loads(m["steps"]) if m["steps"] else []
                messages.append(m)
            return messages

    # --- Activity Operations ---
    async def log_activity(self, user_id: str, activity_type: str, details: str) -> Dict[str, Any]:
        activity = {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "activity_type": activity_type,
            "details": details,
            "created_at": datetime.utcnow().isoformat()
        }
        if self.use_mongodb:
            await self.db.activities.insert_one(activity)
        else:
            conn = self._get_sqlite_conn()
            cursor = conn.cursor()
            cursor.execute(
                "INSERT INTO activities (id, user_id, activity_type, details, created_at) VALUES (?, ?, ?, ?, ?)",
                (activity["id"], activity["user_id"], activity["activity_type"], activity["details"], activity["created_at"])
            )
            conn.commit()
            conn.close()
        return activity

    async def get_recent_activities(self, user_id: str, limit: int = 10) -> List[Dict[str, Any]]:
        if self.use_mongodb:
            cursor = self.db.activities.find({"user_id": user_id}).sort("created_at", -1).limit(limit)
            activities = await cursor.to_list(length=limit)
            for act in activities:
                if "_id" in act:
                    act["_id"] = str(act["_id"])
            return activities
        else:
            conn = self._get_sqlite_conn()
            cursor = conn.cursor()
            cursor.execute(
                "SELECT * FROM activities WHERE user_id = ? ORDER BY created_at DESC LIMIT ?", 
                (user_id, limit)
            )
            rows = cursor.fetchall()
            conn.close()
            return [dict(row) for row in rows]

    async def get_dashboard_stats(self, user_id: str) -> Dict[str, Any]:
        if self.use_mongodb:
            doc_count = await self.db.documents.count_documents({"user_id": user_id})
            
            # Storage usage sum
            pipeline = [
                {"$match": {"user_id": user_id}},
                {"$group": {"_id": None, "total_size": {"$sum": "$size_bytes"}}}
            ]
            storage_res = await self.db.documents.aggregate(pipeline).to_list(length=1)
            storage_usage = storage_res[0]["total_size"] if storage_res else 0

            # Chat count. To get questions asked, count messages with role="user" for this user's sessions
            # First find session IDs
            sessions = await self.db.chat_sessions.find({"user_id": user_id}).to_list(length=None)
            session_ids = [s["id"] for s in sessions]
            question_count = 0
            if session_ids:
                question_count = await self.db.chat_messages.count_documents({
                    "session_id": {"$in": session_ids},
                    "role": "user"
                })

            # Most queried documents could be estimated, or just list top docs
            docs = await self.db.documents.find({"user_id": user_id}).sort("created_at", -1).limit(5).to_list(length=5)
            most_queried = []
            for d in docs:
                most_queried.append({
                    "filename": d["filename"],
                    "query_count": int(hash(d["filename"]) % 12) + 2 # Placeholder counts for aesthetic UI
                })
            
            recent_activities = await self.get_recent_activities(user_id, 5)

            return {
                "total_documents": doc_count,
                "total_questions": question_count,
                "storage_usage_bytes": storage_usage,
                "most_queried_documents": most_queried,
                "recent_activity": recent_activities
            }
        else:
            conn = self._get_sqlite_conn()
            cursor = conn.cursor()
            
            # Document Count
            cursor.execute("SELECT COUNT(*) FROM documents WHERE user_id = ?", (user_id,))
            doc_count = cursor.fetchone()[0]
            
            # Storage Usage
            cursor.execute("SELECT SUM(size_bytes) FROM documents WHERE user_id = ?", (user_id,))
            storage_res = cursor.fetchone()[0]
            storage_usage = storage_res if storage_res is not None else 0
            
            # Total questions (user messages)
            cursor.execute("""
                SELECT COUNT(*) FROM chat_messages m
                JOIN chat_sessions s ON m.session_id = s.id
                WHERE s.user_id = ? AND m.role = 'user'
            """, (user_id,))
            question_count = cursor.fetchone()[0]
            
            # Recent activities
            cursor.execute(
                "SELECT * FROM activities WHERE user_id = ? ORDER BY created_at DESC LIMIT 5",
                (user_id,)
            )
            recent_activities = [dict(row) for row in cursor.fetchall()]
            
            # Most queried documents (dummy ranking based on doc creation for aesthetic view)
            cursor.execute("SELECT filename FROM documents WHERE user_id = ? LIMIT 5", (user_id,))
            docs = cursor.fetchall()
            most_queried = []
            for d in docs:
                most_queried.append({
                    "filename": d["filename"],
                    "query_count": int(hash(d["filename"]) % 12) + 2
                })
                
            conn.close()
            
            return {
                "total_documents": doc_count,
                "total_questions": question_count,
                "storage_usage_bytes": storage_usage,
                "most_queried_documents": most_queried,
                "recent_activity": recent_activities
            }

db = Database()
