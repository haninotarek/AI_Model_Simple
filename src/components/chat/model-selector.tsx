"use client";

import { useQuery } from "@tanstack/react-query";
import { Eye } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ModelInfo } from "@/lib/ai/types";

type ApiModel = ModelInfo & { available: boolean };

export function ModelSelector({
  value,
  onChange,
}: {
  value: string;
  onChange: (modelId: string) => void;
}) {
  const { data } = useQuery({
    queryKey: ["models"],
    queryFn: async () => {
      const res = await fetch("/api/models");
      if (!res.ok) throw new Error("Failed to load models");
      return (await res.json()) as { models: ApiModel[] };
    },
    staleTime: 60_000,
  });

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-[240px]">
        <SelectValue placeholder="Choose a model" />
      </SelectTrigger>
      <SelectContent>
        {data?.models.map((m) => (
          <SelectItem key={m.id} value={m.id} disabled={!m.available}>
            <span className="flex items-center gap-2">
              <span>{m.label}</span>
              {m.supportsVision && (
                <Eye
                  className="h-3 w-3 text-muted-foreground"
                  aria-label="Supports images"
                />
              )}
              {!m.available && (
                <span className="text-xs text-muted-foreground">
                  (no API key)
                </span>
              )}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
