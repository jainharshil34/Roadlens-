"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ArrowRight, AlertTriangle, CloudRain, ShieldAlert, TrendingDown } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "@/hooks/useToast";
import { useTypewriter } from "@/hooks/useTypewriter";
import { useCountUp } from "@/hooks/useCountUp";
import { ShimmerText } from "../ui/ShimmerText";
import { RiskBadge } from "../ui/RiskBadge";
import { MagneticButton } from "../ui/MagneticButton";
import { RadialProgress } from "../ui/RadialProgress";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
import { EASE_OUT } from "@/lib/animations";

interface Road {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  failure_risk_score: number;
  contractor_name?: string;
  region?: string;
}

interface TimelineItem {
  id: number;
  event_date: string;
  event_type: string;
  description: string;
  cost: number;
}

interface RoadInsight {
  failure_risk: string;
  failure_risk_score: number;
  recurring_failure: boolean;
  repair_count_18m: number;
  ai_insight: string;
  ai_recommendation: string;
  monsoon_risk_index?: number;
  collusion_risk_index?: number;
  budget_efficiency_index?: number;
  timeline?: TimelineItem[];
}

interface RoadDetailPanelProps {
  road: Road | null;
  onClose: () => void;
}

export function RoadDetailPanel({ road, onClose }: RoadDetailPanelProps) {
  const [insight, setInsight] = useState<RoadInsight | null>(null);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!road) return;

    setLoading(true);
    setInsight(null);
    setExpanded(false);

    api
      .get(`/intelligence/roads/${road.id}/insight`)
      .then((res) => {
        setInsight(res.data);
      })
      .catch((err) => {
        console.error("Failed to load road failure analysis", err);
        toast("Unable to retrieve AI intelligence insights for this segment.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [road]);

  const typewriterText = useTypewriter(insight?.ai_insight || "", 15);

  if (!road) return null;

  // Stagger variants
  const listContainerVariants = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, x: -20, filter: "blur(2px)" },
    visible: {
      opacity: 1,
      x: 0,
      filter: "blur(0px)",
      transition: { duration: 0.4, ease: EASE_OUT },
    },
  };

  // Recharts score breakdown data dummy/computed representation
  const chartData = [
    { name: "Monsoon", value: insight?.monsoon_risk_index || 40 },
    { name: "Traffic", value: 65 },
    { name: "Age Limit", value: 80 },
    { name: "Contractor", value: insight?.collusion_risk_index ? 90 : 25 },
    { name: "Materials", value: 55 },
  ];

  return (
    <motion.div
      initial={{ x: "100%", opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: "100%", opacity: 0 }}
      transition={{ type: "spring", stiffness: 280, damping: 28 }}
      className="fixed top-0 right-0 w-96 h-full glass-strong border-l border-white/10 z-[1000] overflow-y-auto p-6 flex flex-col gap-6 cursor-none select-none"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/5 pb-4 shrink-0">
        <div className="flex flex-col gap-1">
          <ShimmerText
            text={road.name}
            as="h2"
            className="text-xl tracking-tight leading-tight uppercase font-bold"
          />
          <span className="text-xs text-zinc-500 font-sans tracking-wide">
            {road.region || "Ludhiana Division"} · Contractor: {road.contractor_name || "N/A"}
          </span>
        </div>
        <button
          onClick={onClose}
          className="text-zinc-500 hover:text-white p-1.5 hover:bg-white/5 rounded-full transition-colors cursor-none outline-none shrink-0"
          data-hover
        >
          <X size={20} />
        </button>
      </div>

      {loading ? (
        <div className="flex-1 flex flex-col gap-6">
          <div className="h-28 skeleton rounded-3xl" />
          <div className="h-40 skeleton rounded-3xl" />
          <div className="h-20 skeleton rounded-3xl" />
        </div>
      ) : insight ? (
        <div className="flex-1 flex flex-col gap-6">
          {/* Radial score circle and stats */}
          <div className="flex items-center gap-6 glass p-4 rounded-3xl">
            <RadialProgress score={insight.failure_risk_score} size={100} strokeWidth={6} />
            <div className="flex flex-col gap-1.5 flex-1">
              <RiskBadge label={insight.failure_risk as any} />
              <span className="text-xs text-zinc-400 font-medium">
                {insight.recurring_failure
                  ? `🚨 Recurring Failure: ${insight.repair_count_18m} repairs in 18 months`
                  : "No recurring failures flagged yet."}
              </span>
            </div>
          </div>

          {/* AI Insight Box */}
          <div className="glass p-5 rounded-3xl flex flex-col gap-2 relative overflow-hidden">
            <div className="absolute top-3 right-3 text-white/10 shrink-0">
              <AlertTriangle size={32} />
            </div>
            <span className="text-xs font-sans tracking-wider uppercase font-semibold text-zinc-500">
              AI Failure Diagnosis
            </span>
            <p className="text-base font-serif italic text-zinc-200 leading-relaxed font-medium">
              {typewriterText || "Analyzing database logs..."}
            </p>
          </div>

          {/* Red Flag pills */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-sans tracking-wider uppercase font-semibold text-zinc-500">
              Anomalies Flagged
            </span>
            <motion.div
              variants={listContainerVariants}
              initial="hidden"
              animate="visible"
              className="flex flex-wrap gap-2"
            >
              {insight.recurring_failure && (
                <motion.span
                  variants={itemVariants}
                  className="px-3 py-1.5 rounded-full text-xs font-sans font-medium glass border border-red-500/20 text-red-400 cursor-none flex items-center gap-1.5 hover:scale-105 transition-transform"
                  data-hover
                >
                  <AlertTriangle size={12} /> High Frequency Repairs
                </motion.span>
              )}
              {insight.monsoon_risk_index && insight.monsoon_risk_index > 60 && (
                <motion.span
                  variants={itemVariants}
                  className="px-3 py-1.5 rounded-full text-xs font-sans font-medium glass border border-blue-500/20 text-blue-400 cursor-none flex items-center gap-1.5 hover:scale-105 transition-transform"
                  data-hover
                >
                  <CloudRain size={12} /> Monsoon Degradation
                </motion.span>
              )}
              {insight.collusion_risk_index && insight.collusion_risk_index > 50 && (
                <motion.span
                  variants={itemVariants}
                  className="px-3 py-1.5 rounded-full text-xs font-sans font-medium glass border border-orange-500/20 text-orange-400 cursor-none flex items-center gap-1.5 hover:scale-105 transition-transform"
                  data-hover
                >
                  <ShieldAlert size={12} /> Contractor Collusion Risk
                </motion.span>
              )}
              {insight.budget_efficiency_index && insight.budget_efficiency_index < 40 && (
                <motion.span
                  variants={itemVariants}
                  className="px-3 py-1.5 rounded-full text-xs font-sans font-medium glass border border-yellow-500/20 text-yellow-400 cursor-none flex items-center gap-1.5 hover:scale-105 transition-transform"
                  data-hover
                >
                  <TrendingDown size={12} /> Low Budget Efficiency
                </motion.span>
              )}
            </motion.div>
          </div>

          {/* View Full Intelligence Button */}
          {!expanded && (
            <MagneticButton
              onClick={() => setExpanded(true)}
              className="w-full mt-2 group"
            >
              View Full Intelligence <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </MagneticButton>
          )}

          {/* Expanded sections */}
          <AnimatePresence>
            {expanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ type: "spring", stiffness: 220, damping: 25 }}
                className="flex flex-col gap-6 overflow-hidden mt-2"
              >
                {/* Score Breakdown Chart */}
                <div className="glass p-5 rounded-3xl flex flex-col gap-3">
                  <span className="text-xs font-sans tracking-wider uppercase font-semibold text-zinc-500">
                    Risk Vector Breakdown
                  </span>
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={chartData}
                        layout="vertical"
                        margin={{ top: 0, right: 10, left: -25, bottom: 0 }}
                      >
                        <XAxis type="number" hide />
                        <YAxis
                          dataKey="name"
                          type="category"
                          stroke="rgba(255, 255, 255, 0.4)"
                          fontSize={11}
                        />
                        <Tooltip
                          cursor={{ fill: "rgba(255, 255, 255, 0.02)" }}
                          contentStyle={{
                            background: "rgba(10, 10, 10, 0.85)",
                            backdropFilter: "blur(12px)",
                            border: "1px solid rgba(255, 255, 255, 0.1)",
                            borderRadius: "12px",
                            fontSize: "11px",
                            color: "#fff",
                          }}
                        />
                        <Bar
                          dataKey="value"
                          fill="rgba(255, 255, 255, 0.8)"
                          radius={[0, 4, 4, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Failure Timeline Stepper */}
                {insight.timeline && insight.timeline.length > 0 && (
                  <div className="glass p-5 rounded-3xl flex flex-col gap-4">
                    <span className="text-xs font-sans tracking-wider uppercase font-semibold text-zinc-500">
                      Infrastructure Lifespan Stepper
                    </span>
                    <div className="relative pl-6 flex flex-col gap-5">
                      {/* Vertical connector line */}
                      <motion.div
                        initial={{ scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={{ duration: 1.2, ease: "easeOut" }}
                        className="absolute left-2.5 top-2 bottom-2 w-[1px] bg-white/20 origin-top"
                      />
                      {insight.timeline.map((step, idx) => (
                        <motion.div
                          key={step.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.1 }}
                          className="relative flex flex-col gap-1"
                        >
                          {/* Pulsing Timeline Node */}
                          <div className="absolute -left-[20px] top-1.5 w-2 h-2 rounded-full bg-white border border-black z-10 shrink-0" />
                          <span className="text-xs font-bold text-zinc-200">
                            {new Date(step.event_date).toLocaleDateString("en-US", {
                              year: "numeric",
                              month: "short",
                            })}{" "}
                            · {step.event_type}
                          </span>
                          <span className="text-xs text-zinc-500 leading-normal">
                            {step.description} · Cost: ₹{step.cost.toLocaleString()}
                          </span>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-sm text-zinc-500">
          No failure diagnostics computed for this segment.
        </div>
      )}
    </motion.div>
  );
}
export default RoadDetailPanel;
