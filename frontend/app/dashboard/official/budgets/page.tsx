"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { DollarSign, ChevronDown, AlertTriangle, TrendingDown, ClipboardCheck } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "@/hooks/useToast";
import { formatINR } from "@/utils/format";
import { ShimmerText } from "@/components/ui/ShimmerText";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { TiltCard } from "@/components/ui/TiltCard";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

interface Road {
  id: number;
  name: string;
  region?: string;
}

interface BudgetCycle {
  id: number;
  fiscal_year: string;
  sanctioned_amount: number;
  spent_amount: number;
  audit_status: string; // "APPROVED" | "FLAGGED"
}

interface TransparencyReport {
  road_id: number;
  road_name: string;
  total_sanctioned: number;
  total_spent: number;
  efficiency_index: number;
  anomalies_flagged: boolean;
  red_flags_logged: string[];
  budget_cycles: BudgetCycle[];
}

export default function BudgetTransparencyPage() {
  const [roads, setRoads] = useState<Road[]>([]);
  const [selectedRoadId, setSelectedRoadId] = useState<number | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);

  // Reports details states
  const [report, setReport] = useState<TransparencyReport | null>(null);
  const [loading, setLoading] = useState(false);

  // RTI auto-draft modal states
  const [showRtiModal, setShowRtiModal] = useState(false);
  const [rtiLetter, setRtiLetter] = useState("");
  const [loadingRti, setLoadingRti] = useState(false);

  useEffect(() => {
    api
      .get("/roads")
      .then((res) => {
        setRoads(res.data);
        if (res.data.length > 0) {
          setSelectedRoadId(res.data[0].id);
        }
      })
      .catch((err) => {
        console.error("Failing to load road selectors for budgets", err);
        // Fallback road items
        setRoads([
          { id: 1, name: "Model Town Bypass Road", region: "Ludhiana" },
          { id: 2, name: "Sarabha Nagar Market Link", region: "Ludhiana" },
          { id: 3, name: "Pakhowal Road Segment-C", region: "Ludhiana" },
        ]);
        setSelectedRoadId(1);
      });
  }, []);

  useEffect(() => {
    if (selectedRoadId === null) return;
    setLoading(true);
    setReport(null);

    api
      .get(`/budgets/road/${selectedRoadId}/transparency`)
      .then((res) => {
        const data = res.data;
        const mappedReport: TransparencyReport = {
          road_id: data.road_id,
          road_name: data.road_name,
          total_sanctioned: data.total_sanctioned,
          total_spent: data.total_spent,
          efficiency_index: data.efficiency_index !== undefined ? data.efficiency_index : (data.efficiency_score !== undefined ? data.efficiency_score : 0),
          anomalies_flagged: data.anomalies_flagged !== undefined ? data.anomalies_flagged : (data.red_flags && data.red_flags.length > 0),
          red_flags_logged: data.red_flags_logged || data.red_flags || [],
          budget_cycles: (data.budget_cycles || []).map((cycle: any) => ({
            id: cycle.id,
            fiscal_year: cycle.fiscal_year || cycle.financial_year || "",
            sanctioned_amount: cycle.sanctioned_amount,
            spent_amount: cycle.spent_amount,
            audit_status: cycle.audit_status || (cycle.is_completed === false ? "FLAGGED" : "APPROVED"),
          })),
        };
        setReport(mappedReport);
      })
      .catch((err) => {
        console.error("Transparency query friction", err);
        // Simulated transparency report mock fallback
        const demoReport: TransparencyReport = {
          road_id: selectedRoadId,
          road_name: selectedRoadId === 1 ? "Model Town Bypass Road" : "Pakhowal Road Segment-C",
          total_sanctioned: selectedRoadId === 1 ? 65000000 : 38000000,
          total_spent: selectedRoadId === 1 ? 72000000 : 32000000,
          efficiency_index: selectedRoadId === 1 ? 24.5 : 84.0,
          anomalies_flagged: selectedRoadId === 1,
          red_flags_logged: selectedRoadId === 1
            ? [
                "PWD spend overrun logged (+₹70L deviation post initial relaying)",
                "Materials cost invoice inflation anomaly flagged post contractor audit",
                "Monsoon patch overlapping duplicate claims detected",
              ]
            : [],
          budget_cycles: selectedRoadId === 1
            ? [
                { id: 1, fiscal_year: "FY 2023-24", sanctioned_amount: 30000000, spent_amount: 32000000, audit_status: "APPROVED" },
                { id: 2, fiscal_year: "FY 2024-25", sanctioned_amount: 25000000, spent_amount: 28000000, audit_status: "FLAGGED" },
                { id: 3, fiscal_year: "FY 2025-26", sanctioned_amount: 10000000, spent_amount: 12000000, audit_status: "FLAGGED" },
              ]
            : [
                { id: 1, fiscal_year: "FY 2023-24", sanctioned_amount: 20000000, spent_amount: 18000000, audit_status: "APPROVED" },
                { id: 2, fiscal_year: "FY 2024-25", sanctioned_amount: 12000000, spent_amount: 10000000, audit_status: "APPROVED" },
                { id: 3, fiscal_year: "FY 2025-26", sanctioned_amount: 6000000, spent_amount: 4000000, audit_status: "APPROVED" },
              ],
        };
        setReport(demoReport);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [selectedRoadId]);

  const handleGenerateRti = () => {
    if (selectedRoadId === null) return;
    setLoadingRti(true);
    setRtiLetter("");
    setShowRtiModal(true);

    api
      .get(`/budgets/road/${selectedRoadId}/rti-draft`)
      .then((res) => {
        setRtiLetter(res.data.letter);
      })
      .catch((err) => {
        console.error("RTI Generation failed", err);
        toast({
          title: "Generation Failed",
          description: "Could not auto-draft the RTI letter.",
          variant: "destructive",
        });
        setRtiLetter(`To,\nPublic Information Officer...\n\nSubject: RTI regarding road project...`);
      })
      .finally(() => {
        setLoadingRti(false);
      });
  };

  const selectedRoad = roads.find((r) => r.id === selectedRoadId);

  // Stacked chart preparation
  const chartData = report?.budget_cycles.map((cycle) => ({
    name: cycle.fiscal_year,
    Sanctioned: cycle.sanctioned_amount,
    Spent: cycle.spent_amount,
  })) || [];

  return (
    <div className="w-full h-full flex flex-col gap-6 cursor-none select-none relative overflow-y-auto">
      {/* Selector dropdown header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white/5 p-4 rounded-3xl border border-white/5 select-none shrink-0">
        <div className="flex flex-col select-none">
          <ShimmerText
            text="PUBLIC BUDGET AUDITS & TRANSPARENCY"
            as="h1"
            className="text-lg font-bold tracking-wider"
          />
          <span className="text-xs text-zinc-500 font-sans tracking-wide">
            Select a public works road segment to evaluate fiscal expenditures and PWD spending overlaps.
          </span>
        </div>

        {/* Dropdown Selector & RTI Button */}
        <div className="flex flex-col sm:flex-row items-center gap-4 select-none shrink-0 w-full sm:w-auto">
          <div className="relative select-none shrink-0 w-full sm:w-64">
            <button
              onClick={() => setShowDropdown(!showDropdown)}
              className="bg-white/5 border border-white/10 rounded-2xl py-3 px-5 pr-10 text-xs font-semibold text-white outline-none flex items-center justify-between gap-4 cursor-none w-full select-none"
              data-hover
            >
              <span>{selectedRoad ? selectedRoad.name : "Select segment..."}</span>
              <ChevronDown size={14} className="text-zinc-500" />
            </button>
            {showDropdown && (
              <div className="absolute top-14 left-0 right-0 max-h-48 overflow-y-auto glass-strong border border-white/10 rounded-2xl shadow-2xl z-50 flex flex-col select-none">
                {roads.map((road) => (
                  <button
                    key={road.id}
                    onClick={() => {
                      setSelectedRoadId(road.id);
                      setShowDropdown(false);
                    }}
                    className="text-left py-3 px-5 text-xs text-zinc-300 hover:text-white hover:bg-white/5 border-b border-white/5 last:border-none cursor-none font-sans"
                  >
                    {road.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <MagneticButton
            onClick={handleGenerateRti}
            className="py-3 px-5 rounded-2xl text-xs font-semibold font-sans tracking-wide shrink-0 bg-white/10 border border-white/10 hover:bg-white/25 text-white transition-all w-full sm:w-auto"
          >
            Generate RTI Request
          </MagneticButton>
        </div>
      </div>

      {/* Reports output panel */}
      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div
            key="loading-budgets"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col gap-6"
          >
            <div className="h-24 skeleton rounded-3xl" />
            <div className="h-56 skeleton rounded-3xl" />
          </motion.div>
        ) : report ? (
          <motion.div
            key={selectedRoadId}
            initial={{ y: -16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ type: "spring", stiffness: 240, damping: 25 }}
            className="flex flex-col gap-6"
          >
            {/* Top Summaries Stat */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 select-none">
              <TiltCard className="p-5 flex flex-col gap-1 border border-white/5" intensity={6}>
                <span className="text-[10px] text-zinc-500 font-sans tracking-wide uppercase font-semibold">
                  Overall Budget Sanctioned
                </span>
                <span className="text-2xl font-bold font-sans tracking-tight text-white mt-1">
                  {formatINR(report.total_sanctioned)}
                </span>
              </TiltCard>

              <TiltCard className="p-5 flex flex-col gap-1 border border-white/5" intensity={6}>
                <span className="text-[10px] text-zinc-500 font-sans tracking-wide uppercase font-semibold">
                  Overall PWD Spending
                </span>
                <span className="text-2xl font-bold font-sans tracking-tight text-white mt-1">
                  {formatINR(report.total_spent)}
                </span>
              </TiltCard>

              <TiltCard
                className={`p-5 flex flex-col gap-1 border ${
                  report.efficiency_index < 40 ? "border-red-500/20 bg-red-500/5 border-trace-always" : "border-white/5"
                }`}
                intensity={6}
                alwaysTrace={report.efficiency_index < 40}
              >
                <span className="text-[10px] text-zinc-500 font-sans tracking-wide uppercase font-semibold">
                  Expenditure Efficiency Index
                </span>
                <span className="text-2xl font-bold font-sans tracking-tight text-white mt-1">
                  {report.efficiency_index}%
                </span>
              </TiltCard>
            </div>

            {/* Red anomalies banner list */}
            {report.anomalies_flagged && report.red_flags_logged.length > 0 && (
              <div className="w-full bg-red-500/[0.03] border border-red-500/20 rounded-3xl p-6 flex flex-col gap-4 font-sans select-none">
                <span className="text-xs font-bold text-red-400 uppercase tracking-wide flex items-center gap-1.5 select-none">
                  <AlertTriangle size={14} /> PWD Fiscal Anomalies Flagged
                </span>
                <div className="flex flex-col gap-2.5">
                  {report.red_flags_logged.map((flag, idx) => (
                    <motion.div
                      key={flag}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      className="flex items-start gap-2.5 text-xs text-red-300 font-medium"
                    >
                      <TrendingDown size={14} className="shrink-0 mt-0.5" />
                      <span>{flag}</span>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {/* Charts & Budget cycles list */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 select-none">
              {/* Stacked Recharts Bar Chart */}
              <div className="glass p-6 rounded-3xl flex flex-col gap-4 border border-white/5">
                <span className="text-xs font-semibold tracking-wider font-sans uppercase text-zinc-500">
                  Fiscal Allocations Comparison
                </span>
                <div className="h-64 w-full mt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                      <XAxis dataKey="name" stroke="rgba(255,255,255,0.4)" fontSize={10} />
                      <YAxis stroke="rgba(255,255,255,0.4)" fontSize={10} />
                      <Tooltip
                        contentStyle={{
                          background: "rgba(10, 10, 10, 0.85)",
                          backdropFilter: "blur(12px)",
                          border: "1px solid rgba(255, 255, 255, 0.1)",
                          borderRadius: "12px",
                          fontSize: "11px",
                          color: "#fff",
                        }}
                      />
                      <Legend verticalAlign="top" height={36} iconType="circle" />
                      <Bar dataKey="Sanctioned" fill="rgba(255, 255, 255, 0.45)" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Spent" fill="rgba(255, 255, 255, 0.9)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Budget Cycles table list */}
              <div className="glass-strong p-6 rounded-3xl border border-white/10 flex flex-col gap-4">
                <span className="text-xs font-semibold tracking-wider font-sans uppercase text-zinc-500">
                  Budget Cycle Invoices Log
                </span>

                <div className="flex flex-col gap-3 flex-1 overflow-y-auto pr-1">
                  {report.budget_cycles.map((cycle, idx) => (
                    <motion.div
                      key={cycle.id}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.08 }}
                      className="p-3 glass hover:bg-white/5 rounded-2xl flex items-center justify-between border border-white/5 group transition-colors select-none"
                    >
                      <div className="flex flex-col gap-1 select-none">
                        <span className="text-xs font-bold text-zinc-200 tracking-wide font-sans">
                          {cycle.fiscal_year}
                        </span>
                        <span className="text-[10px] text-zinc-500 font-sans tracking-wide">
                          Sanctioned: {formatINR(cycle.sanctioned_amount)} · Spent: {formatINR(cycle.spent_amount)}
                        </span>
                      </div>

                      {/* Audit status tags */}
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-bold tracking-wider font-sans uppercase border shrink-0 ${
                        cycle.audit_status === "APPROVED"
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                          : "bg-red-500/10 text-red-400 border-red-500/20 animate-pulse-slow"
                      }`}>
                        {cycle.audit_status}
                      </span>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <div className="h-full flex items-center justify-center text-sm text-zinc-500 font-sans italic">
            Select a public works road segment to compile transparency indices.
          </div>
        )}
      </AnimatePresence>

      {/* RTI Modal */}
      <AnimatePresence>
        {showRtiModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm select-text">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-3xl bg-zinc-900/90 border border-white/10 rounded-3xl p-6 shadow-2xl flex flex-col gap-4 max-h-[85vh] overflow-hidden"
            >
              <div className="flex justify-between items-center select-none border-b border-white/5 pb-3">
                <span className="text-sm font-bold tracking-wider font-sans text-zinc-200">
                  AUTO-DRAFTED RTI REQUEST LETTER
                </span>
                <button
                  onClick={() => setShowRtiModal(false)}
                  className="text-zinc-500 hover:text-white text-xs font-semibold cursor-none"
                  data-hover
                >
                  Close
                </button>
              </div>

              <div className="flex-1 overflow-y-auto bg-black/30 border border-white/5 rounded-2xl p-4 font-mono text-[11px] leading-relaxed whitespace-pre-wrap text-zinc-300 select-text selection:bg-white/20">
                {loadingRti ? (
                  <div className="h-full flex items-center justify-center select-none">
                    <span className="animate-pulse text-zinc-500">Auto-drafting legal f-string template...</span>
                  </div>
                ) : (
                  rtiLetter
                )}
              </div>

              {!loadingRti && rtiLetter && (
                <div className="flex justify-between items-center select-none border-t border-white/5 pt-3">
                  <span className="text-[10px] text-zinc-500 font-sans">
                    You can literally copy this text, fill in your details, and submit to the PIO.
                  </span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(rtiLetter);
                      toast({
                        title: "Copied!",
                        description: "RTI letter copied to clipboard.",
                      });
                    }}
                    className="bg-white text-black hover:bg-zinc-200 py-2.5 px-4 rounded-xl text-xs font-bold font-sans flex items-center gap-1.5 cursor-none"
                    data-hover
                  >
                    <ClipboardCheck size={14} /> Copy to Clipboard
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
