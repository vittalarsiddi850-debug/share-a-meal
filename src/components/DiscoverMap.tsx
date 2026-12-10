"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { AlertTriangle, Clock, MapPin } from "lucide-react";
import type { FoodListing } from "@/types/foodloop";
import {
  formatDateTime,
  formatTimeRemaining,
  isAlmostExpired,
} from "@/lib/utils";

function isValidCoord(lat?: number | null, lng?: number | null): boolean {
  if (lat == null || lng == null) return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return false;
  if (lat === 0 && lng === 0) return false;
  return true;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function DiscoverMap({
  listings,
  timezone,
}: {
  listings: FoodListing[];
  timezone?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const [tileError, setTileError] = useState(false);

  const { mappedListings, unmappedListings } = useMemo(() => {
    const mapped: FoodListing[] = [];
    const unmapped: FoodListing[] = [];
    for (const l of listings) {
      if (isValidCoord(l.lat, l.lng)) {
        mapped.push(l);
      } else {
        unmapped.push(l);
      }
    }
    return { mappedListings: mapped, unmappedListings: unmapped };
  }, [listings]);

  // Initialize Leaflet map once on mount
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [37.7749, -122.4194],
      zoom: 13,
      scrollWheelZoom: true,
    });

    const tileLayer = L.tileLayer(
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }
    );

    let tileErrorCount = 0;
    tileLayer.on("tileerror", () => {
      tileErrorCount++;
      if (tileErrorCount >= 2) {
        setTileError(true);
      }
    });
    tileLayer.on("tileload", () => {
      setTileError(false);
    });

    tileLayer.addTo(map);
    const group = L.layerGroup().addTo(map);

    mapRef.current = map;
    layerGroupRef.current = group;

    // Ensure proper sizing after dynamic mount or tab switch
    const resizeTimer = setTimeout(() => {
      map.invalidateSize();
    }, 100);

    const observer = new ResizeObserver(() => {
      map.invalidateSize();
    });
    observer.observe(containerRef.current);

    return () => {
      clearTimeout(resizeTimer);
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Update markers & fit bounds whenever mappedListings change
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (mappedListings.length === 0) {
      map.invalidateSize();
      return;
    }

    const bounds = L.latLngBounds([]);

    for (const l of mappedListings) {
      const lat = l.lat!;
      const lng = l.lng!;
      const urgent = isAlmostExpired(l.pickupDeadline, l.status);
      const pinColor = urgent ? "#d97706" : "#166534";

      const icon = L.divIcon({
        className: "share-a-meal-pin",
        html: `<div style="width:28px;height:28px;border-radius:9999px;background:${pinColor};border:3px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;color:#fff;font-size:11px;font-weight:700;">●</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        popupAnchor: [0, -14],
      });

      const deadlineStr = formatDateTime(l.pickupDeadline, timezone);
      const timeLeft = formatTimeRemaining(l.pickupDeadline);

      const popupHtml = `
        <div style="min-width:200px;font-family:system-ui,sans-serif;line-height:1.4;">
          <div style="font-weight:700;font-size:14px;color:#1c1917;margin-bottom:4px;">${escapeHtml(l.title)}</div>
          <div style="font-size:12px;color:#44403c;margin-bottom:2px;">
            <strong>Remaining:</strong> ${l.remainingQuantity} / ${l.quantity} ${escapeHtml(l.unit)}
          </div>
          <div style="font-size:12px;color:#44403c;margin-bottom:8px;">
            <strong>Deadline:</strong> ${escapeHtml(deadlineStr)} (${escapeHtml(timeLeft)})
          </div>
          <a href="/listings/${encodeURIComponent(l.id)}"
             style="display:inline-block;padding:6px 10px;border-radius:8px;background:#166534;color:#ffffff;font-size:12px;font-weight:600;text-decoration:none;">
            View Listing Details →
          </a>
        </div>
      `;

      const marker = L.marker([lat, lng], { icon }).bindPopup(popupHtml);
      marker.addTo(group);
      bounds.extend([lat, lng]);
    }

    map.invalidateSize();
    map.fitBounds(bounds, { padding: [45, 45], maxZoom: 15 });
  }, [mappedListings, timezone]);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl border border-stone-200 p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-base text-stone-900">
              Pickup Locations Map
            </h2>
            <p className="text-xs text-stone-600">
              {mappedListings.length} listing(s) pinned on map
              {unmappedListings.length > 0
                ? ` • ${unmappedListings.length} without coordinates (shown in address list below)`
                : ""}
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-stone-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-emerald-800 inline-block" />
              Available
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-amber-600 inline-block" />
              Almost Expired
            </span>
          </div>
        </div>

        {tileError && (
          <div
            role="status"
            className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <span>
              Map tiles could not load right now. You can still browse and open
              all listings from the address list below.
            </span>
          </div>
        )}

        {mappedListings.length === 0 ? (
          <div className="h-56 rounded-2xl bg-stone-50 border border-stone-200 flex items-center justify-center p-6 text-center text-sm text-stone-600">
            None of the matching listings have valid map coordinates. Use the
            address list below to view pickup locations.
          </div>
        ) : (
          <div
            ref={containerRef}
            aria-label="Interactive map of surplus food pickup locations"
            className="w-full h-[360px] sm:h-[420px] rounded-2xl border border-stone-200 overflow-hidden z-0"
          />
        )}
      </div>

      {/* Address List (includes both mapped & unmapped listings) */}
      <div className="bg-white rounded-3xl border border-stone-200 p-4 sm:p-5 space-y-3">
        <h3 className="font-bold text-sm text-stone-900">
          Pickup Address List ({listings.length})
        </h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {listings.map((l) => {
            const hasPin = isValidCoord(l.lat, l.lng);
            return (
              <Link
                key={l.id}
                href={`/listings/${l.id}`}
                className="flex items-start justify-between gap-3 p-3.5 rounded-2xl border border-stone-200 hover:border-emerald-700 hover:bg-emerald-50/30 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="font-bold text-sm text-stone-900 truncate">
                    {l.title}
                  </div>
                  <div className="flex items-start gap-1.5 text-xs text-stone-600">
                    <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-800" />
                    <span>{l.pickupAddress}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-stone-500">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Deadline: {formatDateTime(l.pickupDeadline, timezone)}
                    </span>
                  </div>
                  {!hasPin && (
                    <span className="inline-block text-[11px] font-medium text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                      Address only (no map coordinates)
                    </span>
                  )}
                </div>
                <span className="shrink-0 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-900">
                  {l.remainingQuantity} {l.unit}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
