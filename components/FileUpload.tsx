"use client";

import React, { useState, useRef } from "react";
import { UploadCloud, File, CheckCircle2, XCircle, Loader2 } from "lucide-react";

export default function FileUpload() {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [uploadState, setUploadState] = useState<"idle" | "uploading" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileSelection(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFileSelection(e.target.files[0]);
    }
  };

  const handleFileSelection = (selectedFile: File) => {
    // Validate file type - basic check for documents (pdf, docx, txt)
    const validTypes = [
      "application/pdf", 
      "text/plain", 
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ];
    
    if (!validTypes.includes(selectedFile.type)) {
      setUploadState("error");
      setErrorMessage("Please upload a PDF, TXT, or DOCX file.");
      setFile(null);
      return;
    }

    setFile(selectedFile);
    setUploadState("idle");
    setErrorMessage("");
  };

  const handleUpload = async () => {
    if (!file) return;

    setUploadState("uploading");
    
    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Upload failed. Please try again.");
      }

      setUploadState("success");
    } catch (error: any) {
      setUploadState("error");
      setErrorMessage(error.message || "An unexpected error occurred.");
    }
  };

  const resetUpload = () => {
    setFile(null);
    setUploadState("idle");
    setErrorMessage("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto p-6 bg-white dark:bg-zinc-900 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] border border-zinc-100 dark:border-zinc-800 transition-all duration-300">
      <div className="mb-8 text-center">
        <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400">
          Knowledge Base Upload
        </h2>
        <p className="text-zinc-500 dark:text-zinc-400 mt-2 text-sm">
          Upload a document to power your smart assistant (PDF, TXT, DOCX)
        </p>
      </div>

      <div
        className={`relative group border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-300 ease-out cursor-pointer overflow-hidden ${
          isDragging
            ? "border-blue-500 bg-blue-50/50 dark:bg-blue-500/10 scale-[1.02]"
            : "border-zinc-200 dark:border-zinc-800 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
        } ${uploadState === "success" ? "border-green-500 bg-green-50 dark:bg-green-500/10" : ""}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !file && fileInputRef.current?.click()}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileInput}
          className="hidden"
          accept=".pdf,.txt,.docx,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        />

        <div className="relative z-10 flex flex-col items-center justify-center space-y-4">
          {!file ? (
            <>
              <div className="p-4 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full group-hover:scale-110 transition-transform duration-300">
                <UploadCloud className="w-10 h-10" />
              </div>
              <div>
                <p className="text-lg font-medium text-zinc-700 dark:text-zinc-200">
                  Drag & Drop your document here
                </p>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                  or click to browse files
                </p>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center space-y-3 w-full">
              <div className="flex items-center justify-center w-16 h-16 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-2xl shadow-sm">
                <File className="w-8 h-8" />
              </div>
              <div className="max-w-[80%]">
                <p className="text-md font-semibold text-zinc-800 dark:text-zinc-100 truncate">
                  {file.name}
                </p>
                <p className="text-xs text-zinc-500 mt-1">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {uploadState === "error" && (
        <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl flex items-center gap-2 text-sm animate-in fade-in slide-in-from-top-2">
          <XCircle className="w-4 h-4 flex-shrink-0" />
          <p>{errorMessage}</p>
        </div>
      )}

      {file && (
        <div className="mt-8 flex gap-4 animate-in fade-in slide-in-from-bottom-4">
          <button
            onClick={resetUpload}
            disabled={uploadState === "uploading" || uploadState === "success"}
            className="flex-1 py-3 px-4 rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          
          <button
            onClick={handleUpload}
            disabled={uploadState === "uploading" || uploadState === "success"}
            className={`flex-1 py-3 px-4 rounded-xl font-medium text-white transition-all duration-300 flex items-center justify-center gap-2
              ${
                uploadState === "success"
                  ? "bg-green-600 shadow-lg shadow-green-600/20"
                  : "bg-blue-600 hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-600/20 active:scale-[0.98]"
              } disabled:opacity-70 disabled:cursor-not-allowed`}
          >
            {uploadState === "uploading" && (
              <Loader2 className="w-5 h-5 animate-spin" />
            )}
            {uploadState === "success" && (
              <CheckCircle2 className="w-5 h-5" />
            )}
            {uploadState === "idle" && "Process Document"}
            {uploadState === "uploading" && "Uploading..."}
            {uploadState === "success" && "Ready for RAG"}
            {uploadState === "error" && "Try Again"}
          </button>
        </div>
      )}
    </div>
  );
}
