# SemaCheck: A Semantic Plagiarism Detector

SemaCheck is a full-stack web application that detects plagiarism by analyzing **semantic meaning**, not just keywords. This system uses a Sentence-Transformer (SBERT) model and a Faiss vector index to find paraphrased content in real-time, all wrapped in a modern, animated React and FastAPI interface.

This repository contains the prototype, which is built on a subset of the PAN-PC-11 dataset.



## 🚀 Core Features

* **Semantic Search:** Uses the `all-MiniLM-L6-v2` SBERT model to find text with similar *meaning*, not just keywords.
* **Paraphrase Detection:** Calibrated to detect heavily paraphrased content (e.g., >70% similarity) while rejecting text that is merely on the same topic (e.g., <60% similarity).
* **High-Speed Indexing:** Employs a `Faiss` index for sub-second, high-performance vector searches.
* **Multi-Format File Uploads:** Accepts and parses `.txt`, `.pdf`, and `.docx` files directly in the browser using `pdfjs-dist` and `mammoth.js`.
* **Modern Full-Stack:** A clean, animated **React/Vite** frontend with a high-performance **FastAPI** (Python) backend.
* **Dynamic UI:** Uses `Framer Motion` and `react-circular-progressbar` for a responsive, professional user experience that animates results as they load.

## 🛠️ Technology Stack

### 🤖 Backend (NLP & API)
* **Python 3.9+**
* **FastAPI:** For building the high-performance, asynchronous API.
* **Sentence-Transformers (SBERT):** For generating 384-dimension vector embeddings.
* **Faiss (Facebook AI Similarity Search):** For creating and searching the high-speed vector index.
* **Uvicorn:** As the ASGI server.

### 🎨 Frontend (UI)
* **React 18** (with Vite)
* **Axios:** For making API requests to the backend.
* **Framer Motion:** For all UI animations.
* **React Circular Progressbar:** For the animated results dial.
* **React Icons:** For UI iconography.

## 🏛️ System Architecture

This project uses a decoupled, full-stack architecture. The React frontend is completely separate from the FastAPI backend.

## 🚀 Getting Started

You will need to run two components: the backend API and the frontend UI.

### Prerequisites

* **Python 3.9+** and `pip`
* **Node.js 16+** and `npm`

### Step 1: Get the Prototype Data

This repository **does not** include the large model files (`.bin`, `.json`) required to run the project. You must generate them yourself.

1.  **Download `part1.rar`** from the PAN Plagiarism Corpus 2011 (a common academic dataset).
2.  Extract the archive. Inside the `source-documents` folder, you will find a folder named `part1` (or `part01`).
3.  Place this `part1` folder inside your `backend/data/pan-plagiarism-corpus-2011/source-documents/` directory.
4.  Run the `create_index_PROTOTYPE.py` script from the backend (see Step 2) to generate the index files.

### Step 2: Set up the Backend (FastAPI)

```bash
# 1. Navigate to the backend folder
cd backend

# 2. Create and activate a virtual environment
# On Windows:
python -m venv .venv
.\.venv\Scripts\activate

# 3. Install all required Python packages
# (This includes fastapi, uvicorn, faiss-cpu, and sentence-transformers)
pip install -r requirements.txt

# 4. Run the prototype indexing script (This will take 5-10 minutes)
# This will create the .bin and .json files in your backend/app/ folder.
python create_index_PROTOTYPE.py

# 5. Run the main API server
python app/main.py
```
#### Your backend is now running at http://127.0.0.1:8000.



### Step 3: Set up the frontend (React UI)
```bash
# 1. Open a NEW terminal
# 2. Navigate to the frontend folder
cd frontend

# 3. Install all npm packages
npm install

# 4. Run the development server
npm run dev
```