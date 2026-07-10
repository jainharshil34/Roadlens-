"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { Filter, Eye, AlertOctagon } from "lucide-react";
import { ShimmerText } from "@/components/ui/ShimmerText";

// Dynamic map view load
const DynamicMapView = dynamic(() => import("@/components/map/MapView"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full skeleton rounded-3xl flex items-center justify-center select-none">
      <span className="text-zinc-500 font-sans text-xs tracking-wider uppercase font-semibold">
        Generating Heatmap thermal grids...
      </span>
    </div>
  ),
});

export default function MapIntelligencePage() {
  const [regionFilter, setRegionFilter] = useState("");
  const [riskFilter, setRiskFilter] = useState("");
  const [heatmapEnabled, setHeatmapEnabled] = useState(false);

  return (
    <div className="w-full h-[calc(100vh-140px)] rounded-3xl relative overflow-hidden select-none cursor-none border border-white/5 shadow-2xl">
      {/* Floating Control Bar: Top-center overlay */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[500] w-full max-w-xl px-4 pointer-events-none select-none">
        <div className="glass-strong border border-white/10 rounded-2xl p-3 flex items-center justify-between gap-4 pointer-events-auto shadow-2xl">
          {/* Controls Title */}
          <div className="flex items-center gap-2 select-none pl-2">
            <AlertOctagon size={16} className="text-zinc-400" />
            <span className="text-[10px] font-sans font-bold tracking-wider uppercase text-zinc-300">
              Audit Map Scanners
            </span>
          </div>

          {/* Filters lists */}
          <div className="flex items-center gap-2 shrink-0 select-none">
            {/* Region select */}
            <select
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="bg-white/5 border border-white/10 rounded-xl py-1.5 px-2 text-[10px] text-zinc-300 font-sans cursor-none outline-none select-none"
              data-hover
            >
              <option value="" className="bg-[#0a0a0a] text-white">All regions</option>
              <option value="Ludhiana" className="bg-[#0a0a0a] text-white">Ludhiana Scope</option>
              <option value="Model Town" className="bg-[#0a0a0a] text-white">Model Town</option>
            </select>

            {/* Risk select */}
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              className="bg-white/5 border border-white/10 rounded-xl py-1.5 px-2 text-[10px] text-zinc-300 font-sans cursor-none outline-none select-none"
              data-hover
            >
              <option value="" className="bg-[#0a0a0a] text-white">All Risks</option>
              <option value="VERY_HIGH" className="bg-[#0a0a0a] text-white">Very High</option>
              <option value="HIGH" className="bg-[#0a0a0a] text-white">High</option>
              <option value="MEDIUM" className="bg-[#0a0a0a] text-white">Medium</option>
            </select>

            {/* Heatmap toggle */}
            <button
              onClick={() => setHeatmapEnabled(!heatmapEnabled)}
              className={`flex items-center gap-1 py-1.5 px-3 rounded-xl border text-[10px] font-sans font-semibold uppercase cursor-none select-none ${
                heatmapEnabled
                  ? "bg-white text-black border-white"
                  : "bg-white/5 border-white/10 text-zinc-300"
              }`}
              data-hover
            >
              <Eye size={10} /> Heatmap
            </button>
          </div>
        </div>
      </div>

      {/* Main dynamic leaflet dark maps */}
      <DynamicMapView regionFilter={regionFilter} riskFilter={riskFilter} />
    </div>
  );
}
