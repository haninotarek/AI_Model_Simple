"use client";

import { Sparkles, Code2, Lightbulb, BookOpen } from "lucide-react";

const SUGGESTIONS = [
  {
    icon: Sparkles,
    title: "Brainstorm",
    prompt: "Give me 5 creative ideas for a weekend side project I can finish in a day.",
  },
  {
    icon: Code2,
    title: "Explain code",
    prompt: "Explain what a JavaScript Promise is, with a simple real-world analogy.",
  },
  {
    icon: Lightbulb,
    title: "Make a plan",
    prompt: "Plan a productive 4-hour study block on a topic of my choice.",
  },
  {
    icon: BookOpen,
    title: "Summarize",
    prompt: "Summarize the key ideas of Atomic Habits in 5 bullet points.",
  },
];

export function EmptyState({
  onPick,
}: {
  onPick: (prompt: string) => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6 animate-in fade-in duration-500">
      <div className="mb-6 h-14 w-14 rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-orange-400 flex items-center justify-center shadow-lg">
        <Sparkles className="h-7 w-7 text-white" />
      </div>
      <h2 className="text-3xl font-bold tracking-tight">How can I help today?</h2>
      <p className="text-muted-foreground mt-2 max-w-md">
        Pick a suggestion or just start typing. Drag &amp; drop files or images
        into the chat.
      </p>

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-xl">
        {SUGGESTIONS.map((s) => (
          <button
            key={s.title}
            type="button"
            onClick={() => onPick(s.prompt)}
            className="group flex items-start gap-3 rounded-xl border bg-card p-3 text-left hover:bg-accent hover:border-accent-foreground/20 transition-all"
          >
            <span className="mt-0.5 rounded-lg bg-muted p-1.5 group-hover:scale-110 transition-transform">
              <s.icon className="h-4 w-4 text-muted-foreground" />
            </span>
            <span className="flex flex-col min-w-0">
              <span className="font-medium text-sm">{s.title}</span>
              <span className="text-xs text-muted-foreground line-clamp-2">
                {s.prompt}
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
