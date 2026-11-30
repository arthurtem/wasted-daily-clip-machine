"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { formatCount, formatSchedule } from "@/lib/format";

export interface ScheduledRowClip {
  id: string;
  streamer_name: string;
  clip_title: string | null;
  yt_title: string | null;
  thumb_url: string | null;
  reddit_score: number | null;
  scheduled_at: string | null;
  after_cap: boolean;
}

function title(clip: ScheduledRowClip): string {
  return clip.yt_title ?? clip.clip_title ?? clip.id;
}

export default function ScheduledRow({
  clip,
  index,
  readOnly,
}: {
  clip: ScheduledRowClip;
  index: number;
  readOnly: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function stop() {
    if (readOnly) {
      return;
    }
    if (!window.confirm("Stop this clip from going out?")) {
      return;
    }
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/clips/${clip.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "rejected" }),
      });
      const data = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;
      if (!response.ok) {
        throw new Error(data?.error ?? `Request failed (${response.status})`);
      }
      router.refresh();
    } catch (stopError) {
      setError(
        stopError instanceof Error ? stopError.message : "Request failed.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="border-b border-zinc-800/80 bg-zinc-900/40 last:border-b-0">
      <div className="flex items-center gap-4 px-4 py-3">
        {clip.thumb_url ? (
          <img
            src={clip.thumb_url}
            alt={`Preview for ${clip.streamer_name}`}
            loading="lazy"
            className="aspect-[9/16] w-12 shrink-0 rounded-md bg-black object-cover"
          />
        ) : (
          <div className="aspect-[9/16] w-12 shrink-0 rounded-md bg-black" />
        )}

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">
            {clip.streamer_name} · {title(clip)}
          </p>
          <p className="mt-0.5 truncate text-xs text-zinc-500">
            {clip.clip_title ?? clip.id}
            {clip.reddit_score != null
              ? ` · Reddit ${formatCount(clip.reddit_score)}`
              : ""}
          </p>
        </div>

        <div className="shrink-0 text-right">
          <p className="text-xs font-medium text-zinc-200">
            {clip.after_cap ? "After daily cap" : formatSchedule(clip.scheduled_at)}
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            {clip.after_cap ? "waiting for the 24h window" : `slot ${index + 1}`}
          </p>
        </div>

        <button
          type="button"
          onClick={stop}
          disabled={readOnly || pending}
          className="shrink-0 rounded-lg border border-red-900 px-3 py-2 text-xs font-semibold text-red-200 transition hover:bg-red-950/60 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? "Stopping…" : "Stop"}
        </button>
      </div>
      {error ? (
        <p role="alert" className="px-4 pb-3 text-xs text-red-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}
