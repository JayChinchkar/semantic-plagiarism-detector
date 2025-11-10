import os
import json
import faiss
import numpy as np
from sentence_transformers import SentenceTransformer
from tqdm import tqdm
import gc

# --- Configuration (Local Prototype) ---

# Get the directory where this script is running (e.g., /backend)
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))

# Point to your local "part1" data folder
SOURCE_DOCS_PATH = os.path.join(SCRIPT_DIR, "data", "pan-plagiarism-corpus-2011", "source-documents", "part1")

# Set output paths to your local "app" folder
INDEX_FILE_PATH = os.path.join(SCRIPT_DIR, "app", "faiss_index_prototype.bin")
DB_FILE_PATH = os.path.join(SCRIPT_DIR, "app", "paragraph_db_prototype.json")

MODEL_NAME = 'all-MiniLM-L6-v2'
GPU_BATCH_SIZE = 16 # Safe batch size for your GTX 1650

# --- Helper Function ---
def get_paragraphs(text):
    """Splits text into paragraphs based on double newlines."""
    return [p.strip() for p in text.split('\n\n') if p.strip()]

# --- Main Logic ---
def build_prototype_index():
    print("--- STARTING LOCAL PROTOTYPE INDEX BUILD ---")
    print(f"Loading model: {MODEL_NAME}...")

    try:
        model = SentenceTransformer(MODEL_NAME, device='cuda')
        print("--- Successfully loaded model on GPU (cuda) ---")
    except Exception as e:
        print(f"!!! Error loading model on GPU: {e}")
        print("--- Falling back to CPU. This will be slower. ---")
        model = SentenceTransformer(MODEL_NAME, device='cpu')

    embedding_dim = model.get_sentence_embedding_dimension()
    index = faiss.IndexFlatL2(embedding_dim)

    print(f"Searching for source documents in: {SOURCE_DOCS_PATH}...")
    if not os.path.exists(SOURCE_DOCS_PATH):
        print(f"!!! ERROR: Path not found. Did you mean 'part01' or 'part1'?")
        print(f"Path checked: {SOURCE_DOCS_PATH}")
        return
    
    all_filepaths = []
    for dirpath, dirnames, filenames in os.walk(SOURCE_DOCS_PATH):
        for filename in filenames:
            if filename.endswith('.txt'):
                all_filepaths.append(os.path.join(dirpath, filename))

    if not all_filepaths:
        print(f"Error: No .txt files found in {SOURCE_DOCS_PATH}.")
        return

    print(f"Found {len(all_filepaths)} documents for prototype.")
    
    all_paragraphs = []
    paragraph_metadata = []

    for doc_path in tqdm(all_filepaths, desc="Reading documents"):
        try:
            with open(doc_path, 'r', encoding='utf-8') as f:
                text = f.read()
            paragraphs = get_paragraphs(text)
            if not paragraphs: continue
            
            base_filename = os.path.basename(doc_path)
            for para in paragraphs:
                all_paragraphs.append(para)
                paragraph_metadata.append(base_filename)
        except Exception as e:
            print(f"\nWarning: Could not process file {doc_path}. Error: {e}")

    print(f"\nRead {len(all_paragraphs)} paragraphs. (This should be a small number)")
    print(f"Encoding all paragraphs on your local device (Batch Size: {GPU_BATCH_SIZE})...")
    
    all_embeddings = model.encode(
        all_paragraphs, 
        batch_size=GPU_BATCH_SIZE,
        show_progress_bar=True
    )

    print("Encoding complete. Adding to Faiss index...")
    index.add(all_embeddings.astype('float32'))

    print("Building final paragraph database...")
    paragraph_db = {}
    for i, (para, filename) in enumerate(zip(all_paragraphs, paragraph_metadata)):
        paragraph_db[i] = {
            "text": para,
            "source_file": filename
        }

    print("\nIndexing complete.")
    print(f"Total paragraphs in prototype index: {index.ntotal}")
    
    print(f"Saving Faiss index to {INDEX_FILE_PATH}...")
    faiss.write_index(index, INDEX_FILE_PATH)
    
    print(f"Saving paragraph database to {DB_FILE_PATH}...")
    with open(DB_FILE_PATH, 'w', encoding='utf-8') as f:
        json.dump(paragraph_db, f)

    print("\n--- PROTOTYPE IS READY! ---")
    print(f"Your files are saved in the 'backend/app' folder.")

# --- Run the function when the script is executed ---
if __name__ == "__main__":
    build_prototype_index()