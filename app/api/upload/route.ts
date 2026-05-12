import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { processDocument } from "@/lib/rag-engine";

export async function POST(request: Request) {
  try {
    const data = await request.formData();
    const file: File | null = data.get("file") as unknown as File;

    if (!file) {
      return NextResponse.json(
        { error: "No file provided" },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Save to a local directory for now
    const uploadDir = join(process.cwd(), "public/uploads");
    
    // Ensure the directory exists
    try {
      await mkdir(uploadDir, { recursive: true });
    } catch (err) {
      // Directory might already exist, ignore error
    }

    // Create a unique filename to prevent overwriting
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const filename = `${uniqueSuffix}-${file.name.replace(/[^a-zA-Z0-9.]/g, "_")}`;
    const filePath = join(uploadDir, filename);

    await writeFile(filePath, buffer);

    // Trigger RAG Processing
    console.log(`Processing document for RAG: ${filename}`);
    await processDocument(filePath, file.type);

    return NextResponse.json({ 
      success: true, 
      message: "File uploaded and processed successfully",
      file: {
        name: file.name,
        path: `/uploads/${filename}`,
        size: file.size,
        type: file.type
      }
    });
  } catch (error: any) {
    console.error("Upload/Processing error:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error during upload" },
      { status: 500 }
    );
  }
}

