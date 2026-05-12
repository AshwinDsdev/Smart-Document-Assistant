import { NextResponse } from "next/server";
import { queryDocument } from "@/lib/rag-engine";

export async function POST(request: Request) {
  try {
    const { question } = await request.json();

    if (!question) {
      return NextResponse.json(
        { error: "No question provided" },
        { status: 400 }
      );
    }

    const answer = await queryDocument(question);

    return NextResponse.json({
      success: true,
      answer,
    });
  } catch (error: any) {
    console.error("Chat Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to query the document" },
      { status: 500 }
    );
  }
}
