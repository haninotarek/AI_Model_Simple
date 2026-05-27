"use client";

import * as React from "react";
import * as ToastPrimitive from "@radix-ui/react-toast";
import { cn } from "@/lib/utils/helpers";

type Toast = { id: number; title: string; description?: string };

let listeners: Array<(toasts: Toast[]) => void> = [];
let memoryToasts: Toast[] = [];
let counter = 0;

export function toast(t: Omit<Toast, "id">) {
  const id = ++counter;
  memoryToasts = [...memoryToasts, { ...t, id }];
  listeners.forEach((l) => l(memoryToasts));
  setTimeout(() => {
    memoryToasts = memoryToasts.filter((x) => x.id !== id);
    listeners.forEach((l) => l(memoryToasts));
  }, 4000);
}

export function Toaster() {
  const [toasts, setToasts] = React.useState<Toast[]>([]);
  React.useEffect(() => {
    listeners.push(setToasts);
    return () => {
      listeners = listeners.filter((l) => l !== setToasts);
    };
  }, []);

  return (
    <ToastPrimitive.Provider>
      {toasts.map((t) => (
        <ToastPrimitive.Root
          key={t.id}
          className={cn(
            "bg-background text-foreground border rounded-md p-4 shadow-lg",
            "data-[state=open]:animate-in data-[state=closed]:animate-out",
          )}
        >
          <ToastPrimitive.Title className="font-semibold text-sm">
            {t.title}
          </ToastPrimitive.Title>
          {t.description && (
            <ToastPrimitive.Description className="text-sm text-muted-foreground mt-1">
              {t.description}
            </ToastPrimitive.Description>
          )}
        </ToastPrimitive.Root>
      ))}
      <ToastPrimitive.Viewport className="fixed bottom-0 right-0 z-[100] flex max-h-screen w-full flex-col-reverse p-4 sm:bottom-4 sm:right-4 sm:top-auto sm:flex-col md:max-w-[420px]" />
    </ToastPrimitive.Provider>
  );
}
