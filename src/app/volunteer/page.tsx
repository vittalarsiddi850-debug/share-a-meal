"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, MapPin, Truck } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import type { VolunteerTask } from "@/types/foodloop";
import { formatDateTime, getStatusBadgeInfo, getStorageLabel } from "@/lib/utils";

export default function VolunteerPage() {
  const { user, loading: authLoading } = useAuth();
  const [tasks, setTasks] = useState<VolunteerTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/volunteer/tasks", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setTasks(d.tasks ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user && (user.role === "volunteer" || user.role === "admin")) {
      loadTasks();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [user, authLoading, loadTasks]);

  const acceptTask = async (taskId: string) => {
    setError("");
    setBusyId(taskId);
    try {
      const res = await fetch("/api/volunteer/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error ?? "Unable to accept task");
        return;
      }
      await loadTasks();
    } finally {
      setBusyId(null);
    }
  };

  const updateDelivery = async (
    claimId: string,
    status: "picked_up" | "delivered"
  ) => {
    setError("");
    setBusyId(claimId);
    try {
      const res = await fetch(`/api/claims/${claimId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error ?? "Unable to update delivery status");
        return;
      }
      await loadTasks();
    } finally {
      setBusyId(null);
    }
  };

  if (!authLoading && (!user || (user.role !== "volunteer" && user.role !== "admin"))) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center space-y-3">
        <h1 className="text-xl font-bold">Volunteer Access Required</h1>
        <p className="text-sm text-stone-600">
          Sign in with a volunteer account to browse and accept delivery tasks.
        </p>
        <Link
          href="/login"
          className="inline-block px-5 py-2.5 rounded-xl bg-emerald-800 text-white text-sm font-semibold"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">
          Volunteer Delivery Board
        </h1>
        <p className="text-sm text-stone-600">
          Accept open food rescue deliveries and update pickup/dropoff status.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-44 rounded-2xl bg-white border border-stone-200 animate-pulse" />
      ) : tasks.length === 0 ? (
        <div className="bg-white rounded-3xl border border-stone-200 p-10 text-center space-y-2">
          <h2 className="font-bold text-lg">No open delivery tasks</h2>
          <p className="text-sm text-stone-600">
            Check back soon for new NGO delivery requests.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {tasks.map((t) => {
            const badge = getStatusBadgeInfo(t.status);
            return (
              <div
                key={t.id}
                className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold border mb-1.5 ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                    <h2 className="font-bold text-lg text-stone-900">
                      {t.listingTitle}
                    </h2>
                    <p className="text-xs text-stone-600">
                      {t.quantityLabel} • {getStorageLabel(t.storageRequirement)} •
                      Deadline: {formatDateTime(t.pickupDeadline, user?.timezone)}
                    </p>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-2.5 text-xs bg-stone-50 p-3 rounded-xl border border-stone-200">
                  <div className="flex items-start gap-1.5">
                    <MapPin className="w-4 h-4 shrink-0 text-emerald-800" />
                    <span>
                      <strong>Pickup ({t.donorName}):</strong> {t.pickupAddress}
                    </span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <MapPin className="w-4 h-4 shrink-0 text-orange-700" />
                    <span>
                      <strong>Dropoff ({t.organizationName}):</strong>{" "}
                      {t.dropoffAddress}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {t.status === "open" && (
                    <button
                      type="button"
                      disabled={busyId === t.id}
                      onClick={() => acceptTask(t.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900"
                    >
                      <Truck className="w-4 h-4" />
                      Accept Delivery Task
                    </button>
                  )}

                  {t.status === "accepted" && (
                    <button
                      type="button"
                      disabled={busyId === t.claimId}
                      onClick={() => updateDelivery(t.claimId, "picked_up")}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900"
                    >
                      <Truck className="w-4 h-4" />
                      Mark Picked Up
                    </button>
                  )}

                  {t.status === "picked_up" && (
                    <button
                      type="button"
                      disabled={busyId === t.claimId}
                      onClick={() => updateDelivery(t.claimId, "delivered")}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Mark Delivered
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
