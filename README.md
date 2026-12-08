# Docs Chat

Chat with your PDF documents. Upload a PDF, ask a question in plain language and get an answer based only on the document, with sources (file and page) you can open and check.

This is a RAG (retrieval-augmented generation) app: the document is split into chunks, every chunk is turned into a vector, and for each question the most similar chunks are found in PostgreSQL (pgvector) and passed to the Gemini model as context.

![Docs Chat screenshot](Screenshot from 2026-12-08 13-44-22.png)

## Features

- Upload PDFs by drag and drop or file picker (up to 20 MB, up to 500 chunks per document)
- Background processing with a live progress bar, so large files do not block the request
- Answers with citations `[1]`, `[2]`; only the sources the model actually cited are shown, each with file name, page and a text snippet
- Automatic retries and fallback to a second model when Gemini is overloaded or the rate limit is hit
- Waits and continues when the embedding quota is exhausted instead of failing the whole upload
- Documents interrupted by a server restart are marked as failed, so nothing hangs in "processing"
- The system prompt treats document text as untrusted data to reduce prompt-injection risk
- Responsive layout, dark theme (follows system settings), keyboard friendly (Enter to send, Shift+Enter for a new line)

## Tech stack

| Part | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, plain CSS |
| Backend | Node.js, Express 5, TypeScript, multer, unpdf |
| Database | PostgreSQL with the pgvector extension (Neon) |
| AI | Google Gemini API: `gemini-embedding-001` (768 dimensions) for embeddings, Gemini chat models for answers |

## How it works

1. **Upload.** The backend extracts text from the PDF page by page (`unpdf`).
2. **Chunking.** Each page is cut into chunks of about 800 characters with 150 characters of overlap, trying not to break sentences.
3. **Embeddings.** Chunks are sent to Gemini in batches of 20 and the vectors are stored in the `chunks` table. This runs in the background; the frontend polls the document status every 3 seconds.
4. **Search.** The question is embedded the same way, and the 5 closest chunks are found by cosine distance (`<=>` operator in pgvector).
5. **Answer.** The chunks are numbered and sent to the model together with the question. The model must answer only from this context and cite sources, otherwise say it could not find the answer.

## Project structure

```
rag-docs-chat/
├── backend/
│   └── src/
│       ├── index.ts, app.ts        # server start, Express setup
│       ├── routes/, controllers/   # /documents and /chat endpoints
│       ├── repositories/           # SQL queries
│       ├── pdf.ts, chunking.ts     # text extraction and splitting
│       ├── ingest.ts               # background embedding with quota handling
│       ├── gemini.ts               # embeddings, answers, retries, model fallback
│       └── prompt.ts               # system prompt, context building, citation parsing
└── frontend/
    └── src/
        ├── App.tsx, api.ts
        └── components/             # UploadForm, DocumentList, Chat
```

## API

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/documents` | List documents with status and chunk progress |
| `POST` | `/documents` | Upload a PDF (`multipart/form-data`, field `file`); returns `202` and processes in the background |
| `DELETE` | `/documents/:id` | Delete a document and its chunks |
| `POST` | `/chat` | Body `{ "question": "..." }` (up to 1000 characters); returns `{ answer, sources }` |

## Getting started

### Requirements

- Node.js 20+
- A PostgreSQL database with the `pgvector` extension (for example a free [Neon](https://neon.tech) project)
- A Gemini API key from [Google AI Studio](https://aistudio.google.com)

### 1. Database

Enable the extension and create the tables:

```sql
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE documents (
  id           SERIAL PRIMARY KEY,
  filename     TEXT NOT NULL,
  status       TEXT NOT NULL DEFAULT 'processing',
  error        TEXT,
  total_chunks INT NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE chunks (
  id          SERIAL PRIMARY KEY,
  document_id INT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  page        INT,
  content     TEXT NOT NULL,
  embedding   vector(768) NOT NULL
);
```

### 2. Backend

```bash
cd backend
npm install
```

Create `backend/.env`:

```env
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
GEMINI_API_KEY=your_key_here
```

Start the server (runs on port 3001):

```bash
npm run dev
```

Optional variables:

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3001` | Server port |
| `CORS_ORIGIN` | any origin | Comma-separated list of allowed origins |
| `EMBED_PAUSE_MS` | `1500` | Pause between embedding batches |
| `QUOTA_WAIT_MS` | `30000` | Wait time after hitting the Gemini rate limit |

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. If the backend runs elsewhere, set `VITE_API_URL` (default `http://localhost:3001`).

## Limitations and ideas

- Scanned PDFs are not supported (no OCR); the PDF must contain selectable text
- Search runs across all uploaded documents, there is no per-document filter yet
- Chat history is kept only in the browser tab and is not saved
- No authentication: all documents are shared
- Ideas: Markdown rendering in answers, streaming responses, choosing which documents to search, OCR for scans
