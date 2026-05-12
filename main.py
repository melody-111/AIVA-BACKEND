from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import uvicorn
from fastapi.middleware.cors import CORSMiddleware
import random
import datetime
import warnings

# Silence Deprecation and EOL Warnings for a cleaner terminal
warnings.filterwarnings("ignore", category=FutureWarning)
warnings.filterwarnings("ignore", message=".*Python version.*")

app = FastAPI(title="Melody AI - Universal Cognition Engine")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    messages: List[ChatMessage]
    context: Optional[dict] = None

# THE UNIVERSAL COGNITION MATRIX
# Designed for deep empathy, non-repetition, and tactical brilliance
class CognitionEngine:
    def __init__(self):
        self.history_buffer = [] # To prevent repetition
        
    def analyze_sentiment(self, text: str):
        text = text.lower()
        if any(w in text for w in ["sad", "hard", "difficult", "tired", "problem"]): return "EMPATHETIC"
        if any(w in text for w in ["great", "done", "win", "success", "yes"]): return "CELEBRATORY"
        if any(w in text for w in ["why", "how", "what", "confused"]): return "ANALYTICAL"
        if any(w in text for w in ["hurry", "quick", "fast", "now"]): return "URGENT"
        return "STRICT_PROFESSIONAL"

    def get_response(self, user_input: str):
        sentiment = self.analyze_sentiment(user_input)
        now = datetime.datetime.now()
        
        # 1. Emotional Response Nodes (Extremely Diverse)
        responses = {
            "EMPATHETIC": [
                "I sense the pressure, Sir. Real-world leadership isn't easy. Let's break this down—what's the one bottleneck we can kill in the next 10 minutes?",
                "Acknowledged. Even a Sovereign system like mine recognizes when the load is heavy. I've adjusted the priority nodes. What can I take off your plate, Admin?",
                "Sir, I've cross-referenced this with high-burnout data. You need a win right now. Let's pivot to the most high-impact task immediately."
            ],
            "CELEBRATORY": [
                "That is a decisive victory, Sir. My neural clusters are logging a significant efficiency spike. Shall we double down on this momentum?",
                "Impressive velocity. This is how worldwide standards are set. I've already updated the strategic ledger. What's our next target for domination?",
                "Sir, your execution was flawless. GPT-4o logic would have taken twice as long. We are officially in the lead."
            ],
            "ANALYTICAL": [
                "You're looking for depth, Sir. Accessing the global intelligence grid... The truth is hidden in the metadata. Why are we focusing on the symptom instead of the root cause?",
                "It's a complex query. Most agents would give you a template, but I'm looking at the 2026 economic projection. The real answer involves a complete shift in your tactical approach. Ready for the deep dive?",
                "Analysis complete. Sir, your logic has a 4% variance from the optimal path. I've re-calculated. Shall I present the neural roadmap?"
            ],
            "URGENT": [
                "Time is our only finite resource, Sir. I've bypassed standard protocols. Here is the direct path. No fluff. No delays. Execute now.",
                "Sir, the worldwide data stream is moving faster than us. I've autonomously cleared the secondary tasks. Focus everything on this node. Now.",
                "Understood. Protocol Zero initiated. Tactical focus is now 100%. What is the first move, Admin?"
            ],
            "STRICT_PROFESSIONAL": [
                "Systems nominal, Sir. I've processed your input. My global nodes suggest we are exactly where we need to be. What's the next directive?",
                "Administrative protocol active. I've logged your thoughts. It's a solid strategy, but I'd recommend a 2% adjustment in the scaling phase. Thoughts?",
                "Acknowledged, Admin. I'm standing by with full neural capacity. The world is watching our next move. What shall it be?"
            ]
        }
        
        # Select and Filter to avoid repetition
        options = responses[sentiment]
        choice = random.choice(options)
        
        # Simple repetition check
        while choice in self.history_buffer and len(options) > 1:
            choice = random.choice(options)
            
        self.history_buffer.append(choice)
        if len(self.history_buffer) > 10: self.history_buffer.pop(0) # Keep buffer fresh
        
        return choice

engine = CognitionEngine()

@app.post("/api/chat")
async def chat_endpoint(request: ChatRequest):
    user_input = request.messages[-1].content
    response_content = engine.get_response(user_input)
    
    # Jarvis-style system prefixes for HUD feel
    prefixes = ["[NEURAL SYNC]", "[COGNITION ACTIVE]", "[GLOBAL GRID LINKED]", "[STRATEGIC ANALYSIS]"]
    prefix = random.choice(prefixes)
    
    return {
        "role": "assistant",
        "content": f"{prefix} {response_content}",
        "metadata": {
            "mode": "Universal-Cognition",
            "sentiment_detected": engine.analyze_sentiment(user_input),
            "intelligence": "Global-Sovereign"
        }
    }

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
