import os
import re
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import textstat

# NLP libraries (free/local)
from sumy.summarizers.lsa import LsaSummarizer
from sumy.parsers.plaintext import PlaintextParser
from sumy.nlp.tokenizers import Tokenizer
from deep_translator import GoogleTranslator
import nltk

nltk.download('punkt_tab', quiet=True)

app = FastAPI(title="Adaptive Clarity System API", version="1.0.0")

app = FastAPI(title="Adaptive Clarity System API", version="1.0.0")

# Enable CORS for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic models for input validation
class InputText(BaseModel):
    text: str

class ClarifyRequest(BaseModel):
    text: str
    question: str


# -----------------
# Simplification Word Mapping (Deterministic, No ML)
# -----------------
SIMPLE_MAP = {
    "manufactured": "made",
    "manufacture": "make",
    "introduced": "started",
    "configuration": "setup",
    "approximately": "about",
    "variety": "many",
    "applications": "uses",
    "successor": "replacement",
    "model line": "model",
    "passenger": "people",
    "cargo": "goods",
    "vehicle": "van",
    "utilized": "used",
    "utilize": "use",
    "facilitate": "help",
    "facilitated": "helped",
    "various": "many",
    "commercial": "business",
    "contemporary": "modern",
    "predecessor": "earlier model",
    "sophisticated": "advanced",
    "implement": "use",
    "commence": "start",
    "conclude": "end",
    "range": "type",
    "served as the basis for": "used for",
}

CONNECTORS = [" which ", " that ", " who ", " and ", " but ", " while "]


def simplify_words(text: str) -> str:
    """Replace complex words with simple ones"""
    simplified = text
    for complex_word, simple_word in SIMPLE_MAP.items():
        # Case-insensitive replacement with word boundaries
        pattern = r'\b' + re.escape(complex_word) + r'\b'
        simplified = re.sub(pattern, simple_word, simplified, flags=re.IGNORECASE)
    return simplified


def split_long_sentences(text: str) -> str:
    """Split long sentences at connectors, preserving full sentence structure"""
    sents = nltk.sent_tokenize(text)
    out = []

    for s in sents:
        if len(s.split()) > 22:
            for c in CONNECTORS:
                s = s.replace(c, ". ")
        out.append(s)

    return " ".join(out)


def simplify_text(text: str) -> str:
    """Complete deterministic simplification pipeline (structure-preserving)"""
    # Step 1: Replace complex words
    t = simplify_words(text)
    
    # Step 2: Split long sentences at connectors (preserves structure)
    t = split_long_sentences(t)
    
    # Step 3: Clean double periods
    t = re.sub(r'\.\s*\.', '.', t)
    
    return t.strip()


# -----------------
# Helper functions
# -----------------


def summarize_text(text: str, sentences_count: int = 3) -> str:
    try:
        parser = PlaintextParser.from_string(text, Tokenizer('english'))
        summarizer = LsaSummarizer()
        summary_sentences = summarizer(parser.document, sentences_count)
        return ' '.join(str(s) for s in summary_sentences)
    except Exception:
        # Fallback: simple sentence-slicing if summarizer/tokenizer unavailable
        sentences = [s.strip() for s in text.split('.') if s.strip()]
        return ' '.join(sentences[:sentences_count])


def extract_keypoints(text: str, max_points: int = 5):
    try:
        summary = summarize_text(text, sentences_count=max_points)
        points = [s.strip() for s in summary.split('.') if s.strip()][:max_points]
        if points:
            return points
    except Exception:
        pass
    # Fallback: return leading sentences as key points
    sentences = [s.strip() for s in text.split('.') if s.strip()]
    return sentences[:max_points]


def visual_flow(text: str, max_steps: int = 5):
    sentences = [s.strip() for s in text.split('.') if s.strip()]
    steps = [f"Step {i+1}: {sentences[i]}" for i in range(min(max_steps, len(sentences)))]
    return steps

# Health check endpoint
@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "Adaptive Clarity System API"}

# 🔹 Simplify Text Endpoint (T5 model)
@app.post("/simplify")
def simplify(data: InputText):
    """Simplifies complex language using T5 transformer model"""
    if not data.text.strip():
        return {"status": "error", "result": "", "message": "Please provide text to simplify"}

    try:
        simplified = simplify_text(data.text)
        return {
            "result": simplified,
            "original_length": len(data.text),
            "simplified_length": len(simplified),
            "status": "success"
        }
    except Exception as e:
        return {"status": "error", "result": "", "message": str(e)}

# 🔹 Key Points Endpoint (local summarizer)
@app.post("/keypoints")
def keypoints(data: InputText):
    """Extracts key points/action items from text using local summarizer"""
    if not data.text.strip():
        return {"points": [], "error": "Please provide text"}

    try:
        points = extract_keypoints(data.text, max_points=5)
        return {"points": points, "count": len(points), "status": "success"}
    except Exception as e:
        return {"status": "error", "message": str(e)}

# 🔹 Explanation Levels Endpoint (rule-based + summarizer)
@app.post("/levels")
def levels(data: InputText):
    """Provides multi-level explanations (simple, medium, detailed) using local logic"""
    if not data.text.strip():
        return {"error": "Please provide text"}

    try:
        simple = simplify_text(data.text)
        medium = summarize_text(data.text, sentences_count=3)
        detailed = data.text
        return {"simple": simple, "medium": medium, "detailed": detailed, "status": "success"}
    except Exception as e:
        return {"status": "error", "message": str(e)}

# 🔹 Visual Summary Endpoint (flow generator)
@app.post("/summary")
def summary(data: InputText):
    """Creates a visual bullet-point/flow-style summary using simple heuristics"""
    if not data.text.strip():
        return {"flow": [], "error": "Please provide text"}

    try:
        steps = visual_flow(data.text, max_steps=6)
        return {"flow": steps, "status": "success"}
    except Exception as e:
        return {"status": "error", "message": str(e)}

# 🔹 Clarification Chat Endpoint (heuristic)
@app.post("/clarify")
def clarify(data: ClarifyRequest):
    if not data.text.strip() or not data.question.strip():
        return {"clarification": "", "error": "Please provide text and question"}
    try:
        summary = summarize_text(data.text, sentences_count=3)
        answer = f"Summary:\n{summary}\n\nFocus:\n{data.question}\n\nNote: For deeper answers, consider adding domain-specific context."
        return {"clarification": answer, "status": "success"}
    except Exception as e:
        return {"status": "error", "message": str(e)}

# 🔹 Multilingual Translation Endpoint (free translator)
@app.post("/translate/{language}")
def translate(language: str, data: InputText):
    if not data.text.strip():
        return {"translated": "", "error": "Please provide text to translate"}
    try:
        lang = language.lower()
        # Map common names to language codes
        mapping = {
            'tamil': 'ta',
            'hindi': 'hi',
            'english': 'en',
            'spanish': 'es',
            'french': 'fr',
            'german': 'de',
            'chinese': 'zh-CN',
            'japanese': 'ja',
            'arabic': 'ar',
            'portuguese': 'pt'
        }
        target = mapping.get(lang, lang)
        translated = GoogleTranslator(source='auto', target=target).translate(data.text)
        return {"translated": translated, "language": language, "status": "success"}
    except Exception as e:
        return {"status": "error", "message": str(e)}


# ------------------------
# Phase 4: Productionization
# ------------------------

# Simple in-memory feedback store (for demo). Replace with persistent DB in prod.
feedback_store = []


class Feedback(BaseModel):
    text: str
    rating: int
    comment: str


# 🔹 Readability / Clarity Metrics Endpoint
@app.post("/metrics")
def metrics(data: InputText):
    """Return simple readability metrics using textstat"""
    if not data.text.strip():
        return {"error": "Please provide text"}

    try:
        reading_ease = textstat.flesch_reading_ease(data.text)
        grade_level = textstat.flesch_kincaid_grade(data.text)
        sentence_count = textstat.sentence_count(data.text)

        return {
            "reading_ease": reading_ease,
            "grade_level": grade_level,
            "sentence_count": sentence_count,
            "status": "success"
        }
    except Exception as e:
        return {"status": "error", "message": str(e)}


# 🔹 Feedback endpoint (in-memory store)
@app.post("/feedback")
def feedback(f: Feedback):
    feedback_store.append(f.dict())
    return {"status": "stored", "total_feedback": len(feedback_store)}


# 🔹 Export / Report Endpoint (AI-generated structured report)
@app.post("/report")
def report(data: InputText):
    if not data.text.strip():
        return {"report": "", "error": "Please provide text"}
    
    try:
        r = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[{
                "role": "user",
                "content": f"Create a structured clarity report for the following text. Include summary, key points, suggested actions, and recommended reading level:\n\n{data.text}"
            }],
            max_tokens=800
        )
        return {"report": r.choices[0].message.content, "status": "success"}
    except Exception as e:
        return {"status": "error", "message": str(e)}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)
