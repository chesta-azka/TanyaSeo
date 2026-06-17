import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { getAuth } from "firebase-admin/auth";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("Authorization");
    const token = authHeader?.split("Bearer ")[1];
    
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const decodedToken = await getAuth().verifyIdToken(token);
    
    // Only allow chestacode@gmail.com
    if (decodedToken.email !== 'chestacode@gmail.com') {
      return NextResponse.json({ error: "Forbidden: Admin only." }, { status: 403 });
    }

    const { title, keywords } = await req.json();

    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    const prompt = `Write a comprehensive, SEO-optimized, highly engaging blog post titled '${title}' using keywords '${keywords}'. Include proper headings, subheadings, and formatting in Markdown. Do not use generic AI intro/outro text.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    return NextResponse.json({ result: response.text });
  } catch (error: any) {
    console.error("AI Blog API Error:", error);
    return NextResponse.json({ error: "Failed to generate blog content" }, { status: 500 });
  }
}
