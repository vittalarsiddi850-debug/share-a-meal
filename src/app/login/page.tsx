"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Sparkles } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import type { UserRole } from "@/types/foodloop";

interface DemoAccount {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  badge: string;
}

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/auth/login")
      .then((r) => r.json())
      .then((d) => setDemoAccounts(d.demoAccounts ?? []))
      .catch(() => {});
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Invalid credentials");
        return;
      }
      await refreshUser();
      router.push("/dashboard");
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (demoAccountId: string) => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demoAccountId }),
      });
      if (!res.ok) {
        setError("Could not start demo session");
        return;
      }
      await refreshUser();
      router.push("/dashboard");
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 sm:py-12 grid md:grid-cols-2 gap-6 items-start">
      {/* Email/Password Sign In */}
      <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Sign in to Share a Meal</h1>
          <p className="text-sm text-stone-600 mt-1">
            Access your donor, NGO, volunteer, or admin dashboard.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-sm"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@organization.org"
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-sm font-semibold" htmlFor="password">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-emerald-800 hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-semibold text-sm disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="text-sm text-stone-600 text-center">
          New to Share a Meal?{" "}
          <Link
            href="/signup"
            className="font-semibold text-emerald-800 hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>

      {/* Interactive Demo Mode */}
      <div className="bg-amber-50/70 rounded-3xl border border-amber-200 p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2 text-amber-950">
          <Sparkles className="w-5 h-5 text-amber-700" />
          <h2 className="text-lg font-bold">Explore in Demo Mode</h2>
        </div>
        <p className="text-xs text-stone-700 leading-relaxed">
          Select a sample role below to test workflows immediately without
          entering credentials. All demo listings and metrics are clearly labeled.
        </p>

        <div className="space-y-2.5">
          {demoAccounts.map((acc) => (
            <button
              key={acc.id}
              type="button"
              disabled={loading}
              onClick={() => handleDemoLogin(acc.id)}
              className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl bg-white border border-amber-200 hover:border-emerald-700 hover:bg-emerald-50/40 text-left transition-colors"
            >
              <div className="min-w-0">
                <div className="text-sm font-bold text-stone-900 truncate">
                  {acc.fullName}
                </div>
                <div className="text-xs text-stone-500 truncate">{acc.email}</div>
              </div>
              <span className="shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-900 capitalize">
                {acc.badge}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
