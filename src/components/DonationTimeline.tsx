"use client";

import React from "react";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import type { ListingStatusEvent } from "@/types/foodloop";
import { formatDateTime } from "@/lib/utils";

const STAGES = [
  { key: "available", label: "Available" },
  { key: "claimed", label: "Claimed" },
  { key: "picked_up", label: "Picked Up" },
  { key: "delivered", label: "Delivered" },
] as const;

export function DonationTimeline({
  currentStatus,
  history = [],
  timezone,
  createdAt,
  claimedAt,
  pickedUpAt,
  deliveredAt,
  cancelledAt,
}: {
  currentStatus: string;
  history?: ListingStatusEvent[];
  timezone?: string;
  createdAt?: string;
  claimedAt?: string | null;
  pickedUpAt?: string | null;
  deliveredAt?: string | null;
  cancelledAt?: string | null;
}) {
  const getStageTime = (stage: string): string | null => {
    const match = [...history]
      .reverse()
      .find((h) => h.status === stage);
    if (match) return match.createdAt;
    if (stage === "available" && createdAt) return createdAt;
    if (stage === "claimed" && claimedAt) return claimedAt;
    if (stage === "picked_up" && pickedUpAt) return pickedUpAt;
    if (stage === "delivered" && deliveredAt) return deliveredAt;
    return null;
  };

  const stageOrder = ["available", "claimed", "picked_up", "delivered"];
  const activeIdx = stageOrder.indexOf(currentStatus);
  const isTerminalAlt =
    currentStatus === "expired" ||
    currentStatus === "cancelled" ||
    currentStatus === "removed";

  const altEvent = isTerminalAlt
    ? [...history].reverse().find((h) => h.status === currentStatus)
    : null;
  const altTime = altEvent?.createdAt ?? (currentStatus === "cancelled" ? cancelledAt : null);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {STAGES.map((stage, idx) => {
          const ts = getStageTime(stage.key);
          const completed =
            Boolean(ts) || (!isTerminalAlt && activeIdx >= idx);
          const isCurrent = !isTerminalAlt && currentStatus === stage.key;

          return (
            <div
              key={stage.key}
              className={`rounded-xl border p-2.5 text-xs transition-colors ${
                isCurrent
                  ? "border-emerald-700 bg-emerald-50 text-emerald-950"
                  : completed
                  ? "border-emerald-200 bg-emerald-50/40 text-stone-800"
                  : "border-stone-200 bg-stone-50 text-stone-400"
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold">
                {completed ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                ) : (
                  <Clock className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                )}
                <span>{stage.label}</span>
              </div>
              <div className="text-[11px] mt-1">
                {ts ? formatDateTime(ts, timezone) : "Pending"}
              </div>
            </div>
          );
        })}
      </div>

      {isTerminalAlt && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900">
          <XCircle className="w-4 h-4 shrink-0 text-rose-700" />
          <div>
            <strong className="capitalize">{currentStatus}</strong>
            {altTime ? ` — ${formatDateTime(altTime, timezone)}` : ""}
            {altEvent?.note ? ` (${altEvent.note})` : ""}
          </div>
        </div>
      )}
    </div>
  );
}
