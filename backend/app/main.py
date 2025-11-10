from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uvicorn
import os
import json
import faiss
import numpy as np
from sentence_transformers import SentenceTransformer
from contextlib import asynccontextmanager
from typing import Optional

# --- Configuration ---
APP_DIR = os.path.dirname(os.path.abspath(__file__))
INDEX_FILE_PATH = os.path.join(APP_DIR, "faiss_index_prototype.bin")
DB_FILE_PATH = os.path.join(APP_DIR, "paragraph_db_prototype.json")
MODEL_NAME = 'all-MiniLM-L6-v2'

ml_models = {}

# --- Pydantic Models (Data Validation) ---
class TextInput(BaseModel):
    text: str

class PlagiarismResult(BaseModel):
    is_plagiarized: bool
    score: float
    message: str
    match_source: Optional[str] = None 
    match_text: Optional[str] = None

# --- Helper Function: Load Models ---
def load_models():
    """Loads all models and data into the ml_models dictionary."""
    print("--- Loading models and index... ---")
    
    ml_models["model"] = SentenceTransformer(MODEL_NAME, device='cpu')
    ml_models["index"] = faiss.read_index(INDEX_FILE_PATH)
    
    with open(DB_FILE_PATH, 'r', encoding='utf-8') as f:
        ml_models["db"] = json.load(f)
    
    print("--- Models and index loaded successfully! ---")

# --- Helper Function: Plagiarism Logic ---
def check_text_for_plagiarism(text: str):
    """
    The core logic of our application.
    Checks a given text against the loaded index.
    """
    model = ml_models["model"]
    index = ml_models["index"]
    db = ml_models["db"]
    
    query_vector = model.encode([text])[0].astype('float32')
    
    distances, indices = index.search(np.array([query_vector]), k=1)
    
    match_id = indices[0][0]
    match_distance = distances[0][0]
    
    similarity_score = 1 - (match_distance / 2) 
    
    PLAGIARISM_THRESHOLD = 0.10 
    
    # Get the match data *before* the 'if' statement.
    match_data = db[str(match_id)]
    
    if similarity_score > PLAGIARISM_THRESHOLD:
        # --- THIS IS THE CHANGE ---
        # The "self-match" if-block has been removed.
        # Any high-scoring match is now considered plagiarism.
        
        return {
            "is_plagiarized": True,
            "score": similarity_score,
            "message": "Potential plagiarism detected.",
            "match_source": match_data["source_file"],
            "match_text": match_data["text"]
        }
    else:
        # Return the match data even if it's not plagiarism
        return {
            "is_plagiarized": False,
            "score": similarity_score,
            "message": "No plagiarism found (score is below 85%). Showing closest match.",
            "match_source": match_data["source_file"],
            "match_text": match_data["text"]
        }
# --- END OF CHANGES ---

# --- FastAPI App Lifecycle (Startup/Shutdown) ---
@asynccontextmanager
async def lifespan(app: FastAPI):
    load_models()
    yield
    ml_models.clear()
    print("--- Models cleared. Server shutting down. ---")

# Create the FastAPI app instance
app = FastAPI(
    title="Plagiarism Detection API",
    lifespan=lifespan 
)

# --- CORS Middleware ---
origins = [
    "http://localhost:3000",
    "http://localhost:5173", 
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- API Endpoints ---
@app.get("/")
def read_root():
    return {"status": "success", "message": "Plagiarism Detection API is running"}


@app.post("/check-plagiarism", response_model=PlagiarismResult)
def check_plagiarism(data: TextInput):
    user_text = data.text
    first_paragraph = user_text.split('\n\n')[0] 
    
    result_dict = check_text_for_plagiarism(first_paragraph) 
    
    return PlagiarismResult(**result_dict)

# --- Main entry point to run the server ---
if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)