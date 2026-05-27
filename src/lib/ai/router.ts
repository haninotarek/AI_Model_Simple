import { geminiProvider } from "@/lib/ai/providers/gemini";
import { openrouterProvider } from "@/lib/ai/providers/openrouter";
import type { ChatProvider, ChatRequest } from "@/lib/ai/types";

/**
 * Pick a provider from the model id alone.
 *   - Anything with a slash (e.g. "anthropic/claude-...") → OpenRouter
 *   - Everything else → native Google (Gemini)
 *
 * This means we don't need to keep an exhaustive static catalog for
 * OpenRouter — any free model the user sees in the selector will route.
 */
function providerFor(modelId: string): ChatProvider {
  return modelId.includes("/") ? openrouterProvider : geminiProvider;
}

export function streamChat(req: ChatRequest, signal?: AbortSignal) {
  const provider = providerFor(req.model);
  return provider.stream(req, signal);
}
