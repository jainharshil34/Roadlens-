"use client";

import React, { useState, useEffect } from "react";
import { MapContainer, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { RoadMarker } from "./RoadMarker";
import { RoadDetailPanel } from "./RoadDetailPanel";
import { api } from "@/lib/api";
import { AnimatePresence } from "framer-motion";

interface RoadApi {
  id: number;
  name: string;
  latitude?: number;
  longitude?: number;
  latitude_start?: number;
  longitude_start?: number;
  failure_risk_score: number;
  contractor_name?: string;
  contractor?: { name?: string };
  region?: string;
}

interface Road {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  failure_risk_score: number;
  contractor_name?: string;
  region?: string;
}

function normalizeRoad(r: RoadApi): Road | null {
  const latitude = r.latitude ?? r.latitude_start;
  const longitude = r.longitude ?? r.longitude_start;
  if (latitude == null || longitude == null) return null;
  return {
    id: r.id,
    name: r.name,
    latitude,
    longitude,
    failure_risk_score: r.failure_risk_score ?? 0,
    contractor_name: r.contractor_name ?? r.contractor?.name,
    region: r.region,
  };
}

interface MapViewProps {
  regionFilter?: string;
  riskFilter?: string;
  searchTerm?: string;
}

export function MapView({ regionFilter = "", riskFilter = "", searchTerm = "" }: MapViewProps) {
  const [roads, setRoads] = useState<Road[]>([]);
  const [selectedRoad, setSelectedRoad] = useState<Road | null>(null);
  const [mapContainerKey, setMapContainerKey] = useState(0);

  useEffect(() => {
    // Force a fresh mount on the client to clean up any hot-reloaded stale leaflet maps
    setMapContainerKey((prev) => prev + 1);
  }, []);

  const fetchRoads = () => {
    let url = "/roads";
    const params = new URLSearchParams();
    if (regionFilter) params.append("region", regionFilter);
    if (riskFilter) params.append("risk", riskFilter);
    
    api
      .get(url, { params })
      .then((res) => {
        const mapped = (res.data as RoadApi[])
          .map(normalizeRoad)
          .filter((r): r is Road => r !== null);
        setRoads(mapped);
      })
      .catch((err) => {
        console.error("Failed to fetch road markers", err);
      });
  };

  useEffect(() => {
    fetchRoads();

    // Poll road markers every 30 seconds as specified in API integration spec
    const interval = setInterval(fetchRoads, 30000);
    return () => clearInterval(interval);
  }, [regionFilter, riskFilter]);

  // Filter based on client-side search terms
  const filteredRoads = roads.filter((road) => {
    if (!searchTerm) return true;
    return road.name.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const handleMarkerClick = (roadId: number) => {
    const road = roads.find((r) => r.id === roadId);
    if (road) {
      setSelectedRoad(road);
    }
  };

  return (
    <div className="relative w-full h-full select-none cursor-none overflow-hidden rounded-3xl border border-white/5 shadow-inner">
      {mapContainerKey > 0 && (
        <MapContainer
          key={mapContainerKey}
          center={[30.901, 75.857]} // Ludhiana, Punjab center coords
          zoom={13}
          style={{ width: "100%", height: "100%" }}
          className="z-0"
          zoomControl={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          />
          {filteredRoads.map((road) => (
            <RoadMarker
              key={road.id}
              road={road}
              onClick={handleMarkerClick}
            />
          ))}
        </MapContainer>
      )}

      {/* Slide-in Detail Panel */}
      <AnimatePresence>
        {selectedRoad && (
          <RoadDetailPanel
            road={selectedRoad}
            onClose={() => setSelectedRoad(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export default MapView;
