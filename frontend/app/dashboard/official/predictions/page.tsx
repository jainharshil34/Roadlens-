"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Calendar, AlertTriangle, ShieldCheck, DollarSign, Activity, FileText, ChevronRight } from "lucide-react";
import { api } from "@/lib/api";
import { ShimmerText } from "@/components/ui/ShimmerText";
import { StatCard } from "@/components/ui/StatCard";
import { TiltCard } from "@/components/ui/TiltCard";

interface Prediction {
  road_id: number;
  road_name: string;
  monsoon_pattern: string;
  failure_probability: number;
  predicted_failure_month: string;
  estimated_repair_cost_inr: number;
  recommended_action: string;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  basis: string;
}

const MONTH_COLUMNS = [
  "June 2025",
  "July 2025",
  "August 2025",
  "September 2025",
  "October 2025",
  "November 2025",
  "December 2025",
];

const getMonthColumn = (monthStr: string) => {
  const s = monthStr.toLowerCase();
  if (s.includes("june")) return "June 2025";
  if (s.includes("july")) return "July 2025";
  if (s.includes("august") || s.includes("aug")) return "August 2025";
  if (s.includes("september") || s.includes("sep")) return "September 2025";
  if (s.includes("october") || s.includes("oct")) return "October 2025";
  if (s.includes("november") || s.includes("nov")) return "November 2025";
  if (s.includes("december") || s.includes("dec")) return "December 2025";
  return null;
};

export default function PredictionCalendarPage() {
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/intelligence/predictions")
      .then((res) => {
        setPredictions(res.data);
        setLoading(false);
      })
      .catch((bulkErr) => {
        console.warn("Failed to load predictions bulk, falling back to sequential:", bulkErr);
        api.get("/roads")
          .then(async (res) => {
            const roads = res.data;
            const preds: Prediction[] = [];
            for (const road of roads) {
              try {
                const predRes = await api.get(`/intelligence/roads/${road.id}/prediction`);
                preds.push(predRes.data);
              } catch (e) {
                console.error(`Failed to load prediction for road ${road.id}`, e);
              }
            }
            setPredictions(preds);
            setLoading(false);
          })
          .catch((err) => {
            console.error("Failed to load roads, fallback mock data in place:", err);
            // Fallback mock data
            const demoPredictions: Prediction[] = [
              {
                road_id: 1,
                road_name: "Model Town Link Road",
                monsoon_pattern: "MONSOON_DRIVEN",
                failure_probability: 0.78,
                predicted_failure_month: "October 2025",
                estimated_repair_cost_inr: 1600000,
                recommended_action: "Pre-budget ₹1,600,000 for emergency patch work before June monsoon onset. Schedule independent inspection in May.",
                confidence: "HIGH",
                basis: "78% of this road's failures occur Oct-Nov (post-monsoon). Pattern consistent across 3 years.",
              },
              {
                road_id: 2,
                road_name: "Ferozepur Road",
                monsoon_pattern: "MONSOON_SENSITIVE",
                failure_probability: 0.52,
                predicted_failure_month: "August-September 2025",
                estimated_repair_cost_inr: 6200000,
                recommended_action: "Pre-budget ₹6,200,000 for emergency overlay sealing before June monsoon. Schedule inspection in May.",
                confidence: "MEDIUM",
                basis: "52% of events cluster post-monsoon. Bitumen grade degradation correlation is medium.",
              },
              {
                road_id: 3,
                road_name: "Pakhowal Road",
                monsoon_pattern: "YEAR_ROUND",
                failure_probability: 0.25,
                predicted_failure_month: "No seasonal pattern detected",
                estimated_repair_cost_inr: 500000,
                recommended_action: "Pre-budget ₹500,000 for routine maintenance. No seasonal emergency pre-budgeting required.",
                confidence: "LOW",
                basis: "Failures distributed year-round.",
              },
            ];
            setPredictions(demoPredictions);
            setLoading(false);
          });
      });
  }, []);

  // Filter roads showing up on the calendar columns (prob > 0.5)
  const calendarRoads = predictions.filter(p => p.failure_probability > 0.5);
  const totalLakhs = predictions
    .filter(p => p.failure_probability > 0.5)
    .reduce((sum, p) => sum + p.estimated_repair_cost_inr, 0) / 100000;

  return (
    <div className="w-full flex flex-col gap-6 cursor-none select-none relative pb-12 overflow-y-auto">
      {/* Header Banner */}
      <div className="glass-strong rounded-3xl border border-white/10 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0 shadow-xl">
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-sans font-bold tracking-widest text-zinc-500 uppercase">
            Predictive Intelligence
          </span>
          <ShimmerText
            text={`MONSOON FAILURE PREDICTOR`}
            as="h1"
            className="text-xl font-bold tracking-wider uppercase"
          />
          <p className="text-xs text-zinc-500 font-sans tracking-wide">
            RoadLens predicts {calendarRoads.length} roads at high risk of failure before December 2025. Pre-budget estimate: ₹{totalLakhs.toFixed(2)} lakhs.
          </p>
        </div>
        <div className="flex items-center">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold font-sans tracking-wide bg-amber-500/10 text-amber-400 border border-amber-500/20 select-none animate-pulse-slow">
            <Activity size={12} /> Seasonal Forecast Active
          </span>
        </div>
      </div>

      {/* Calendar Columns Grid */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-zinc-400 uppercase font-sans tracking-wider px-2">
          <Calendar size={14} className="text-zinc-500" />
          <span>Post-Monsoon Risk Horizon Calendar (June - Dec 2025)</span>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-7 gap-4 min-h-[220px]">
          {MONTH_COLUMNS.map((month, colIdx) => {
            const roadsInMonth = calendarRoads.filter(p => getMonthColumn(p.predicted_failure_month) === month);

            return (
              <div 
                key={month} 
                className="glass rounded-2xl border border-white/5 p-4 flex flex-col gap-3 bg-white/2 select-none relative"
              >
                {/* Column Month Label */}
                <div className="text-center border-b border-white/5 pb-2">
                  <span className="text-xs font-bold text-zinc-300 font-sans uppercase tracking-wider block">
                    {month.split(" ")[0]}
                  </span>
                  <span className="text-[9px] text-zinc-500 font-semibold tracking-widest">2025</span>
                </div>

                {/* Cards Container */}
                <div className="flex flex-col gap-2.5 flex-1 overflow-y-auto max-h-56 pr-0.5">
                  {roadsInMonth.length > 0 ? (
                    roadsInMonth.map((p) => {
                      const isHighRisk = p.failure_probability > 0.7;
                      const cardColorClass = isHighRisk
                        ? "border-red-500/30 bg-red-500/5 hover:border-red-500/40 text-red-300"
                        : "border-amber-500/30 bg-amber-500/5 hover:border-amber-500/40 text-amber-300";
                      
                      return (
                        <motion.div
                          key={p.road_id}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ duration: 0.3 }}
                          className={`p-3 rounded-xl border flex flex-col gap-1.5 transition-all duration-200 select-none cursor-none ${cardColorClass}`}
                        >
                          <span className="text-[10px] font-bold uppercase tracking-wide truncate max-w-[120px] text-zinc-200">
                            {p.road_name}
                          </span>
                          <div className="flex items-center justify-between mt-1 text-[9px] font-sans font-bold">
                            <span className="opacity-70">Risk Index:</span>
                            <span>{Math.round(p.failure_probability * 100)}%</span>
                          </div>
                          <div className="flex items-center justify-between text-[9px] font-sans font-bold">
                            <span className="opacity-70">Pre-Budget:</span>
                            <span>₹{(p.estimated_repair_cost_inr / 100000).toFixed(1)}L</span>
                          </div>
                        </motion.div>
                      );
                    })
                  ) : (
                    <div className="flex-1 flex items-center justify-center text-[10px] text-zinc-600 italic text-center font-sans mt-8 select-none">
                      Stable conditions
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Pre-Budget Alert Table */}
      <div className="glass-strong rounded-3xl p-6 border border-white/10 shadow-lg flex flex-col gap-4 select-none shrink-0 mt-2">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest font-sans">
            Pre-Budget Capital Allocation Estimates
          </span>
          <span className="text-[10px] text-zinc-500 font-sans tracking-wide">
            Automated alerts summarizing emergency spends required to mitigate structural failures before the peak rain cycle.
          </span>
        </div>

        <div className="overflow-x-auto w-full">
          <table className="w-full text-left text-xs font-sans text-zinc-300">
            <thead>
              <tr className="border-b border-white/10 text-zinc-500 font-bold uppercase tracking-wider text-[9px]">
                <th className="pb-3 pl-2">Segment Description</th>
                <th className="pb-3">Failure Correlation</th>
                <th className="pb-3">Risk Probability</th>
                <th className="pb-3 text-right pr-2">Emergency Allocation</th>
              </tr>
            </thead>
            <tbody>
              {predictions.map((p, idx) => {
                const lakhs = p.estimated_repair_cost_inr / 100000;
                const isHigh = p.failure_probability > 0.5;

                return (
                  <tr key={p.road_id} className={`border-b border-white/5 hover:bg-white/2 transition-colors ${!isHigh ? "opacity-60" : ""}`}>
                    <td className="py-3.5 pl-2 flex flex-col gap-0.5">
                      <span className="font-bold text-zinc-200 uppercase">{p.road_name}</span>
                      <span className="text-[10px] text-zinc-500 lowercase max-w-sm truncate">{p.basis}</span>
                    </td>
                    <td className="py-3.5">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold font-sans tracking-wide uppercase ${
                        p.monsoon_pattern === "MONSOON_DRIVEN"
                          ? "bg-red-500/10 text-red-400"
                          : p.monsoon_pattern === "MONSOON_SENSITIVE"
                          ? "bg-amber-500/10 text-amber-400"
                          : "bg-zinc-500/10 text-zinc-400"
                      }`}>
                        {p.monsoon_pattern.replace("_", " ")}
                      </span>
                    </td>
                    <td className="py-3.5">
                      <span className={`font-bold font-sans ${isHigh ? "text-white" : "text-zinc-500"}`}>
                        {Math.round(p.failure_probability * 100)}%
                      </span>
                    </td>
                    <td className="py-3.5 text-right font-bold font-sans text-zinc-200 pr-2">
                      ₹{lakhs.toFixed(2)} Lakhs
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
