"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ClipboardList,
  ChevronRight,
  RefreshCw,
  PlusCircle,
  MapPin,
  Clock,
} from "lucide-react";
import { api } from "@/lib/api";
import { ShimmerText } from "@/components/ui/ShimmerText";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { toast } from "@/hooks/useToast";

interface MyComplaint {
  id: number;
  reference_number: string;
  raw_description: string;
  status: string;
  category?: string;
  severity?: string;
  road_name?: string;
  routed_to_name?: string;
  routed_to_department?: string;
  created_at?: string;
}

const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-zinc-500/10 text-zinc-300 border-zinc-500/20",
  ROUTED: "bg-blue-500/10 text-blue-300 border-blue-500/20",
  ACKNOWLEDGED: "bg-violet-500/10 text-violet-300 border-violet-500/20",
  IN_PROGRESS: "bg-amber-500/10 text-amber-300 border-amber-500/20",
  RESOLVED: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
  CLOSED: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
};

function formatStatus(status: string) {
  return status.replace(/_/g, " ");
}

function formatDate(iso?: string) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function MyComplaintsPage() {
  const [complaints, setComplaints] = useState<MyComplaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadComplaints = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const res = await api.get("/complaints/mine");
      setComplaints(res.data);
    } catch (err) {
      console.error("Failed to load my complaints", err);
      toast("Could not load your complaints. Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadComplaints();
    const interval = setInterval(() => loadComplaints(true), 30000);
    return () => clearInterval(interval);
  }, [loadComplaints]);

  return (
    <div className="w-full max-w-3xl mx-auto h-full flex flex-col gap-6 py-6 cursor-none select-none overflow-y-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <ShimmerText
            text="MY COMPLAINTS"
            as="h1"
            className="text-xl font-bold tracking-wider"
          />
          <span className="text-xs text-zinc-500 font-sans tracking-wide">
            All complaints you have filed, with live status updates.
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadComplaints(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2.5 glass rounded-2xl border border-white/10 text-xs font-sans font-semibold text-zinc-300 hover:text-white transition-colors cursor-none outline-none disabled:opacity-50"
            data-hover
          >
            <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
          <Link href="/dashboard/citizen/complaints">
            <MagneticButton className="flex items-center gap-2 py-2.5 px-4 text-xs font-semibold uppercase tracking-wider">
              <PlusCircle size={14} />
              New Complaint
            </MagneticButton>
          </Link>
        </div>
      </div>

      {/* Summary strip */}
      {!loading && complaints.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {["ROUTED", "IN_PROGRESS", "RESOLVED", "PENDING"].map((status) => {
            const count = complaints.filter((c) => c.status === status).length;
            return (
              <div
                key={status}
                className="glass rounded-2xl p-3 border border-white/5 flex flex-col gap-0.5"
              >
                <span className="text-[10px] font-sans font-bold tracking-wider text-zinc-500 uppercase">
                  {formatStatus(status)}
                </span>
                <span className="text-lg font-bold font-sans text-white">{count}</span>
              </div>
            );
          })}
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="flex flex-col gap-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 skeleton rounded-3xl" />
          ))}
        </div>
      ) : complaints.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-strong rounded-3xl p-10 border border-white/10 flex flex-col items-center text-center gap-4"
        >
          <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center text-zinc-500">
            <ClipboardList size={28} />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-white font-sans">
              No complaints filed yet
            </span>
            <span className="text-xs text-zinc-500 font-sans max-w-sm leading-relaxed">
              When you submit a complaint while logged in, it will appear here with
              tracking reference and status.
            </span>
          </div>
          <Link href="/dashboard/citizen/complaints">
            <MagneticButton>File Your First Complaint</MagneticButton>
          </Link>
        </motion.div>
      ) : (
        <AnimatePresence>
          <div className="flex flex-col gap-3">
            {complaints.map((complaint, idx) => (
              <motion.div
                key={complaint.reference_number}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Link
                  href={`/dashboard/citizen/track?ref=${encodeURIComponent(complaint.reference_number)}`}
                  className="block glass-strong rounded-3xl p-5 border border-white/10 hover:border-white/20 transition-all group"
                  data-hover
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 flex flex-col gap-2 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold font-sans tracking-widest text-white uppercase">
                          {complaint.reference_number}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold font-sans tracking-wider uppercase border ${
                            STATUS_STYLES[complaint.status] || STATUS_STYLES.PENDING
                          }`}
                        >
                          {formatStatus(complaint.status)}
                        </span>
                        {complaint.severity && (
                          <span className="text-[10px] font-sans text-zinc-500 uppercase tracking-wide">
                            {complaint.severity}
                          </span>
                        )}
                      </div>

                      <p className="text-sm text-zinc-300 font-sans leading-relaxed line-clamp-2">
                        {complaint.raw_description}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-sans text-zinc-500">
                        {complaint.road_name && (
                          <span className="flex items-center gap-1">
                            <MapPin size={11} />
                            {complaint.road_name}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Clock size={11} />
                          {formatDate(complaint.created_at)}
                        </span>
                      </div>

                      {(complaint.routed_to_name || complaint.routed_to_department) && (
                        <span className="text-[11px] font-sans text-zinc-400">
                          Routed to:{" "}
                          <span className="text-zinc-200 font-medium">
                            {complaint.routed_to_name || complaint.routed_to_department}
                          </span>
                        </span>
                      )}
                    </div>

                    <ChevronRight
                      size={18}
                      className="text-zinc-600 group-hover:text-white shrink-0 mt-1 transition-colors"
                    />
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </AnimatePresence>
      )}
    </div>
  );
}
