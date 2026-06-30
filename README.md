# DocuTrust – Advanced RAG Platform with Self-Correction

DocuTrust is a modern, enterprise-grade full-stack AI web application designed for secure document search, conversational Q&A, and auto-correcting retrieval. It is engineered to prevent the standard hallucination pitfalls of traditional RAG (Retrieval-Augmented Generation) systems by introducing a validation layer that evaluates retrieval relevance, reformulates poor queries automatically, and reruns retrieval before synthesizing cited answers.

---

## 🚀 Key Features

*   **Self-Correcting RAG (CRAG) Pipeline**:
    *   **Retrieval Evaluation**: Dense vector chunks retrieved are graded for binary relevance (`YES` / `NO`) by the LLM in a single batch request to minimize latency.
    *   **Query Rewriting**: If relevance falls below a threshold (e.g., 50%), the system reformulates the question with expansion synonyms and acronym definitions.
    *   **Secondary Retrieval**: Queries the database again with the optimized query and merges results to build a rich context pool.
*   **Keyword + Semantic Hybrid Search**: Blends dense vector search (FAISS similarity scores) with sparse token matching keyword checks, implementing a custom hybrid reranker.
*   **Dual-Database Mode**: Connects out-of-the-box to a MongoDB Atlas cluster, with automatic fallback to a local SQLite database if no MongoDB URI is supplied.
*   **Streamed Cited Answers**: Streams responses in real-time using Server-Sent Events (SSE). Inline numeric citations map directly to source documents and page numbers.
*   **AI Document Summaries**: Auto-generates concise 3-4 sentence synopses for every uploaded PDF, DOCX, or TXT file on ingest.
*   **Premium SaaS Interface**: A dark-mode, glassmorphism-inspired React dashboard containing interactive SVG metrics, visual activity logs, split-pane chat interface, and a RAG pipeline execution flow diagnostics drawer.
*   **PDF Export**: Formats and downloads conversations as clean PDF reports containing cited sources.
*   **Multi-Container Docker Configuration**: Fully containerized using Nginx, FastAPI, and MongoDB services.

---

## 🛠 Technology Stack

| Layer | Technology | Description |
| :--- | :--- | :--- |
| **Frontend** | React 18, TypeScript, Tailwind CSS v3 | Component UI framework with glassmorphism styles and Lucide icons |
| **Backend** | FastAPI (Python) | High-performance async ASGI web framework for API routing |
| **Database** | MongoDB Atlas / SQLite | Metadata store for profiles, documents, chat histories, and activity logs |
| **Vector Store** | FAISS | High-speed dense similarity vector space indexer |
| **Embeddings** | `sentence-transformers/all-MiniLM-L6-v2` | Runs locally via Hugging Face/LangChain (384 vector dimensions) |
| **AI Orchestration** | LangChain / Gemini API | Coordinates chat completions and agent grading templates |
| **Security** | JWT (JSON Web Tokens), bcrypt | Secure password hashing, authorization, and tenant isolation |

---

## 📂 Project Structure

```
docutrust/
├── backend/
│   ├── app/
│   │   ├── main.py                 # FastAPI application entry point
│   │   ├── config.py               # Settings and environment variables loader
│   │   ├── database.py             # MongoDB connection and SQLite fallback layer
│   │   ├── security.py             # Password hashing and JWT generation
│   │   ├── routes/                 # API controllers (auth, docs, chat, dashboard)
│   │   └── services/               # Core business layers (doc processor, vector store, rag service)
│   ├── storage/                    # Local storage (Uploads, FAISS index, SQLite DB)
│   ├── requirements.txt            # Python dependencies
│   └── .env.template               # Template environment variables
├── frontend/
│   ├── src/
│   │   ├── components/             # Reusable UI (Sidebar, UploadArea, ChatWindow, Metrics)
│   │   ├── pages/                  # Views (Landing, Login, Dashboard, Upload, AIChat, Library)
│   │   ├── context/                # Context hooks (AuthContext)
│   │   ├── services/               # HTTP client (api.ts)
│   │   ├── App.tsx                 # Routing and Layout entry point
│   │   └── index.css               # Base CSS & Frosted glass tokens
│   ├── package.json                # NPM packages config
│   ├── tailwind.config.js          # Tailwind styling settings
│   └── tsconfig.json               # TypeScript compiler options
├── Dockerfile.backend              # Backend builder
├── Dockerfile.frontend             # Frontend build-and-serve (Nginx stage)
└── docker-compose.yml              # Multi-container conductor
```

---

## ⚙️ Local Development Setup

### 1. Backend Setup

1.  Navigate to the `backend/` directory:
    ```bash
    cd backend
    ```
2.  Create a virtual environment and activate it:
    ```bash
    python -m venv venv
    # Windows:
    venv\Scripts\activate
    # macOS/Linux:
    source venv/bin/activate
    ```
3.  Install dependencies:
    ```bash
    pip install -r requirements.txt
    ```
4.  Configure environment:
    Copy `.env.template` to `.env` and fill in your details:
    ```bash
    cp .env.template .env
    ```
    *Note: Set `GEMINI_API_KEY` to enable live answering. Keep `MONGODB_URI` empty to use SQLite fallback mode immediately.*
5.  Start the development server:
    ```bash
    python app/main.py
    ```
    The API docs will be live at `http://localhost:8000/docs`.

### 2. Frontend Setup

1.  Navigate to the `frontend/` directory:
    ```bash
    cd ../frontend
    ```
2.  Install packages:
    ```bash
    npm install
    ```
3.  Start the development server:
    ```bash
    npm run dev
    ```
    Open your browser to `http://localhost:5173`.

---

## 🐳 Docker Deployment Setup

You can run the entire platform including a MongoDB database, backend API, and static frontend assets using Docker Compose.

1.  From the project root, ensure you have copy-pasted your Gemini key in the environment variables (e.g., in a root `.env` file or export it):
    ```bash
    export GEMINI_API_KEY="your_api_key_here"
    ```
2.  Run the containers:
    ```bash
    docker-compose up --build
    ```
3.  Access the platform:
    *   **Frontend Client**: `http://localhost:3000`
    *   **Backend API**: `http://localhost:8000`

---

## 🧠 Self-Correction RAG (CRAG) Flow

```
[User Query] ──> [Hybrid Search (FAISS + Keyword)] ──> [Retrieved Chunks]
                                                              │
                                                              ▼
                                                   [LLM Relevance Grader]
                                                              │
                              ┌───────────────────────────────┴───────────────┐
                     Relevance Score >= 50%                        Relevance Score < 50%
                              │                                               │
                              ▼                                               ▼
                    [Generate Response]                           [Optimize Search Query]
                              ▲                                               │
                              │                                               ▼
                              │                                   [Secondary Hybrid Search]
                              │                                               │
                              │                                               ▼
                              └─────────────────────────────────────── [Merge Chunks]
```

1.  **Retrieve**: When a user queries a chat session, FAISS performs a similarity search. Simultaneously, the backend matches exact terms on the document text. The results are unified using a custom hybrid reranker (weighted 70% semantic, 30% keyword).
2.  **Evaluate**: The retrieved chunks are structured and passed to the Gemini LLM. It grades each chunk as either relevant (`YES`) or irrelevant (`NO`) for answering the user's question.
3.  **Optimize**: If the relevance score falls below 50%, the pipeline pauses. It requests the LLM to rewrite the search query, resolving abbreviations, formatting search parameters, and adding synonyms.
4.  **Secondary Search**: A second vector search is executed using the rewritten query. Newly retrieved chunks are merged with the relevant ones from the first phase.
5.  **Synthesize**: The final consolidated context is sent to the LLM to generate the streaming answer with inline citations. A final confidence score is estimated by the model.

---

## 💼 Portfolio Highlights & Design Decisions

*   **Dual-Database Fallback (Mock Database Layer)**: Solves the dependency friction problem for hiring managers or reviewers. If MongoDB is unreachable, it seamlessly constructs a local SQLite database file, creates tables, and continues operations without code modification.
*   **JSON-Metadata-Document Split**: Chunks are stored in user-specific JSON files in `storage/vector_store/` rather than inserting thousands of rows in MongoDB/SQLite. This keeps the database lightweight and fast. When a document is deleted, the system reconstructs the FAISS index by rebuilding from the remaining chunks in the user's JSON file in under 300ms.
*   **Diagnostic Accordion UI**: RAG steps are streamed to the frontend, giving absolute visibility into the reasoning process. Reviewers can watch the self-correction trigger in real time.
*   **User-Specific Namespacing**: Directories and vector indices are isolated by `user_id` extracted from JWT claims, preventing multi-tenant data leakage.
