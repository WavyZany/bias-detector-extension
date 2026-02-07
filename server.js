import express from "express";
import cors from "cors";
import OpenAI from "openai";
import crypto from "crypto";
import { z } from "zod";

/* =========================
   App + Middleware
========================= */

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({
  origin: "*", // lock this down later
}));
app.use(express.json({ limit: "200kb" }));

/* =========================
   OpenAI Client
========================= */

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/* =========================
   Response Schema
========================= */

const InsightSchema = z.object({
  headline: z.string(),
  confidence: z.enum(["low", "medium", "high"]),
  dominantBias: z.string(),
  evidence: z.array(z.string()).min(1),
  whyItMatters: z.string(),
  nextSessionFocus: z.array(z.string()).min(1).max(3),
  watchFor: z.string()
});

/* =========================
   Simple In-Memory Cache
========================= */

const cache = new Map();

function hashPayload(payload) {
  return crypto
    .createHash("sha256")
    .update(JSON.stringify(payload))
    .digest("hex");
}

/* =========================
   Insights Endpoint
========================= */

app.post("/insights", async (req, res) => {
  try {
    const { insightPayload, previousInsights = [] } = req.body;

    if (!insightPayload || !insightPayload.biases) {
      return res.status(400).json({ error: "Invalid insight payload" });
    }

    const cacheKey = hashPayload({ insightPayload, previousInsights });

    if (cache.has(cacheKey)) {
      return res.json(cache.get(cacheKey));
    }

    /* =========================
       Prompt
    ========================= */

    const systemPrompt = `
You are a trading performance coach specializing in behavioral finance.

You DO NOT analyze markets, indicators, or strategies.
You ONLY interpret structured behavioral trading signals.

Your goals:
- Identify the single most important psychological issue right now
- Explain why it is hurting performance
- Give 1–3 concrete actions for the next trading session

Rules:
- Be specific
- Be direct
- No generic advice
- No motivational fluff
- Output JSON only
`;

    const userPrompt = `
CURRENT TRADING DATA:
${JSON.stringify(insightPayload, null, 2)}

PAST COACHING CONTEXT:
${JSON.stringify(previousInsights, null, 2)}
`;

    /* =========================
       OpenAI Call
    ========================= */

    const completion = await openai.chat.completions.create({
      model: "gpt-4.1-mini",
      temperature: 0.25,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ]
    });

    const raw = completion.choices[0].message.content;

    let parsed;
    try {
      parsed = InsightSchema.parse(JSON.parse(raw));
    } catch (schemaErr) {
      console.error("Schema validation failed:", raw);
      throw new Error("AI response did not match schema");
    }

    cache.set(cacheKey, parsed);
    res.json(parsed);

  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: "Failed to generate insights"
    });
  }
});

/* =========================
   Health Check
========================= */

app.get("/health", (_, res) => {
  res.json({ status: "ok" });
});

/* =========================
   Start Server
========================= */

app.listen(PORT, () => {
  console.log(`Insight server running on port ${PORT}`);
});
