import Link from "next/link";
import { Sparkles, Zap, Shield, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth/config";
import { redirect } from "next/navigation";

export default async function HomePage() {
  const session = await auth();
  if (session?.user) redirect("/chat");

  return (
    <main className="relative min-h-screen flex flex-col">
      {/* Subtle background gradient */}
      <div className="pointer-events-none absolute inset-0 -z-10 [background:radial-gradient(60%_50%_at_50%_0%,hsl(262_83%_60%/0.12),transparent_60%)]" />

      <nav className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-violet-500 via-fuchsia-500 to-orange-400 flex items-center justify-center shadow">
            <Sparkles className="h-3.5 w-3.5 text-white" />
          </div>
          <span className="font-semibold">AI Hub</span>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href="/login">Sign in</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/signup">Get started</Link>
          </Button>
        </div>
      </nav>

      <section className="flex-1 flex flex-col items-center justify-center px-6 text-center max-w-3xl mx-auto">
        <span className="inline-flex items-center gap-1.5 rounded-full border bg-card/50 backdrop-blur px-3 py-1 text-xs font-medium text-muted-foreground mb-6">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Free models available
        </span>

        <h1 className="text-5xl sm:text-6xl font-bold tracking-tight bg-gradient-to-br from-foreground to-foreground/70 bg-clip-text">
          One chat.
          <br />
          Every AI model.
        </h1>

        <p className="mt-6 text-lg text-muted-foreground max-w-xl">
          Talk to Gemini, GPT-4o, Claude, Llama, and DeepSeek through a single,
          beautiful interface. Save conversations, upload images, switch models
          mid-thread.
        </p>

        <div className="mt-8 flex items-center gap-3">
          <Button asChild size="lg">
            <Link href="/signup">Start chatting — free</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/login">I have an account</Link>
          </Button>
        </div>

        <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-4 w-full">
          <Feature
            icon={<Zap className="h-4 w-4" />}
            title="Streaming"
            text="Real-time responses, just like the real apps."
          />
          <Feature
            icon={<Layers className="h-4 w-4" />}
            title="Multi-model"
            text="Pick the best model for the task in one click."
          />
          <Feature
            icon={<Shield className="h-4 w-4" />}
            title="Your data"
            text="Stored locally in your own database. Yours forever."
          />
        </div>
      </section>

      <footer className="text-center text-xs text-muted-foreground py-6">
        Built with Next.js · Tailwind · Prisma
      </footer>
    </main>
  );
}

function Feature({
  icon,
  title,
  text,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="rounded-2xl border bg-card/50 backdrop-blur p-4 text-left">
      <div className="h-7 w-7 rounded-lg bg-muted flex items-center justify-center mb-2">
        {icon}
      </div>
      <div className="font-medium text-sm">{title}</div>
      <p className="text-xs text-muted-foreground mt-1">{text}</p>
    </div>
  );
}
