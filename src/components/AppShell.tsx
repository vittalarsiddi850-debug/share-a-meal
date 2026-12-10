"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Compass,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  ShieldCheck,
  Sprout,
  Truck,
  User,
  ClipboardList,
  PackageCheck,
} from "lucide-react";
import { useAuth } from "./AuthProvider";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, unreadCount, notifications, markNotificationRead, logout } =
    useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [notifOpen, setNotifOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const navItems = [
    { href: "/discover", label: "Discover", icon: Compass, show: true },
    {
      href: "/listings/new",
      label: "Donate",
      icon: PlusCircle,
      show: !user || user.role === "donor" || user.role === "admin",
    },
    {
      href: "/my-listings",
      label: "My Listings",
      icon: ClipboardList,
      show: user?.role === "donor",
    },
    {
      href: "/my-claims",
      label: "My Claims",
      icon: PackageCheck,
      show: user?.role === "receiver",
    },
    {
      href: "/volunteer",
      label: "Tasks",
      icon: Truck,
      show: user?.role === "volunteer",
    },
    {
      href: "/admin",
      label: "Admin",
      icon: ShieldCheck,
      show: user?.role === "admin",
    },
    {
      href: "/dashboard",
      label: "Dashboard",
      icon: LayoutDashboard,
      show: Boolean(user),
    },
  ].filter((item) => item.show);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-stone-900">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-stone-200">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="flex items-center gap-2 font-bold text-lg text-emerald-900"
            >
              <span className="w-9 h-9 rounded-xl bg-emerald-800 text-white flex items-center justify-center">
                <Sprout className="w-5 h-5" />
              </span>
              <span>Share a Meal</span>
            </Link>

            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-1"
            >
              {navItems.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== "/" && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? "bg-emerald-50 text-emerald-900"
                        : "text-stone-700 hover:bg-stone-100"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {user?.isDemo && (
              <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-300">
                Demo Mode
              </span>
            )}

            {user ? (
              <>
                {/* Notification Bell */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setNotifOpen((o) => !o)}
                    aria-label="Notifications"
                    className="relative p-2.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700"
                  >
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-orange-600 text-white text-xs font-bold flex items-center justify-center">
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-stone-200 p-3 z-50">
                      <div className="flex items-center justify-between pb-2 mb-2 border-b border-stone-100">
                        <span className="font-semibold text-sm">
                          Notifications
                        </span>
                        <div className="flex items-center gap-3">
                          {unreadCount > 0 && (
                            <button
                              type="button"
                              onClick={() => markNotificationRead()}
                              className="text-xs font-medium text-emerald-800 hover:underline"
                            >
                              Mark all read
                            </button>
                          )}
                          <Link
                            href="/notifications"
                            onClick={() => setNotifOpen(false)}
                            className="text-xs font-medium text-stone-600 hover:underline"
                          >
                            View all
                          </Link>
                        </div>
                      </div>
                      <div className="max-h-72 overflow-y-auto space-y-2">
                        {notifications.length === 0 ? (
                          <p className="text-sm text-stone-500 py-6 text-center">
                            No notifications yet.
                          </p>
                        ) : (
                          notifications.slice(0, 6).map((n) => (
                            <Link
                              key={n.id}
                              href={n.link || "/notifications"}
                              onClick={() => {
                                markNotificationRead(n.id);
                                setNotifOpen(false);
                              }}
                              className={`block p-2.5 rounded-xl border text-left transition-colors ${
                                n.isRead
                                  ? "bg-white border-stone-100 text-stone-600"
                                  : "bg-emerald-50/70 border-emerald-200 text-stone-900"
                              }`}
                            >
                              <div className="text-xs font-semibold">
                                {n.title}
                              </div>
                              <div className="text-xs mt-0.5 line-clamp-2">
                                {n.message}
                              </div>
                            </Link>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <Link
                  href="/settings"
                  className="hidden sm:inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-sm font-medium"
                >
                  <User className="w-4 h-4 text-emerald-800" />
                  <span className="max-w-[130px] truncate">{user.fullName}</span>
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Log out"
                  className="p-2.5 rounded-xl border border-stone-200 bg-white hover:bg-rose-50 hover:text-rose-700 text-stone-600"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="px-3.5 py-2 rounded-xl text-sm font-semibold text-stone-800 hover:bg-stone-100"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-emerald-800 text-white hover:bg-emerald-900"
                >
                  Join Share a Meal
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-24 md:pb-12">{children}</main>

      {/* Desktop Footer */}
      <footer className="hidden md:block border-t border-stone-200 bg-white py-6 text-xs text-stone-600">
        <div className="max-w-6xl mx-auto px-4 flex flex-wrap items-center justify-between gap-4">
          <p>
            <strong>Share a Meal</strong> coordinates surplus food donations between
            donors and verified community organizations. Share a Meal does not
            inspect or certify food as safe; all participants must follow local
            food-safety regulations.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/discover" className="hover:underline">
              Browse Food
            </Link>
            <Link href="/signup" className="hover:underline">
              Register Organization
            </Link>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky Bottom Navigation (One-Handed Reach) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-stone-200 px-2 py-1.5 flex items-center justify-around shadow-lg"
      >
        <Link
          href="/discover"
          className={`flex flex-col items-center justify-center min-w-[60px] min-h-[48px] rounded-xl text-[11px] font-medium ${
            pathname === "/discover" ? "text-emerald-800 bg-emerald-50" : "text-stone-600"
          }`}
        >
          <Compass className="w-5 h-5 mb-0.5" />
          Discover
        </Link>

        {(!user || user.role === "donor") && (
          <Link
            href={user ? "/listings/new" : "/signup?role=donor"}
            className={`flex flex-col items-center justify-center min-w-[60px] min-h-[48px] rounded-xl text-[11px] font-medium ${
              pathname === "/listings/new"
                ? "text-emerald-800 bg-emerald-50"
                : "text-stone-600"
            }`}
          >
            <PlusCircle className="w-5 h-5 mb-0.5" />
            Donate
          </Link>
        )}

        {user?.role === "receiver" && (
          <Link
            href="/my-claims"
            className={`flex flex-col items-center justify-center min-w-[60px] min-h-[48px] rounded-xl text-[11px] font-medium ${
              pathname === "/my-claims"
                ? "text-emerald-800 bg-emerald-50"
                : "text-stone-600"
            }`}
          >
            <PackageCheck className="w-5 h-5 mb-0.5" />
            Claims
          </Link>
        )}

        {user?.role === "volunteer" && (
          <Link
            href="/volunteer"
            className={`flex flex-col items-center justify-center min-w-[60px] min-h-[48px] rounded-xl text-[11px] font-medium ${
              pathname === "/volunteer"
                ? "text-emerald-800 bg-emerald-50"
                : "text-stone-600"
            }`}
          >
            <Truck className="w-5 h-5 mb-0.5" />
            Tasks
          </Link>
        )}

        {user?.role === "admin" && (
          <Link
            href="/admin"
            className={`flex flex-col items-center justify-center min-w-[60px] min-h-[48px] rounded-xl text-[11px] font-medium ${
              pathname === "/admin"
                ? "text-emerald-800 bg-emerald-50"
                : "text-stone-600"
            }`}
          >
            <ShieldCheck className="w-5 h-5 mb-0.5" />
            Admin
          </Link>
        )}

        <Link
          href={user ? "/dashboard" : "/login"}
          className={`flex flex-col items-center justify-center min-w-[60px] min-h-[48px] rounded-xl text-[11px] font-medium ${
            pathname === "/dashboard"
              ? "text-emerald-800 bg-emerald-50"
              : "text-stone-600"
          }`}
        >
          <LayoutDashboard className="w-5 h-5 mb-0.5" />
          {user ? "Home" : "Sign In"}
        </Link>

        {user && (
          <Link
            href="/notifications"
            className={`relative flex flex-col items-center justify-center min-w-[60px] min-h-[48px] rounded-xl text-[11px] font-medium ${
              pathname === "/notifications"
                ? "text-emerald-800 bg-emerald-50"
                : "text-stone-600"
            }`}
          >
            <Bell className="w-5 h-5 mb-0.5" />
            Alerts
            {unreadCount > 0 && (
              <span className="absolute top-1 right-2.5 w-2.5 h-2.5 rounded-full bg-orange-600" />
            )}
          </Link>
        )}
      </nav>
    </div>
  );
}
