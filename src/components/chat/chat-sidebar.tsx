"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  LogOut,
  MessageSquarePlus,
  Trash2,
  Sparkles,
  MoreHorizontal,
} from "lucide-react";
import type { Session } from "next-auth";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ThemeToggle } from "@/components/theme-toggle";
import { DeleteChatDialog } from "@/components/chat/delete-chat-dialog";
import { cn } from "@/lib/utils/helpers";

type ChatSummary = {
  id: string;
  title: string;
  model: string;
  updatedAt: string;
};

type DeleteTarget =
  | { type: "one"; id: string; title: string }
  | { type: "all" }
  | null;

export function ChatSidebar({ user }: { user: Session["user"] }) {
  const router = useRouter();
  const pathname = usePathname();
  const qc = useQueryClient();
  const [target, setTarget] = useState<DeleteTarget>(null);

  const { data } = useQuery({
    queryKey: ["chats"],
    queryFn: async () => {
      const res = await fetch("/api/chats");
      if (!res.ok) throw new Error("Failed to load chats");
      return (await res.json()) as { chats: ChatSummary[] };
    },
    refetchOnWindowFocus: false,
  });

  async function performDelete() {
    if (!target) return;

    if (target.type === "one") {
      const res = await fetch(`/api/chat/${target.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete chat");
      await qc.invalidateQueries({ queryKey: ["chats"] });
      if (pathname?.includes(target.id)) router.push("/chat");
    } else {
      const res = await fetch(`/api/chats`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to clear chats");
      await qc.invalidateQueries({ queryKey: ["chats"] });
      router.push("/chat");
    }
  }

  const hasChats = (data?.chats.length ?? 0) > 0;

  return (
    <>
      <aside className="w-64 shrink-0 border-r bg-card/40 flex flex-col">
        <div className="p-3 border-b">
          <div className="flex items-center justify-between gap-2 px-2 pb-3">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-violet-500 via-fuchsia-500 to-orange-400 flex items-center justify-center shadow">
                <Sparkles className="h-3.5 w-3.5 text-white" />
              </div>
              <span className="font-semibold">AI Hub</span>
            </div>
            {hasChats && (
              <button
                onClick={() => setTarget({ type: "all" })}
                className="text-muted-foreground hover:text-destructive transition-colors p-1"
                aria-label="Delete all chats"
                title="Delete all chats"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            )}
          </div>
          <Button asChild className="w-full" size="sm">
            <Link href="/chat">
              <MessageSquarePlus className="h-4 w-4" />
              New chat
            </Link>
          </Button>
        </div>

        <ScrollArea className="flex-1">
          <nav className="p-2 space-y-0.5">
            {!hasChats && (
              <p className="px-2 py-4 text-xs text-muted-foreground text-center">
                No chats yet. Start a new one above.
              </p>
            )}
            {data?.chats.map((chat) => {
              const active = pathname === `/chat/${chat.id}`;
              return (
                <Link
                  key={chat.id}
                  href={`/chat/${chat.id}`}
                  className={cn(
                    "group flex items-center justify-between rounded-lg px-2.5 py-2 text-sm hover:bg-accent transition-all",
                    active && "bg-accent",
                  )}
                >
                  <span className="truncate flex-1">{chat.title}</span>
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setTarget({
                        type: "one",
                        id: chat.id,
                        title: chat.title,
                      });
                    }}
                    className={cn(
                      "text-muted-foreground hover:text-destructive transition-all p-1",
                      active
                        ? "opacity-100"
                        : "opacity-0 group-hover:opacity-100",
                    )}
                    aria-label={`Delete "${chat.title}"`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </Link>
              );
            })}
          </nav>
        </ScrollArea>

        <div className="border-t p-3 flex items-center justify-between gap-2">
          <div className="text-xs truncate flex-1">
            <p className="font-medium truncate">{user?.name ?? "User"}</p>
            <p className="text-muted-foreground truncate">{user?.email}</p>
          </div>
          <ThemeToggle />
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => signOut({ callbackUrl: "/" })}
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </aside>

      <DeleteChatDialog
        open={!!target}
        onOpenChange={(open) => !open && setTarget(null)}
        title={
          target?.type === "all"
            ? "Delete all chats?"
            : `Delete "${target?.type === "one" ? target.title : ""}"?`
        }
        description={
          target?.type === "all"
            ? "This will permanently delete every chat and message. This action cannot be undone."
            : "This chat and all its messages will be permanently deleted."
        }
        onConfirm={performDelete}
      />
    </>
  );
}
