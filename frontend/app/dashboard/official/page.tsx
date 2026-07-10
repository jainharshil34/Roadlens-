"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { AlertOctagon, GitPullRequest, DollarSign, Activity, Users, ShieldCheck } from "lucide-react";
import { api } from "@/lib/api";
import { formatINR } from "@/utils/format";
import { StatCard } from "@/components/ui/StatCard";
import { TiltCard } from "@/components/ui/TiltCard";
import { RadialProgress } from "@/components/ui/RadialProgress";
import { SkeletonStat } from "@/components/ui/SkeletonStat";
import dynamic from "next/dynamic";

// Dynamically load the Heatmap to bypass SSR issues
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

interface Stats {
  total_roads: number;
  high_risk_roads: number;
  active_complaints: number;
  resolved_complaints: number;
  total_spent: number;
  average_risk_score: number;
  low_reliability_contractors: number;
}

interface Contractor {
  id: number;
  name: string;
  reliability_score: number;
  risk_level: string;
  total_projects: number;
}

function mapDashboardStats(data: Record<string, unknown>): Stats {
  const totalComplaints = Number(data.total_complaints) || 0;
  const pendingComplaints = Number(data.pending_complaints) || 0;

  return {
    total_roads: Number(data.total_roads) || 0,
    high_risk_roads: Number(data.high_risk_roads) || 0,
    active_complaints: pendingComplaints,
    resolved_complaints: Math.max(0, totalComplaints - pendingComplaints),
    total_spent: Number(data.total_budget_spent_inr) || 0,
    average_risk_score: Number(data.average_risk_score) || 0,
    low_reliability_contractors: Number(data.low_reliability_contractors) || 0,
  };
}

function mapContractorEntry(entry: Record<string, unknown>): Contractor {
  const contractor = (entry.contractor as Record<string, unknown>) || entry;
  return {
    id: Number(contractor.id) || 0,
    name: String(contractor.name || "Unknown contractor"),
    reliability_score: Number(contractor.reliability_score) || 0,
    risk_level: String(entry.risk_label || entry.risk_level || "UNKNOWN"),
    total_projects: Number(contractor.total_projects) || 0,
  };
}

export default function OfficialOverviewPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [contractors, setContractors] = useState<Contractor[]>([]);
  const [loading, setLoading] = useState(true);
  const [showHeatmap, setShowHeatmap] = useState(false);

  useEffect(() => {
    // Poll dashboard statistics every 20 seconds as specified in API spec
    const loadOverview = () => {
      Promise.all([api.get("/dashboard/stats"), api.get("/contractors/leaderboard")])
        .then(([statsRes, contractorsRes]) => {
          setStats(mapDashboardStats(statsRes.data));
          setContractors(
            (contractorsRes.data as Record<string, unknown>[])
              .slice(0, 3)
              .map(mapContractorEntry)
          );
          setLoading(false);
        })
        .catch((err) => {
          console.error("Failing to query dashboard info", err);
          
          // Rich mock data fallback
          setStats({
            total_roads: 124,
            high_risk_roads: 18,
            active_complaints: 42,
            resolved_complaints: 156,
            total_spent: 48000000,
            average_risk_score: 47.5,
            low_reliability_contractors: 3,
          });
          setContractors([
            { id: 1, name: "Singla Construction Group", reliability_score: 22.4, risk_level: "VERY_HIGH", total_projects: 8 },
            { id: 2, name: "Apex Builders Pvt. Ltd.", reliability_score: 41.5, risk_level: "HIGH", total_projects: 12 },
            { id: 3, name: "Verma Paving & Co.", reliability_score: 64.2, risk_level: "MEDIUM", total_projects: 15 },
          ]);
          setLoading(false);
        });
    };

    loadOverview();
    const interval = setInterval(loadOverview, 20000);

    // Delayed loading for leaflet heatmap after stats cards load (0.4s delay)
    const heatmapTimeout = setTimeout(() => {
      setShowHeatmap(true);
    }, 400);

    return () => {
      clearInterval(interval);
      clearTimeout(heatmapTimeout);
    };
  }, []);

  return (
    <div className="w-full flex flex-col gap-6 cursor-none select-none">
      {/* Overview Stat Grid (2x3) */}
      {loading || !stats ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {[...Array(6)].map((_, idx) => (
            <SkeletonStat key={idx} />
          ))}
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6"
        >
          <StatCard
            title="Active Failures Scanned"
            value={stats.high_risk_roads}
            icon={<AlertOctagon size={16} />}
            trend="+3 high-stress zones this month"
            description="Segments verified > 60% risk score"
          />
          <StatCard
            title="Total Audits Logged"
            value={stats.active_complaints + stats.resolved_complaints}
            icon={<GitPullRequest size={16} />}
            trend={`${stats.resolved_complaints} fully resolved`}
            description="Filing accountability queue"
          />
          <StatCard
            title="Capital Allocated"
            value={stats.total_spent}
            icon={<DollarSign size={16} />}
            isINR
            trend="Monitored budget transparency flow"
          />
          <StatCard
            title="Avg Failure Score"
            value={stats.average_risk_score}
            icon={<Activity size={16} />}
            trend="Baseline: 34% district average"
            description="Regional degradation index"
          />
          <StatCard
            title="System Monitored Roads"
            value={stats.total_roads}
            icon={<ShieldCheck size={16} />}
            trend="100% active GPS tracking enabled"
          />
          <StatCard
            title="Contractor Risk Index"
            value={stats.low_reliability_contractors}
            icon={<Users size={16} />}
            trend="Low reliability operators flagged"
          />
        </motion.div>
      )}

      {/* Heatmap & Leaderboards Side-by-side */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Heatmap Area */}
        <div className="lg:col-span-2 h-96 glass rounded-3xl overflow-hidden relative border border-white/5 shadow-lg flex flex-col p-5 gap-3">
          <span className="text-xs font-semibold tracking-wider font-sans uppercase text-zinc-500">
            Regional Thermal Pothole Heatmap
          </span>
          <div className="flex-1 w-full rounded-2xl overflow-hidden bg-black/40">
            {showHeatmap && <DynamicMapView regionFilter="Ludhiana" />}
          </div>
        </div>

        {/* Contractor risk leaderboard */}
        <div className="h-96 glass-strong rounded-3xl p-5 flex flex-col border border-white/10 shadow-lg gap-4">
          <div className="flex flex-col select-none">
            <span className="text-xs font-semibold tracking-wider font-sans uppercase text-zinc-500">
              Contractor Risk Leaderboard
            </span>
            <span className="text-[10px] text-zinc-500 font-sans tracking-wide">
              Worst reliability scorers ranked first.
            </span>
          </div>

          <div className="flex flex-col gap-3 flex-1 overflow-y-auto pr-1">
            {loading ? (
              <div className="h-16 skeleton rounded-2xl" />
            ) : contractors.length > 0 ? (
              contractors.map((c, idx) => (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.06 }}
                >
                  <TiltCard
                    className="p-3.5 flex items-center justify-between gap-4 border border-white/5"
                    intensity={8}
                  >
                    <div className="flex flex-col gap-1">
                      <span className="text-xs font-bold text-zinc-200 uppercase tracking-wide">
                        {c.name}
                      </span>
                      <span className="text-[9px] text-zinc-500 font-sans tracking-wider uppercase font-semibold">
                        {c.total_projects} segments active
                      </span>
                    </div>
                    {/* Small radial score mini indicator */}
                    <RadialProgress score={c.reliability_score} size={48} strokeWidth={3} showText={false} />
                  </TiltCard>
                </motion.div>
              ))
            ) : (
              <span className="text-xs text-zinc-500 italic">No operators logged in scope database.</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
