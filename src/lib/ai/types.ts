export type Role = "user" | "assistant" | "system";

export type ProviderId = "google" | "openrouter";

export interface Attachment {
  id: string;
  kind: "image" | "file";
  filename: string;
  mimeType: string;
  url: string; // public path (/uploads/...) or absolute URL
  size: number;
}

export interface ChatMessage {
  role: Role;
  content: string;
  attachments?: Attachment[];
}

export interface ModelInfo {
  id: string;
  label: string;
  provider: ProviderId;
  contextWindow: number;
  supportsVision?: boolean;
  pricing?: { inputPerM: number; outputPerM: number };
}

export interface ChatRequest {
  model: string;
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
}

export interface ChatProvider {
  id: ProviderId;
  stream(req: ChatRequest, signal?: AbortSignal): AsyncIterable<string>;
}
