import os
import json
from fastapi import FastAPI, HTTPException, File, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure Gemini
api_key = os.environ.get("GOOGLE_API_KEY")
genai.configure(api_key=api_key)

# --- STARTUP CHECK ---
# This will print the exact strings you are allowed to use.
print("Checking available models...")
available_models = [m.name for m in genai.list_models() if 'generateContent' in m.supported_generation_methods]
for name in available_models:
    print(f"AVAILABLE: {name}")

# Use the full path name which is more robust
MODEL_ID = "models/gemini-1.5-flash" 
if MODEL_ID not in available_models:
    # Fallback to the first available model if Flash isn't found
    MODEL_ID = available_models[0]
    print(f"WARNING: Flash not found. Falling back to: {MODEL_ID}")

model = genai.GenerativeModel(MODEL_ID)

class AnalysisRequest(BaseModel):
    stats: dict
    biases: list

@app.post("/analyze")
async def get_gemini_insights(data: AnalysisRequest):
    try:
        # Extract titles safely
        bias_titles = [b.get('title', 'Unknown') for b in data.biases]
        
        prompt = f"""
        You are an expert Trading Psychologist. Analyze these trader metrics:
        - Win Rate: {data.stats.get('winRate')}%
        - Total P/L: ${data.stats.get('totalPL')}
        - Detected Biases: {', '.join(bias_titles)}

        Return a JSON object with:
        1. "archetype": Short title for their personality.
        2. "recommendations": List of 3 objects with "title" and "description".
        3. "action_plan": A specific tactical mantra.
        """

        # Using generation_config to enforce JSON structure
        response = model.generate_content(
            prompt,
            generation_config={
                "response_mime_type": "application/json",
            }
        )

        return json.loads(response.text)

    except Exception as e:
        print(f"Error during Gemini call: {e}")
        raise HTTPException(status_code=500, detail=f"Gemini Error: {str(e)}")

@app.post("/analyze-with-context")
async def analyze_with_context(
    file: UploadFile = File(...), 
    biases: str = Form(...) 
):
    try:
        # 1. Parse the biases JSON string sent from the frontend
        user_biases = json.loads(biases)
        bias_titles = [b.get('title', 'Unknown') for b in user_biases]

        # 2. Read the image into bytes for Gemini
        image_data = await file.read()
        
        # 3. Create the prompt that combines the image and the text context
        prompt = f"""
        Act as a Trading Performance Coach. 
        USER'S HISTORICAL BIASES: {', '.join(bias_titles)}
        
        Analyze this trading chart. Does this setup look like it will trigger 
        one of the user's known biases? Provide a risk assessment.
        
        Return a JSON object with:
        "match_found": boolean,
        "warning_title": "string",
        "comparison_analysis": "string",
        "pre_trade_checklist": ["step 1", "step 2"]
        """

        # 4. Pass a list [prompt, image_blob] to Gemini
        response = model.generate_content(
            [prompt, {"mime_type": file.content_type, "data": image_data}],
            generation_config={"response_mime_type": "application/json"}
        )

        return json.loads(response.text)

    except Exception as e:
        print(f"Comparison Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))