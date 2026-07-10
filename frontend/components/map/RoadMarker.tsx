"use client";

import React from "react";
import { Marker, Popup } from "react-leaflet";
import L from "leaflet";
import { riskLabel } from "@/utils/format";

interface Road {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  failure_risk_score: number;
  contractor_name?: string;
  region?: string;
}

interface RoadMarkerProps {
  road: Road;
  onClick: (roadId: number) => void;
}

export function RoadMarker({ road, onClick }: RoadMarkerProps) {
  const score = road.failure_risk_score || 0;
  const label = riskLabel(score);

  // Generate a premium pulsing custom HTML icon based on the risk level
  const createMarkerHtml = () => {
    let size = 16;
    let className = "relative flex items-center justify-center";
    let pulseRing = "";

    if (label === "VERY_HIGH") {
      size = 32;
      pulseRing = `
        <span class="absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75 animate-marker-pulse"></span>
        <span class="relative inline-flex rounded-full h-4 w-4 bg-red-500 border border-white/50"></span>
      `;
    } else if (label === "HIGH") {
      size = 24;
      pulseRing = `
        <span class="absolute inline-flex h-full w-full rounded-full bg-orange-400/50 opacity-75 animate-ping"></span>
        <span class="relative inline-flex rounded-full h-3 w-3 bg-orange-500 border border-white/30"></span>
      `;
    } else if (label === "MEDIUM") {
      size = 20;
      pulseRing = `
        <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-yellow-500 border border-white/20"></span>
      `;
    } else {
      size = 16;
      pulseRing = `
        <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
      `;
    }

    return `
      <div class="${className}" style="width: ${size}px; height: ${size}px;">
        ${pulseRing}
      </div>
    `;
  };

  // Construct Leaflet DivIcon
  const customIcon = typeof window !== "undefined"
    ? new L.DivIcon({
        className: "custom-leaflet-marker",
        html: createMarkerHtml(),
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      })
    : undefined;

  if (!customIcon) return null;

  return (
    <Marker
      position={[road.latitude, road.longitude]}
      icon={customIcon}
      eventHandlers={{
        click: () => onClick(road.id),
      }}
    >
      <Popup className="premium-map-popup">
        <div className="flex flex-col gap-1 text-xs select-none">
          <span className="font-bold text-zinc-100 uppercase tracking-wide">
            {road.name}
          </span>
          <div className="flex justify-between items-center gap-4 mt-1 border-t border-white/5 pt-1">
            <span className="text-zinc-500">Risk Score:</span>
            <span className={`font-semibold ${
              label === "VERY_HIGH" ? "text-red-400" :
              label === "HIGH" ? "text-orange-400" :
              label === "MEDIUM" ? "text-yellow-400" : "text-emerald-400"
            }`}>
              {score}% ({label.replace("_", " ")})
            </span>
          </div>
        </div>
      </Popup>
    </Marker>
  );
}
export default RoadMarker;
