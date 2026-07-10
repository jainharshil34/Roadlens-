"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Search, MapPin, UploadCloud, X, CheckCircle } from "lucide-react";
import { api } from "@/lib/api";
import { useTypewriter } from "@/hooks/useTypewriter";
import { useParticleBurst } from "@/hooks/useParticleBurst";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { ShimmerText } from "@/components/ui/ShimmerText";
import { toast } from "@/hooks/useToast";
import { saveComplaint, flushPending } from "@/lib/offlineQueue";

interface Road {
  id: number;
  name: string;
  region?: string;
}

export default function FileComplaintPage() {
  const { burst } = useParticleBurst();

  // Road AutoComplete states
  const [allRoads, setAllRoads] = useState<Road[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRoad, setSelectedRoad] = useState<Road | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);

  // Form inputs
  const [description, setDescription] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [locationCoords, setLocationCoords] = useState<{ lat: number; lng: number } | null>(null);

  // Loading & success flags
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successData, setSuccessData] = useState<{ reference: string; authority: string } | null>(null);
  const [isOfflineSuccess, setIsOfflineSuccess] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      flushPending(api.post);
    };
    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("online", handleOnline);
    };
  }, []);

  // Geolocation trigger
  const handleGeolocation = () => {
    if (!navigator.geolocation) {
      toast("Geolocation is not supported by your browser.");
      return;
    }
    setLoadingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocationCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setLoadingLocation(false);
        toast("Coordinates locked in.");
      },
      (error) => {
        console.error("Geolocation failed:", error);
        setLoadingLocation(false);
        toast("Unable to retrieve GPS coordinates. Defaulting to regional center.");
      }
    );
  };

  // Image Drag zone trigger
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const file = files[0];
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Fetch roads for Autocomplete
  useEffect(() => {
    api
      .get("/roads")
      .then((res) => {
        setAllRoads(res.data);
      })
      .catch((err) => {
        console.error("Failed to load road listings", err);
      });
  }, []);

  const autocompleteRoads = allRoads.filter((r) =>
    r.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoad || !description) {
      toast("Please select a road segment and enter a description.");
      return;
    }

    setSubmitting(true);

    const offlinePayload = {
      description,
      roadId: selectedRoad.id,
      lat: locationCoords?.lat || 30.901,
      lng: locationCoords?.lng || 75.857,
      imageBase64: imagePreview,
      savedAt: Date.now(),
    };

    if (navigator.onLine === false) {
      try {
        const tempRef = await saveComplaint(offlinePayload);
        setSuccessData({
          reference: tempRef,
          authority: "Queued for Auto-Sync",
        });
        setIsOfflineSuccess(true);
        toast("Saved offline — will auto-submit when you reconnect");
      } catch (err) {
        console.error("IndexedDB write failed:", err);
        toast("Failed to store complaint offline.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    try {
      let res;
      if (imageFile) {
        const formData = new FormData();
        formData.append("raw_description", description);
        formData.append("road_id", String(selectedRoad.id));
        formData.append("latitude", String(locationCoords?.lat || 30.901));
        formData.append("longitude", String(locationCoords?.lng || 75.857));
        formData.append("image", imageFile);

        res = await api.post("/complaints/with-image", formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });
      } else {
        res = await api.post("/complaints", {
          raw_description: description,
          road_id: selectedRoad.id,
          latitude: locationCoords?.lat || 30.901,
          longitude: locationCoords?.lng || 75.857,
        });
      }

      setSuccessData({
        reference: res.data.reference_number,
        authority:
          res.data.routed_to_name ||
          res.data.routed_to_department ||
          "Ludhiana Municipal Corporation",
      });
      setIsOfflineSuccess(false);
    } catch (err: any) {
      console.error("Complaint filing failed, saving offline:", err);
      try {
        const tempRef = await saveComplaint(offlinePayload);
        setSuccessData({
          reference: tempRef,
          authority: "Queued for Auto-Sync",
        });
        setIsOfflineSuccess(true);
        toast("Saved offline — will auto-submit when you reconnect");
      } catch (dbErr) {
        console.error("IndexedDB backup write failed:", dbErr);
        toast("Failed to save complaint offline.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Typewriter for success ref code
  const successTypewriter = useTypewriter(successData?.reference || "", 40);

  return (
    <div className="w-full max-w-2xl mx-auto h-full flex flex-col justify-center py-6 cursor-none select-none relative overflow-y-auto">
      <AnimatePresence mode="wait">
        {!successData ? (
          <motion.div
            key="complaint-form"
            initial={{ y: "100%", opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "-100%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 280, damping: 28 }}
            className="glass-strong rounded-3xl p-8 border border-white/10 shadow-2xl flex flex-col gap-6"
          >
            {/* Header */}
            <div className="flex flex-col gap-1">
              <ShimmerText
                text="FILE AN INFRASTRUCTURE AUDIT"
                as="h1"
                className="text-xl font-bold tracking-wider"
              />
              <span className="text-xs text-zinc-500 font-sans tracking-wide">
                File a civil complaint. AI will automatically evaluate details and route them to competent departments.
              </span>
            </div>

            <form onSubmit={handleFormSubmit} className="flex flex-col gap-5">
              {/* Autocomplete selector */}
              <div className="flex flex-col gap-1.5 relative">
                <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
                  Select Road Segment
                </span>
                {selectedRoad ? (
                  <div className="flex items-center justify-between p-3.5 glass rounded-2xl border border-white/10">
                    <span className="text-sm font-sans font-medium text-white">
                      {selectedRoad.name} ({selectedRoad.region || "Ludhiana Division"})
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedRoad(null)}
                      className="text-zinc-500 hover:text-white cursor-none outline-none"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <div className="relative">
                    <Search size={16} className="absolute left-4 top-3.5 text-zinc-500" />
                    <input
                      type="text"
                      placeholder="Type road name (e.g. Model Town)..."
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setShowDropdown(true);
                      }}
                      onFocus={() => setShowDropdown(true)}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-12 pr-4 text-sm text-white outline-none focus:border-white/30 font-sans"
                      data-hover
                    />
                    {showDropdown && searchQuery && (
                      <div className="absolute top-12 left-0 right-0 max-h-40 overflow-y-auto glass-strong border border-white/10 rounded-2xl shadow-xl z-50 flex flex-col">
                        {autocompleteRoads.length > 0 ? (
                          autocompleteRoads.map((road) => (
                            <button
                              key={road.id}
                              type="button"
                              onClick={() => {
                                setSelectedRoad(road);
                                setSearchQuery("");
                                setShowDropdown(false);
                              }}
                              className="text-left py-2.5 px-4 text-xs hover:bg-white/5 text-zinc-300 hover:text-white cursor-none font-sans"
                            >
                              {road.name}
                            </button>
                          ))
                        ) : (
                          <span className="py-2.5 px-4 text-xs text-zinc-500 italic font-sans">
                            No roads match query.
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Textarea description */}
              <div className="flex flex-col gap-1.5 relative">
                <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
                  Pothole / Damage Description
                </span>
                <div className="relative">
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Provide description. Describe depth, segment reference point, hazard level..."
                    className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm text-white outline-none focus:border-white/30 font-sans resize-none"
                    required
                    data-hover
                  />
                  {/* Character Counter */}
                  <span
                    className={`absolute bottom-3 right-4 text-[10px] font-sans font-bold tracking-wider ${
                      description.length > 0 ? "text-white" : "text-zinc-500"
                    }`}
                  >
                    {description.length} CHARS
                  </span>
                </div>
              </div>

              {/* Geolocation Lock button */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
                  Geospatial Coordinates Lock
                </span>
                <button
                  type="button"
                  onClick={handleGeolocation}
                  className={`w-full flex items-center justify-center gap-2 p-3.5 glass border border-white/10 rounded-2xl transition-all duration-300 cursor-none outline-none ${
                    loadingLocation ? "opacity-50 animate-pulse-slow" : "hover:border-white/20 active:scale-95"
                  }`}
                  data-hover
                >
                  <MapPin size={16} className={locationCoords ? "text-emerald-400 scale-125" : "text-zinc-400"} />
                  <span className="text-xs font-semibold tracking-wide font-sans text-zinc-200 uppercase">
                    {loadingLocation
                      ? "Locking satellites..."
                      : locationCoords
                      ? `Locked Coords: [ ${locationCoords.lat.toFixed(4)}, ${locationCoords.lng.toFixed(4)} ]`
                      : "Trigger Satellite Geolocation Lock"}
                  </span>
                </button>
              </div>

              {/* Image upload drop zone */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
                  Evidence Upload Zone
                </span>
                <div
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  className="w-full h-40 border-2 border-dashed border-white/10 hover:border-white/30 rounded-2xl flex flex-col items-center justify-center relative overflow-hidden group select-none transition-colors"
                >
                  {imagePreview ? (
                    <div className="absolute inset-0 w-full h-full flex items-center justify-center">
                      <img
                        src={imagePreview}
                        alt="pothole evidence"
                        className="w-full h-full object-cover scale-95 rounded-2xl transition-transform"
                      />
                      {/* Sweep scan line overlay */}
                      <div className="absolute inset-x-0 h-0.5 bg-white/70 shadow-lg animate-scan-sweep" />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setImageFile(null);
                          setImagePreview(null);
                        }}
                        className="absolute top-2 right-2 bg-black/60 p-1.5 rounded-full hover:bg-black/90 cursor-none outline-none"
                      >
                        <X size={14} className="text-white" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center gap-2 cursor-none select-none w-full h-full">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileSelect}
                        className="hidden"
                      />
                      <UploadCloud size={28} className="text-zinc-500 group-hover:text-zinc-300 transition-colors" />
                      <span className="text-xs font-sans text-zinc-400 group-hover:text-zinc-200 transition-colors select-none font-medium">
                        Drag & Drop or click to upload pothole photo
                      </span>
                    </label>
                  )}
                </div>
              </div>

              {/* Submit CTA with particle click trigger */}
              <div className="mt-4">
                <MagneticButton
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 border-white/20 hover:border-white/40 font-semibold uppercase tracking-wider text-sm font-sans"
                  onClick={(e) => burst(e.clientX, e.clientY)}
                >
                  {submitting ? (
                    <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    "SUBMIT CIVIC COMPLAINT"
                  )}
                </MagneticButton>
              </div>
            </form>
          </motion.div>
        ) : (
          <motion.div
            key="success-card"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 400, damping: 20 }}
            className="glass-strong rounded-3xl p-8 border border-white/10 shadow-2xl flex flex-col items-center text-center gap-6"
          >
            {/* SVG Checkmark draw */}
            <div className="w-20 h-20 rounded-full flex items-center justify-center bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <CheckCircle size={44} />
            </div>

            <div className="flex flex-col gap-1.5">
              <ShimmerText
                text={isOfflineSuccess ? "OFFLINE FILING REGISTERED" : "COMPLAINT SUCCESSFULLY SUBMITTED"}
                as="h1"
                className="text-xl font-bold tracking-wider"
              />
              <p className="text-xs text-zinc-500 font-sans leading-normal max-w-sm">
                {isOfflineSuccess
                  ? "Saved offline — will auto-submit when you reconnect"
                  : "Your filing was processed by the **RoadLens AI failure classifier** and auto-routed to the correct authority scope."}
              </p>
            </div>

            {/* Routed details and reference */}
            <div className="w-full bg-white/5 border border-white/5 rounded-2xl p-4 flex flex-col gap-3 font-sans">
              <div className="flex justify-between items-center text-xs">
                <span className="text-zinc-500 font-medium">Tracking Ref:</span>
                <span className="font-bold text-white tracking-widest uppercase">
                  {successTypewriter || "Routing..."}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs border-t border-white/5 pt-3">
                <span className="text-zinc-500 font-medium">Auto-Routed To:</span>
                <span className="font-bold text-zinc-300">
                  {successData.authority}
                </span>
              </div>
            </div>

            {/* Go Back CTAs */}
            <div className="flex flex-col gap-2 w-full mt-2">
              <MagneticButton
                onClick={() => setSuccessData(null)}
                className="w-full"
              >
                FILE ANOTHER COMPLAINT
              </MagneticButton>
              <Link
                href="/dashboard/citizen/my-complaints"
                className="w-full text-center text-xs font-sans text-zinc-400 hover:text-white transition-colors py-2"
              >
                View in My Complaints →
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
