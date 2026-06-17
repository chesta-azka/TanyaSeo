import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { getAuth } from "firebase-admin/auth";
import { adminDb } from "@/lib/firebase/admin";
import { FieldValue } from "firebase-admin/firestore";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const MAX_GUEST_GENERATIONS = 1;
const MAX_FREE_GENERATIONS = 5;
const COOLDOWN_HOURS = 4;

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("Authorization");
    const token = authHeader?.split("Bearer ")[1];
    let uid = "guest_" + (req.headers.get("x-forwarded-for") || "unknown");
    let email = null;
    let isPremium = false;
    let limit = MAX_GUEST_GENERATIONS;

    if (token) {
      try {
        const decodedToken = await getAuth().verifyIdToken(token);
        uid = decodedToken.uid;
        email = decodedToken.email;
        limit = MAX_FREE_GENERATIONS;
      } catch (error) {
        return NextResponse.json({ error: "Invalid authentication token" }, { status: 401 });
      }
    }

    const { query } = await req.json();

    if (!query) {
      return NextResponse.json({ error: "Query is required" }, { status: 400 });
    }

    const userRef = adminDb.collection("users").doc(uid);
    const userDoc = await userRef.get();
    
    let generationsCount = 0;
    let lastGenerationTimestamp = new Date(0);

    if (userDoc.exists) {
      const data = userDoc.data();
      isPremium = data?.isPremium || false;
      generationsCount = data?.generationsCount || 0;
      lastGenerationTimestamp = data?.lastGenerationTimestamp?.toDate() || new Date(0);
    }

    const now = new Date();
    const hoursSinceLast = (now.getTime() - lastGenerationTimestamp.getTime()) / (1000 * 60 * 60);

    if (hoursSinceLast >= COOLDOWN_HOURS) {
      generationsCount = 0;
    }

    if (!isPremium && generationsCount >= limit) {
      const nextReset = new Date(lastGenerationTimestamp.getTime() + COOLDOWN_HOURS * 60 * 60 * 1000);
      return NextResponse.json({ 
        error: "LIMIT_REACHED", 
        message: limit === MAX_GUEST_GENERATIONS ? "Log in to get 5 more free generations!" : "Limit reached.",
        nextReset: nextReset.toISOString(),
        isGuest: limit === MAX_GUEST_GENERATIONS
      }, { status: 429 });
    }

    // Process with Gemini AI
    const prompt = `Analyze this topic for SEO: "${query}". Output a beautiful structured Markdown with exactly these sections using markdown formatting:
1) Meta Title & Meta Description (optimized for high CTR with character count)
2) Target Keywords (Primary, Secondary, Long-tail)
3) Content Outline (H1, H2, H3 structure)
4) Competitor Strategy Tips`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    const aiRes = response.text;

    // Update user stats
    if (!isPremium) {
      await userRef.set({
        generationsCount: generationsCount + 1,
        lastGenerationTimestamp: FieldValue.serverTimestamp(),
        email: email || "guest",
      }, { merge: true });
    }

    // Log the query
    await adminDb.collection("generations_log").add({
      uid,
      email: email || "guest",
      query,
      timestamp: FieldValue.serverTimestamp()
    });

    return NextResponse.json({ result: aiRes });
  } catch (error: any) {
    console.error("SEO API Error:", error);
    return NextResponse.json({ error: error.message || "Failed to generate" }, { status: 500 });
  }
}
