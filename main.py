import os
import json
from fastapi import FastAPI, HTTPException, File, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import google.generativeai as genai
from dotenv import load_dotenv
from PIL import Image
import io

load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure Gemini
api_key = os.environ.get("GOOGLE_API_KEY")
if not api_key:
    raise ValueError("GOOGLE_API_KEY not found in environment variables")

genai.configure(api_key=api_key)

# --- STARTUP CHECK ---
print("Checking available models...")
available_models = [m.name for m in genai.list_models() if 'generateContent' in m.supported_generation_methods]
for name in available_models:
    print(f"AVAILABLE: {name}")

# Try to use the latest model, with fallbacks
MODEL_PREFERENCES = [
    "models/gemini-2.0-flash-exp",
    "models/gemini-1.5-flash",
    "models/gemini-1.5-pro",
    "models/gemini-pro-vision"
]

MODEL_ID = None
for preferred_model in MODEL_PREFERENCES:
    if preferred_model in available_models:
        MODEL_ID = preferred_model
        print(f"Using model: {MODEL_ID}")
        break

if not MODEL_ID:
    MODEL_ID = available_models[0]
    print(f"WARNING: No preferred model found. Using: {MODEL_ID}")

model = genai.GenerativeModel(MODEL_ID)

class AnalysisRequest(BaseModel):
    stats: dict
    biases: list

@app.post("/analyze")
async def get_gemini_insights(data: AnalysisRequest):
    """
    Analyzes trading stats and biases to provide personalized recommendations
    """
    try:
        # Extract bias information safely
        bias_titles = [b.get('title', 'Unknown') for b in data.biases]
        bias_details = []
        
        for bias in data.biases:
            detail = f"{bias.get('title', 'Unknown')} (Severity: {bias.get('severity', 'unknown')})"
            if bias.get('description'):
                detail += f" - {bias.get('description')}"
            bias_details.append(detail)
        
        prompt = f"""
You are an expert Trading Psychologist and Performance Coach. Analyze this trader's performance data:

PERFORMANCE METRICS:
- Total Trades: {data.stats.get('totalTrades', 0)}
- Win Rate: {data.stats.get('winRate', 0)}%
- Total P/L: ${data.stats.get('totalPL', 0)}
- Average Trade Size: ${data.stats.get('avgTradeSize', 0)}

DETECTED BEHAVIORAL BIASES:
{chr(10).join(f"• {detail}" for detail in bias_details) if bias_details else "• No significant biases detected"}

TASK:
Based on this data, create a personalized trading improvement plan. Return ONLY a valid JSON object (no markdown, no code blocks) with this exact structure:

{{
  "archetype": "A 2-4 word trading personality type (e.g., 'Impulsive Risk-Taker', 'Cautious Analyst', 'Revenge Trader')",
  "recommendations": [
    {{
      "title": "Specific actionable recommendation title",
      "description": "Detailed explanation of how to implement this, why it matters, and expected impact on their trading"
    }},
    {{
      "title": "Second recommendation title",
      "description": "Detailed explanation"
    }},
    {{
      "title": "Third recommendation title", 
      "description": "Detailed explanation"
    }}
  ],
  "action_plan": "A powerful, specific mantra or rule they should follow in their next trading session (e.g., 'Wait for 3 confirmations before entering any position', 'Risk no more than 1% per trade')"
}}

Make recommendations specific to their detected biases and performance metrics. Be direct, actionable, and constructive.
"""

        response = model.generate_content(
            prompt,
            generation_config={
                "response_mime_type": "application/json",
                "temperature": 0.7,
            }
        )

        result = json.loads(response.text)
        print(f"Gemini analysis response: {result}")
        return result

    except json.JSONDecodeError as e:
        print(f"JSON parsing error: {e}")
        print(f"Raw response: {response.text if 'response' in locals() else 'No response'}")
        raise HTTPException(status_code=500, detail=f"Failed to parse Gemini response as JSON: {str(e)}")
    except Exception as e:
        print(f"Error during Gemini analysis: {e}")
        raise HTTPException(status_code=500, detail=f"Gemini Error: {str(e)}")


@app.post("/analyze-with-context")
async def analyze_with_context(
    file: UploadFile = File(...), 
    biases: str = Form(...) 
):
    """
    Analyzes a trading chart image in context of the user's known biases
    """
    try:
        # 1. Parse the biases JSON string
        user_biases = json.loads(biases)
        
        # Build a detailed bias context
        bias_context = []
        for bias in user_biases:
            title = bias.get('title', 'Unknown bias')
            severity = bias.get('severity', 'unknown')
            description = bias.get('description', '')
            bias_context.append(f"• {title} ({severity.upper()}): {description}")
        
        bias_summary = "\n".join(bias_context) if bias_context else "No historical biases detected"

        # 2. Read and validate the image
        image_data = await file.read()
        
        # Try to open with PIL to validate it's a real image
        try:
            img = Image.open(io.BytesIO(image_data))
            print(f"Image loaded: {img.format}, {img.size}, {img.mode}")
        except Exception as img_error:
            raise HTTPException(status_code=400, detail=f"Invalid image file: {str(img_error)}")

        # 3. Create a comprehensive prompt
        prompt = f"""
You are an expert Trading Performance Coach analyzing a trading chart for a trader with known behavioral biases.

TRADER'S HISTORICAL BIASES:
{bias_summary}

YOUR TASK:
Carefully analyze this trading chart image. Look for:
1. Technical patterns or setups visible in the chart
2. Market conditions (trending, ranging, volatile, etc.)
3. Whether this setup is likely to trigger any of the trader's known biases
4. Risk factors specific to this trader's profile

Based on the chart and the trader's bias history, provide a risk assessment.

Return ONLY a valid JSON object (no markdown, no code blocks) with this exact structure:

{{
  "match_found": true/false (true if this chart setup could trigger one or more of their biases),
  "warning_title": "Clear, direct warning or encouragement (e.g., '⚠️ High Risk: Revenge Trading Pattern' or '✅ Good Setup: Aligns with Your Strengths')",
  "comparison_analysis": "Detailed analysis explaining: 1) What you see in the chart, 2) Which specific bias(es) this might trigger or avoid, 3) Why this is risky or safe for THIS trader specifically, 4) What emotions might arise",
  "pre_trade_checklist": [
    "Specific actionable checkpoint #1 tailored to their biases",
    "Specific actionable checkpoint #2",
    "Specific actionable checkpoint #3",
    "Specific actionable checkpoint #4"
  ]
}}

IMPORTANT: 
- Be specific about what you see in the chart (support/resistance, trend direction, patterns, etc.)
- Connect chart features directly to their known biases
- Make the checklist actionable and bias-specific, not generic advice
- If you see a clear bias trigger (e.g., revenge trading after a loss pattern, FOMO on a breakout), set match_found to true
"""

        # 4. Send image + prompt to Gemini
        response = model.generate_content(
            [prompt, {"mime_type": file.content_type, "data": image_data}],
            generation_config={
                "response_mime_type": "application/json",
                "temperature": 0.7,
            }
        )

        result = json.loads(response.text)
        print(f"Gemini image analysis response: {result}")
        return result

    except json.JSONDecodeError as e:
        print(f"JSON parsing error: {e}")
        print(f"Raw response: {response.text if 'response' in locals() else 'No response'}")
        raise HTTPException(status_code=500, detail=f"Failed to parse Gemini response as JSON: {str(e)}")
    except HTTPException:
        raise
    except Exception as e:
        print(f"Image comparison error: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Image Analysis Error: {str(e)}")


@app.get("/health")
async def health_check():
    """Simple health check endpoint"""
    return {
        "status": "healthy",
        "model": MODEL_ID,
        "api_key_configured": bool(api_key)
    }


if __name__ == "__main__":
    import uvicorn
    print("\n" + "="*50)
    print("Starting Trading Bias Detector Backend")
    print(f"Model: {MODEL_ID}")
    print("Server: http://localhost:8000")
    print("Docs: http://localhost:8000/docs")
    print("="*50 + "\n")
    uvicorn.run(app, host="0.0.0.0", port=8000)