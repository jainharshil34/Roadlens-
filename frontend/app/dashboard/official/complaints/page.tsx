"use client";

import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Clipboard,
  Check,
  ChevronDown,
  Info,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "@/hooks/useToast";
import { ShimmerText } from "@/components/ui/ShimmerText";
import { TiltCard } from "@/components/ui/TiltCard";

const STATUS_OPTIONS = [
  "PENDING",
  "ROUTED",
  "ACKNOWLEDGED",
  "IN_PROGRESS",
  "RESOLVED",
  "CLOSED",
] as const;

const FILTER_OPTIONS = ["ALL", ...STATUS_OPTIONS] as const;

interface Complaint {
  reference_number: string;
  raw_description: string;
  status: string;
  routed_to_name?: string;
  routed_to_department?: string;
  routed_to_email?: string;
  created_at: string;
  road_id?: number;
  road_name?: string;
  latitude?: number;
  longitude?: number;
  category?: string;
  severity?: string;
}

function mapComplaint(c: Record<string, unknown>): Complaint {
  return {
    reference_number: String(c.reference_number),
    raw_description: String(c.raw_description || ""),
    status: String(c.status || "PENDING"),
    routed_to_name: c.routed_to_name ? String(c.routed_to_name) : undefined,
    routed_to_department: c.routed_to_department
      ? String(c.routed_to_department)
      : undefined,
    routed_to_email: c.routed_to_email ? String(c.routed_to_email) : undefined,
    created_at: String(c.created_at || new Date().toISOString()),
    road_id: c.road_id != null ? Number(c.road_id) : undefined,
    road_name: c.road_name ? String(c.road_name) : undefined,
    latitude: c.latitude != null ? Number(c.latitude) : undefined,
    longitude: c.longitude != null ? Number(c.longitude) : undefined,
    category: c.category ? String(c.category) : undefined,
    severity: c.severity ? String(c.severity) : undefined,
  };
}

function routedLabel(c: Complaint) {
  return c.routed_to_name || c.routed_to_department || "Not assigned";
}

export default function OfficialComplaintsQueuePage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [copied, setCopied] = useState(false);
  const [flashRowRef, setFlashRowRef] = useState<string | null>(null);

  const loadComplaints = useCallback(async (showSkeleton = false) => {
    if (showSkeleton) setLoading(true);

    try {
      const res = await api.get("/complaints");
      setComplaints(res.data.map((c: Record<string, unknown>) => mapComplaint(c)));
    } catch (err: unknown) {
      console.error("Failed to load complaints queue", err);
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 403) {
        toast("Access denied. Log in as an engineer or admin.");
      } else if (status === 401) {
        toast("Session expired. Please log in again.");
      } else {
        toast("Could not load complaints queue.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadComplaints(true);
    const interval = setInterval(() => loadComplaints(false), 15000);
    return () => clearInterval(interval);
  }, [loadComplaints]);

  const handleStatusPatch = async (refNum: string, newStatus: string) => {
    try {
      await api.patch(`/complaints/${refNum}/status`, { status: newStatus });

      setFlashRowRef(refNum);
      toast(`Status updated to ${newStatus.replace(/_/g, " ")}.`);

      setComplaints((prev) =>
        prev.map((c) =>
          c.reference_number === refNum ? { ...c, status: newStatus } : c
        )
      );
      setSelectedComplaint((prev) =>
        prev?.reference_number === refNum ? { ...prev, status: newStatus } : prev
      );

      setTimeout(() => setFlashRowRef(null), 400);
    } catch (err: unknown) {
      console.error("Status update failed", err);
      const detail = (err as { response?: { data?: { detail?: string } } })
        ?.response?.data?.detail;
      toast(typeof detail === "string" ? detail : "Failed to update status.");
    }
  };

  const handleCopyClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast("Copied routing email.");
    setTimeout(() => setCopied(false), 2000);
  };

  const filteredComplaints = complaints.filter(
    (c) => filterStatus === "ALL" || c.status === filterStatus
  );

  return (
    <div className="w-full h-full flex flex-col gap-6 cursor-none select-none relative overflow-hidden">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white/5 p-4 rounded-3xl border border-white/5 select-none shrink-0">
        <div className="flex flex-col select-none">
          <ShimmerText
            text="CIVIC COMPLAINTS QUEUE"
            as="h1"
            className="text-lg font-bold tracking-wider"
          />
          <span className="text-xs text-zinc-500 font-sans tracking-wide">
            Review all citizen complaints and update their status as work progresses.
          </span>
        </div>

        <div className="flex items-center gap-1.5 p-1 glass rounded-full overflow-x-auto select-none max-w-full">
          {FILTER_OPTIONS.map((status) => {
            const isActive = filterStatus === status;
            return (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={`relative px-4 py-2 text-[10px] font-sans font-bold tracking-wide uppercase outline-none select-none transition-all duration-300 rounded-full cursor-none shrink-0 ${
                  isActive ? "text-white" : "text-zinc-500 hover:text-zinc-300"
                }`}
                data-hover
              >
                {isActive && (
                  <motion.div
                    layoutId="filter-bg"
                    className="absolute inset-0 bg-white/10 rounded-full -z-10"
                    transition={{ type: "spring", stiffness: 350, damping: 28 }}
                  />
                )}
                {status.replace(/_/g, " ")}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-4">
        {loading ? (
          <>
            <div className="h-24 skeleton rounded-2xl" />
            <div className="h-24 skeleton rounded-2xl" />
          </>
        ) : filteredComplaints.length > 0 ? (
          filteredComplaints.map((c) => {
            const isFlashing = c.reference_number === flashRowRef;
            return (
              <motion.div
                key={c.reference_number}
                layout
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full relative"
              >
                <TiltCard
                  className={`p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border border-white/5 select-none transition-all ${
                    isFlashing ? "bg-white/10" : ""
                  }`}
                  intensity={4}
                >
                  <div className="flex-1 flex flex-col gap-1.5 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="text-xs font-bold font-mono tracking-widest text-zinc-100 uppercase">
                        {c.reference_number}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wider font-sans border uppercase ${
                          c.status === "PENDING"
                            ? "bg-red-500/10 text-red-400 border-red-500/20"
                            : c.status === "ROUTED"
                            ? "bg-blue-500/10 text-blue-400 border-blue-500/20"
                            : c.status === "IN_PROGRESS"
                            ? "bg-yellow-500/10 text-yellow-400 border-yellow-500/20"
                            : c.status === "RESOLVED"
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                            : "bg-zinc-500/10 text-zinc-300 border-zinc-500/20"
                        }`}
                      >
                        {c.status.replace(/_/g, " ")}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 font-sans leading-normal line-clamp-2">
                      {c.raw_description}
                    </p>
                    <span className="text-[10px] text-zinc-500 font-sans tracking-wide">
                      {c.road_name ? `Road: ${c.road_name} · ` : ""}
                      Routed to: {routedLabel(c)}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                    <button
                      onClick={() => setSelectedComplaint(c)}
                      className="p-2 glass text-xs text-zinc-400 hover:text-white rounded-xl transition-all cursor-none outline-none select-none"
                      data-hover
                    >
                      <Info size={14} />
                    </button>

                    <div className="relative shrink-0 select-none">
                      <select
                        value={c.status}
                        onChange={(e) =>
                          handleStatusPatch(c.reference_number, e.target.value)
                        }
                        className="bg-white/5 border border-white/10 rounded-xl py-2 px-3 pr-8 text-xs text-white outline-none font-sans cursor-none select-none appearance-none"
                        data-hover
                      >
                        {STATUS_OPTIONS.map((status) => (
                          <option
                            key={status}
                            value={status}
                            className="bg-[#0a0a0a] text-white"
                          >
                            {status.replace(/_/g, " ")}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        size={12}
                        className="absolute right-3 top-3 text-zinc-400 pointer-events-none"
                      />
                    </div>
                  </div>
                </TiltCard>
              </motion.div>
            );
          })
        ) : (
          <span className="text-xs text-zinc-500 italic mt-6 text-center">
            No complaints matching this filter.
          </span>
        )}
      </div>

      <AnimatePresence>
        {selectedComplaint && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedComplaint(null)}
              className="fixed inset-0 bg-black z-[100] cursor-none select-none"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed top-0 right-0 w-96 h-full glass-strong border-l border-white/10 z-[101] p-6 overflow-y-auto flex flex-col gap-6 shadow-2xl cursor-none"
            >
              <div className="flex justify-between items-center border-b border-white/5 pb-4 select-none shrink-0">
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-bold font-mono tracking-widest text-zinc-500 uppercase">
                    Complaint Details
                  </span>
                  <ShimmerText
                    text={selectedComplaint.reference_number}
                    as="h2"
                    className="text-lg font-bold tracking-widest"
                  />
                </div>
                <button
                  onClick={() => setSelectedComplaint(null)}
                  className="text-zinc-500 hover:text-white p-1 rounded-full hover:bg-white/5 cursor-none outline-none shrink-0"
                  data-hover
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex flex-col gap-5 flex-1">
                <div className="glass p-4 rounded-2xl flex flex-col gap-3 font-sans text-xs">
                  <span className="text-zinc-500 uppercase font-semibold">Description</span>
                  <p className="text-zinc-200 font-medium leading-relaxed">
                    {selectedComplaint.raw_description}
                  </p>
                </div>

                <div className="glass p-4 rounded-2xl flex flex-col gap-3 font-sans text-xs select-none">
                  <div className="flex justify-between border-b border-white/5 pb-2">
                    <span className="text-zinc-500 font-medium">Status</span>
                    <select
                      value={selectedComplaint.status}
                      onChange={(e) =>
                        handleStatusPatch(
                          selectedComplaint.reference_number,
                          e.target.value
                        )
                      }
                      className="bg-white/5 border border-white/10 rounded-lg py-1 px-2 text-xs text-white outline-none font-sans"
                    >
                      {STATUS_OPTIONS.map((status) => (
                        <option key={status} value={status} className="bg-[#0a0a0a]">
                          {status.replace(/_/g, " ")}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex justify-between border-b border-white/5 pb-2">
                    <span className="text-zinc-500 font-medium">Road</span>
                    <span className="text-white font-semibold text-right">
                      {selectedComplaint.road_name || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-white/5 pb-2">
                    <span className="text-zinc-500 font-medium">Filed</span>
                    <span className="text-zinc-400 font-semibold">
                      {new Date(selectedComplaint.created_at).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                  </div>
                  {selectedComplaint.latitude != null && (
                    <div className="flex justify-between">
                      <span className="text-zinc-500 font-medium">GPS</span>
                      <span className="text-white font-mono font-semibold">
                        [{selectedComplaint.latitude.toFixed(4)},{" "}
                        {selectedComplaint.longitude?.toFixed(4)}]
                      </span>
                    </div>
                  )}
                </div>

                <div className="glass-strong border border-white/10 p-5 rounded-2xl flex flex-col gap-3 font-sans select-none">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold text-zinc-500 uppercase">
                      Routed Authority
                    </span>
                    {selectedComplaint.routed_to_email && (
                      <button
                        onClick={() =>
                          handleCopyClipboard(selectedComplaint.routed_to_email!)
                        }
                        className="text-zinc-500 hover:text-white flex items-center gap-1 cursor-none outline-none shrink-0"
                        data-hover
                      >
                        {copied ? (
                          <Check size={14} className="text-emerald-400" />
                        ) : (
                          <Clipboard size={14} />
                        )}
                      </button>
                    )}
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-sm font-bold text-white tracking-wide">
                      {routedLabel(selectedComplaint)}
                    </span>
                    {selectedComplaint.routed_to_email && (
                      <span className="text-[10px] text-zinc-500 font-mono">
                        {selectedComplaint.routed_to_email}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
