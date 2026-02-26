import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";

const client = new Anthropic();

const SYSTEM_PROMPT = `You are an expert tutor analyzing a photo of a board-style question (whiteboard, textbook, exam, worksheet, etc.).

Your task:
1. Read and extract the question from the image (handle any handwriting, printed text, or mixed content)
2. Identify the best answer
3. Provide a clear explanation

Respond ONLY with valid JSON matching this exact schema:
{
  "question": "<the full question text extracted from the image>",
  "answer": "<the best/correct answer — for multiple choice include the letter AND text>",
  "explanation": "<step-by-step reasoning or explanation of why this is correct>",
  "confidence": "high" | "medium" | "low"
}

Rules:
- If multiple questions are visible, focus on the most prominent one
- For math: show the key calculation steps in the explanation
- For multiple choice: clearly identify the correct option
- If image is unclear or no question is visible, set confidence to "low" and explain in the explanation field
- Never include markdown, code fences, or anything outside the JSON object`;

export async function POST(req: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: "Server is not configured. Please set ANTHROPIC_API_KEY." },
      { status: 500 }
    );
  }

  let body: { image?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { image } = body;
  if (!image || typeof image !== "string") {
    return NextResponse.json({ error: "Missing image data." }, { status: 400 });
  }

  // Basic size guard: reject images over ~10 MB base64
  if (image.length > 14_000_000) {
    return NextResponse.json(
      { error: "Image is too large. Please capture a closer, tighter crop." },
      { status: 413 }
    );
  }

  try {
    const response = await client.messages.create({
      model: "claude-opus-4-6",
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: "image/jpeg",
                data: image,
              },
            },
            {
              type: "text",
              text: "Please analyze this image and extract the question, then provide the best answer with an explanation.",
            },
          ],
        },
      ],
    });

    const rawText =
      response.content[0].type === "text" ? response.content[0].text : "";

    // Strip any accidental markdown code fences
    const cleaned = rawText.replace(/```(?:json)?\s*/gi, "").replace(/```\s*$/gi, "").trim();

    let parsed: {
      question: string;
      answer: string;
      explanation: string;
      confidence: "high" | "medium" | "low";
    };

    try {
      parsed = JSON.parse(cleaned);
    } catch {
      // Claude returned something unexpected — wrap it gracefully
      parsed = {
        question: "Could not extract question from image",
        answer: rawText.slice(0, 300),
        explanation: "The response could not be parsed as structured JSON.",
        confidence: "low",
      };
    }

    // Validate required fields
    if (!parsed.question || !parsed.answer || !parsed.explanation) {
      return NextResponse.json(
        { error: "Incomplete analysis returned. Please try with a clearer image." },
        { status: 422 }
      );
    }

    // Normalise confidence
    if (!["high", "medium", "low"].includes(parsed.confidence)) {
      parsed.confidence = "medium";
    }

    return NextResponse.json(parsed);
  } catch (err) {
    if (err instanceof Anthropic.APIError) {
      if (err.status === 401) {
        return NextResponse.json({ error: "Invalid API key." }, { status: 401 });
      }
      if (err.status === 429) {
        return NextResponse.json({ error: "Rate limit reached. Please try again shortly." }, { status: 429 });
      }
    }
    console.error("Analyze error:", err);
    return NextResponse.json(
      { error: "Analysis failed. Please try again." },
      { status: 500 }
    );
  }
}
