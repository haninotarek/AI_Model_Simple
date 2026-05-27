/**
 * Live model discovery.
 *
 * Gemini models are kept as a small curated static list — they're stable and
 * Google's free tier is reliable.
 *
 * OpenRouter models are fetched live from their /models endpoint and filtered
 * to truly-free ones (prompt + completion pricing both 0). This way we never
 * show a model the user can't actually use.
 *
 * The result is cached for 10 minutes per process.
 */

import type { ModelInfo } from "./types";

const GEMINI_MODELS: ModelInfo[] = [
  {
    id: "gemini-2.5-flash",
    label: "Gemini 2.5 Flash",
    provider: "google",
    contextWindow: 1_000_000,
    supportsVision: true,
    pricing: { inputPerM: 0, outputPerM: 0 },
  },
  {
    id: "gemini-2.5-flash-lite",
    label: "Gemini 2.5 Flash Lite",
    provider: "google",
    contextWindow: 1_000_000,
    supportsVision: true,
    pricing: { inputPerM: 0, outputPerM: 0 },
  },
  {
    id: "gemini-2.0-flash",
    label: "Gemini 2.0 Flash",
    provider: "google",
    contextWindow: 1_000_000,
    supportsVision: true,
    pricing: { inputPerM: 0, outputPerM: 0 },
  },
  {
    id: "gemini-2.0-flash-exp",
    label: "Gemini 2.0 Flash (exp)",
    provider: "google",
    contextWindow: 1_000_000,
    supportsVision: true,
    pricing: { inputPerM: 0, outputPerM: 0 },
  },
];

type CacheEntry = { models: ModelInfo[]; at: number };
let openRouterCache: CacheEntry | null = null;
const TTL_MS = 10 * 60 * 1000;

interface OpenRouterModel {
  id: string;
  name?: string;
  context_length?: number;
  pricing?: { prompt?: string; completion?: string };
  architecture?: { input_modalities?: string[] };
}

function shortenName(raw: string, id: string): string {
  // OpenRouter names look like "Anthropic: Claude 3.5 Sonnet (Free)"
  // Trim provider prefix and "(free)" suffix.
  const cleaned = raw
    .replace(/\s*\(free\)\s*$/i, "")
    .replace(/^[^:]+:\s*/, "")
    .trim();
  return cleaned || id;
}

export async function fetchOpenRouterModels(): Promise<ModelInfo[]> {
  if (!process.env.OPENROUTER_API_KEY) return [];

  const fresh = openRouterCache && Date.now() - openRouterCache.at < TTL_MS;
  if (fresh) return openRouterCache!.models;

  try {
    const res = await fetch("https://openrouter.ai/api/v1/models", {
      headers: { Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}` },
      // Next caching: avoid stuck dev cache, we use our own in-memory cache
      cache: "no-store",
    });
    if (!res.ok) return openRouterCache?.models ?? [];

    const json = (await res.json()) as { data?: OpenRouterModel[] };
    const raw = json.data ?? [];

    const free = raw
      .filter((m) => {
        const prompt = parseFloat(m.pricing?.prompt ?? "0");
        const completion = parseFloat(m.pricing?.completion ?? "0");
        return prompt === 0 && completion === 0;
      })
      .map<ModelInfo>((m) => ({
        id: m.id,
        label: shortenName(m.name ?? m.id, m.id),
        provider: "openrouter",
        contextWindow: m.context_length ?? 8_000,
        supportsVision:
          m.architecture?.input_modalities?.includes("image") ?? false,
        pricing: { inputPerM: 0, outputPerM: 0 },
      }));

    // Vision-capable first (so users with images attached can find a model
    // that works). Then alphabetical by label.
    free.sort((a, b) => {
      if (a.supportsVision !== b.supportsVision) {
        return a.supportsVision ? -1 : 1;
      }
      return a.label.localeCompare(b.label);
    });

    // Cap to keep selector usable
    const trimmed = free.slice(0, 30);

    openRouterCache = { models: trimmed, at: Date.now() };
    return trimmed;
  } catch {
    return openRouterCache?.models ?? [];
  }
}

export async function getAllModels(): Promise<ModelInfo[]> {
  const list: ModelInfo[] = [];
  if (process.env.GOOGLE_AI_API_KEY) list.push(...GEMINI_MODELS);
  if (process.env.OPENROUTER_API_KEY) {
    list.push(...(await fetchOpenRouterModels()));
  }
  return list;
}

export async function getModelMeta(
  id: string,
): Promise<ModelInfo | undefined> {
  // Static Gemini first
  const fromGemini = GEMINI_MODELS.find((m) => m.id === id);
  if (fromGemini) return fromGemini;

  // Then OpenRouter live
  const ors = await fetchOpenRouterModels();
  return ors.find((m) => m.id === id);
}

export const DEFAULT_MODEL = "gemini-2.5-flash";
