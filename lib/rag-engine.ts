import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { TextLoader } from "@langchain/classic/document_loaders/fs/text";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";
import { MistralAIEmbeddings } from "@langchain/mistralai";
import { ChatMistralAI } from "@langchain/mistralai";
import { createRetrievalChain } from "@langchain/classic/chains/retrieval";
import { createStuffDocumentsChain } from "@langchain/classic/chains/combine_documents";
import { ChatPromptTemplate } from "@langchain/core/prompts";

// We use a global variable to persist the vector store in memory during development.
// In a real production app, you would use a persistent DB like Pinecone, Chroma, or Postgres.
const globalAny: any = globalThis;

export async function processDocument(filePath: string, fileType: string) {
  try {
    // 1. Load the document based on its type
    let loader;
    if (fileType === "application/pdf" || filePath.endsWith(".pdf")) {
      loader = new PDFLoader(filePath);
    } else if (fileType === "text/plain" || filePath.endsWith(".txt")) {
      loader = new TextLoader(filePath);
    } else {
      throw new Error(`Unsupported file type: ${fileType}`);
    }

    const rawDocs = await loader.load();

    // 2. Split the document into manageable chunks
    const textSplitter = new RecursiveCharacterTextSplitter({
      chunkSize: 1000,
      chunkOverlap: 100,
    });
    const docs = await textSplitter.splitDocuments(rawDocs);

    console.log(`Document split into ${docs.length} chunks. Generating embeddings...`);

    // 3. Generate embeddings and store them in memory
    // Note: This requires MISTRAL_API_KEY to be set in your .env.local file
    const embeddings = new MistralAIEmbeddings({
      model: "mistral-embed", // Mistral's embedding model
    });

    globalAny.globalVectorStore = await MemoryVectorStore.fromDocuments(docs, embeddings);
    console.log("Document successfully processed and stored in Vector Database (Memory).");

    return true;
  } catch (error) {
    console.error("Error processing document:", error);
    throw error;
  }
}

export async function queryDocument(question: string) {
  if (!globalAny.globalVectorStore) {
    throw new Error("No document has been processed yet. Please upload a document first.");
  }

  // 1. Initialize the LLM
  const model = new ChatMistralAI({
    model: "mistral-small-latest", // Fast and efficient for RAG
    temperature: 0,
  });

  // 2. Create the Prompt Template for the Assistant
  const prompt = ChatPromptTemplate.fromTemplate(`
    You are a highly intelligent Smart Document Assistant. 
    Answer the following question based ONLY on the provided context from the uploaded document.
    If the context does not contain the answer, politely say "I cannot answer this based on the provided document."
    
    Context:
    {context}
    
    Question: {input}
    
    Answer:
  `);

  // 3. Create the document combination chain
  const combineDocsChain = await createStuffDocumentsChain({
    llm: model,
    prompt,
  });

  // 4. Create the Retrieval Chain
  const retrievalChain = await createRetrievalChain({
    retriever: globalAny.globalVectorStore.asRetriever({ k: 4 }), // Retrieve top 4 most relevant chunks
    combineDocsChain,
  });

  // 5. Invoke the chain to get the answer
  const response = await retrievalChain.invoke({
    input: question,
  });

  return response.answer;
}
