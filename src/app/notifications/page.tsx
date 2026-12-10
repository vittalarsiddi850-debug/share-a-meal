"use client";

import React from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { formatDateTime } from "@/lib/utils";

export default function NotificationsPage() {
  const { user, notifications, unreadCount, markNotificationRead } = useAuth();

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center space-y-3">
        <h1 className="text-xl font-bold">Sign in to view notifications</h1>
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
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Notifications</h1>
          <p className="text-xs text-stone-600 mt-0.5">
            In-app alerts are active. Email, SMS, and push channels are not
            configured in this environment.
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => markNotificationRead()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-stone-300 bg-white text-xs font-semibold hover:bg-stone-50"
          >
            <CheckCheck className="w-4 h-4" />
            Mark all read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="bg-white rounded-3xl border border-stone-200 p-10 text-center space-y-2">
          <Bell className="w-8 h-8 text-stone-300 mx-auto" />
          <h2 className="font-bold text-base">You&apos;re all caught up</h2>
          <p className="text-sm text-stone-600">
            New claims, status updates, and deadline alerts will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <Link
              key={n.id}
              href={n.link || "/dashboard"}
              onClick={() => markNotificationRead(n.id)}
              className={`block p-4 rounded-2xl border transition-colors ${
                n.isRead
                  ? "bg-white border-stone-200 text-stone-600"
                  : "bg-emerald-50/70 border-emerald-300 text-stone-900"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="font-bold text-sm">{n.title}</div>
                {!n.isRead && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-600 text-white">
                    New
                  </span>
                )}
              </div>
              <p className="text-xs mt-1">{n.message}</p>
              <div className="text-[11px] text-stone-400 mt-1.5">
                {formatDateTime(n.createdAt, user.timezone)}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
