"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { ShimmerText } from "@/components/ui/ShimmerText";
import { Filter, Search } from "lucide-react";
import { STAGGER_ITEM } from "@/lib/animations";
import { motion } from "framer-motion";
import { api } from "@/lib/api";
import { useCountUp } from "@/hooks/useCountUp";

// Import MapView dynamically to prevent server-side window is not defined errors.
const DynamicMapView = dynamic(() => import("@/components/map/MapView"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full skeleton rounded-3xl flex items-center justify-center">
      <span className="text-zinc-500 font-sans text-sm tracking-wide">
        Calibrating Satellite Geo-Coordinates...
      </span>
    </div>
  ),
});

export default function CitizenDashboardPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [regionFilter, setRegionFilter] = useState("");
  const [riskFilter, setRiskFilter] = useState("");

  const [focusSearch, setFocusSearch] = useState(false);
  const [totalWasted, setTotalWasted] = useState<number>(0);

  useEffect(() => {
    api.get("/dashboard/stats")
      .then(res => {
        setTotalWasted(res.data.total_wasted_inr || 23400000);
      })
      .catch(err => {
        console.error("Failed to fetch dashboard stats:", err);
        setTotalWasted(23400000);
      });
  }, []);

  const animatedWasted = useCountUp(totalWasted, 2500);
  const formattedWasted = `₹${(animatedWasted / 10000000).toFixed(2)} Cr`;

  return (
    <div className="w-full h-full flex flex-col gap-6 cursor-none select-none">
      {/* Hero Wasted Spend Banner */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-strong rounded-3xl border border-white/10 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 select-none relative overflow-hidden shrink-0 shadow-xl"
      >
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-sans font-bold tracking-widest text-zinc-500 uppercase">
            Estimated public funds wasted on failed roads
          </span>
          <span className="text-4xl font-bold font-sans text-white tracking-tight">
            {formattedWasted}
          </span>
          <span className="text-[10px] text-zinc-500 font-sans tracking-wide">
            Based on Budget Efficiency Index across all tracked road segments
          </span>
        </div>
        <div className="flex items-center">
          <span className="inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-semibold font-sans tracking-wide bg-red-500/10 text-red-400 border border-red-500/20 select-none animate-pulse-slow">
            Ludhiana District · Live
          </span>
        </div>
      </motion.div>

      {/* Top Filter and Search Bar */}
      <motion.div
        variants={STAGGER_ITEM}
        initial="hidden"
        animate="visible"
        className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/5 p-4 rounded-3xl border border-white/5 select-none"
      >
        <div className="flex flex-col select-none">
          <ShimmerText
            text="ROAD INFRASTRUCTURE INTELLIGENCE MAP"
            as="h1"
            className="text-lg font-bold tracking-wider"
          />
          <span className="text-xs text-zinc-500 font-sans tracking-wide">
            Interactive heat sensors showcasing monitored failure zones and risk evaluations.
          </span>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* Autocomplete / search input */}
          <div className="relative">
            <Search size={14} className="absolute left-3.5 top-3 text-zinc-500" />
            <input
              type="text"
              placeholder="Search segments..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onFocus={() => setFocusSearch(true)}
              onBlur={() => setFocusSearch(false)}
              className={`bg-white/5 border border-white/10 rounded-2xl py-2 pl-9 pr-4 text-xs text-white outline-none w-48 transition-all duration-300 font-sans ${
                focusSearch ? "bg-white/10 border-white/30 w-56" : "hover:bg-white/8"
              }`}
              data-hover
            />
          </div>

          <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-2xl px-3 py-2 text-xs text-zinc-400">
            <Filter size={12} />
            <select
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="bg-transparent text-white outline-none font-sans cursor-none select-none"
              data-hover
            >
              <option value="" className="bg-[#0a0a0a] text-white">All Regions</option>
              <option value="Ludhiana" className="bg-[#0a0a0a] text-white">Ludhiana Division</option>
              <option value="Model Town" className="bg-[#0a0a0a] text-white">Model Town</option>
              <option value="Sarabha Nagar" className="bg-[#0a0a0a] text-white">Sarabha Nagar</option>
            </select>
          </div>

          <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-2xl px-3 py-2 text-xs text-zinc-400">
            <Filter size={12} />
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              className="bg-transparent text-white outline-none font-sans cursor-none select-none"
              data-hover
            >
              <option value="" className="bg-[#0a0a0a] text-white">All Risks</option>
              <option value="VERY_HIGH" className="bg-[#0a0a0a] text-white">Very High</option>
              <option value="HIGH" className="bg-[#0a0a0a] text-white">High</option>
              <option value="MEDIUM" className="bg-[#0a0a0a] text-white">Medium</option>
              <option value="LOW" className="bg-[#0a0a0a] text-white">Low</option>
            </select>
          </div>
        </div>
      </motion.div>

      {/* Embedded Map Panel */}
      <motion.div
        variants={STAGGER_ITEM}
        initial="hidden"
        animate="visible"
        className="flex-1 min-h-[500px] h-[calc(100vh-200px)] w-full rounded-3xl"
      >
        <DynamicMapView
          searchTerm={searchTerm}
          regionFilter={regionFilter}
          riskFilter={riskFilter}
        />
      </motion.div>
    </div>
  );
}
