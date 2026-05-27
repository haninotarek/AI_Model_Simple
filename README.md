# AI Hub

A beautiful, free chat interface that lets you talk to **31+ AI models** (Gemini, Llama, DeepSeek, Gemma, Kimi, GPT OSS, and more) through a single unified UI. Bring your own free API keys and chat — no paywall, no subscription, your data stays on your machine.

![Tech](https://img.shields.io/badge/Next.js-14-black) ![Tech](https://img.shields.io/badge/TypeScript-5-blue) ![Tech](https://img.shields.io/badge/Prisma-5-2D3748) ![License](https://img.shields.io/badge/license-MIT-green)

## ✨ Features

- 🤖 **31+ free models** — Gemini 2.5, Llama 3.3, DeepSeek V4, Gemma 4, Kimi K2, GPT OSS, and more (auto-discovered from OpenRouter)
- ⚡ **Real-time streaming** — see responses as they're generated (SSE)
- 🖼️ **Image & file uploads** — vision models can read screenshots; text files get inlined automatically
- 💬 **Persistent chat history** — every conversation saved locally (SQLite)
- 🔐 **Email/password + Google OAuth** — your account, your chats
- 🌗 **Dark mode** — with system preference detection
- 👁️ **Smart model picker** — vision-capable models are surfaced first, with an eye icon
- 🧠 **Friendly errors** — rate-limit / quota / payment errors translated into plain English with next steps
- 🎨 **Polished UI** — Inter font, smooth animations, glass headers, code-block copy buttons

## 🚀 Quick start

```bash
# 1. Clone & install
git clone https://github.com/your-username/ai-hub.git
cd ai-hub
npm install

# 2. Set up env
cp .env.example .env
# Edit .env — add at least one of GOOGLE_AI_API_KEY or OPENROUTER_API_KEY

# 3. Initialize the database
npm run db:push

# 4. Run dev server
npm run dev
```

Open <http://localhost:3000>, sign up, and start chatting.

## 🔑 Getting API keys (all free)

| Provider | Where | Notes |
| --- | --- | --- |
| **Google Gemini** | <https://aistudio.google.com/apikey> | **Free tier** — 250 requests/day on 2.5 Flash. Start here. |
| **OpenRouter** | <https://openrouter.ai/keys> | One key unlocks 25+ free models (Llama, DeepSeek, Gemma, Kimi…). No credit card required. |
| Google OAuth (optional) | <https://console.cloud.google.com/apis/credentials> | Only if you want "Sign in with Google" |

You only need **one** of the AI keys. The model selector will gray out models whose provider isn't configured.

## 📁 Project structure

```
src/
├── app/
│   ├── (auth)/              # /login, /signup
│   ├── (dashboard)/chat/    # Authenticated chat UI
│   └── api/                 # Backend routes (chat, upload, models, auth)
├── components/
│   ├── chat/                # ChatWindow, MessageBubble, ModelSelector...
│   ├── forms/               # LoginForm, SignupForm
│   └── ui/                  # shadcn-style primitives
├── lib/
│   ├── ai/                  # ⭐ Heart of the system
│   │   ├── providers/       # gemini.ts, openrouter.ts (OpenAI-compatible)
│   │   ├── discover.ts      # Live model discovery from OpenRouter /models
│   │   ├── router.ts        # Routes a model id → provider
│   │   └── streaming.ts     # SSE framing
│   ├── auth/                # NextAuth v5 config (with edge-safe split)
│   ├── db/                  # Prisma client + query helpers
│   └── storage/             # File upload to public/uploads/
└── middleware.ts            # Route protection
```

## 🛠️ Tech stack

- **Framework** — Next.js 14 (App Router) + TypeScript
- **Styling** — Tailwind CSS, shadcn/ui primitives, `next-themes` for dark mode
- **Database** — Prisma + SQLite (swap to Postgres for production — one line in `schema.prisma`)
- **Auth** — NextAuth v5 (beta) with Credentials + Google providers
- **AI SDKs** — `@google/generative-ai` (Gemini), `openai` (OpenRouter-compatible)
- **State** — Zustand-ready; React Query for server state

## 🧩 Adding a new provider

Most providers are OpenAI-compatible — just point at a different `baseURL`:

```ts
// src/lib/ai/providers/your-provider.ts
import OpenAI from "openai";
import type { ChatProvider } from "@/lib/ai/types";

export const yourProvider: ChatProvider = {
  id: "your-provider",
  async *stream(req, signal) {
    const client = new OpenAI({
      apiKey: process.env.YOUR_PROVIDER_KEY,
      baseURL: "https://api.your-provider.com/v1",
    });
    const stream = await client.chat.completions.create(
      { model: req.model, messages: req.messages, stream: true },
      { signal },
    );
    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) yield delta;
    }
  },
};
```

Then register it in `src/lib/ai/router.ts` and (optionally) seed model entries in `src/lib/ai/discover.ts`.

## 🚢 Deploying to Vercel

1. Push to GitHub
2. Import the repo into Vercel
3. Switch the Prisma datasource to PostgreSQL (Vercel Postgres, Neon, or Supabase):
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
4. Add env vars in Vercel:
   - `DATABASE_URL` — Postgres connection string
   - `AUTH_SECRET` — generate with `openssl rand -base64 32`
   - `NEXTAUTH_URL` — your Vercel URL
   - `GOOGLE_AI_API_KEY` and/or `OPENROUTER_API_KEY`
5. Deploy. Vercel will run `prisma generate` via `postinstall`.

> ⚠️ For production with multiple users, replace local file storage in `src/lib/storage/upload.ts` with Cloudflare R2 or S3.

## 🗺️ Roadmap

- [x] Phase 1 — Foundation (Next.js, Prisma, NextAuth, UI)
- [x] Phase 2 — AI integration (Gemini + OpenRouter, streaming, model router)
- [x] Phase 3a — File handling (images, text files, vision)
- [ ] Phase 3b — PDF parsing, Cloudflare R2 storage
- [ ] Phase 4 — Stripe billing, usage limits, rate limiting

## 📄 License

[MIT](./LICENSE) — do whatever you want, just don't blame me if it breaks.

## 🙏 Credits

Built as a personal project. Inspired by OpenRouter, Poe, and T3 Chat.
