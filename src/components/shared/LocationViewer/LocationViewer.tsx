"use client";

import React, { useMemo } from "react";
import { GoogleMap, useJsApiLoader, MarkerF } from "@react-google-maps/api";
import { Loader2, AlertCircle, ExternalLink } from "lucide-react";
import {
  darkMapStyles,
  GOOGLE_MAP_LIBRARIES,
  DEFAULT_CENTER,
} from "@/constants/mapStyles";

export interface LocationViewerProps {
  latitude?: number | string | null;
  longitude?: number | string | null;
  heightClassName?: string;
  zoom?: number;
  showBadge?: boolean;
  showExternalLink?: boolean;
  className?: string;
}

export default function LocationViewer({
  latitude,
  longitude,
  heightClassName = "h-56 sm:h-64",
  zoom = 14,
  showBadge = true,
  showExternalLink = true,
  className = "",
}: LocationViewerProps) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAP_API_KEY || "";

  const { isLoaded, loadError } = useJsApiLoader({
    id: "google-map-script",
    googleMapsApiKey: apiKey,
    libraries: GOOGLE_MAP_LIBRARIES,
  });

  const numLat = latitude !== undefined && latitude !== null ? Number(latitude) : NaN;
  const numLng = longitude !== undefined && longitude !== null ? Number(longitude) : NaN;

  const hasValidCoords =
    !isNaN(numLat) && !isNaN(numLng) && numLat !== 0 && numLng !== 0;

  const currentCoords = useMemo(() => {
    if (hasValidCoords) {
      return { lat: numLat, lng: numLng };
    }
    return DEFAULT_CENTER;
  }, [hasValidCoords, numLat, numLng]);

  const formatCoordBadge = (lat: number, lng: number) => {
    const latDir = lat >= 0 ? "N" : "S";
    const lngDir = lng >= 0 ? "E" : "W";
    return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
  };

  return (
    <div className={`space-y-3 w-full ${className}`}>
      <div
        className={`relative w-full ${heightClassName} rounded-xl border border-border-secondary overflow-hidden bg-surface-main shadow-inner`}
      >
        {loadError ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center">
            <AlertCircle className="w-5 h-5 text-status-warning mb-1" />
            <p className="text-xs text-text-muted">
              Failed to load Google Maps. Please check your API key in .env.
            </p>
          </div>
        ) : !isLoaded ? (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-surface-main">
            <Loader2 className="w-6 h-6 text-text-accent animate-spin" />
            <span className="text-[11px] text-text-muted">Loading map...</span>
          </div>
        ) : (
          <GoogleMap
            mapContainerStyle={{ width: "100%", height: "100%", minHeight: "200px" }}
            center={currentCoords}
            zoom={hasValidCoords ? zoom : 11}
            options={{
              styles: darkMapStyles,
              disableDefaultUI: true,
              zoomControl: true,
              gestureHandling: "greedy",
              scrollwheel: true,
            }}
          >
            {hasValidCoords && <MarkerF position={currentCoords} />}
          </GoogleMap>
        )}

        {/* Coordinate badge overlay */}
        {showBadge && (
          <div className="absolute bottom-3 left-3 pointer-events-none bg-surface-main/90 border border-border-secondary backdrop-blur-sm px-2.5 py-1 rounded-md text-[10px] font-mono text-text-secondary shadow-sm">
            {hasValidCoords
              ? formatCoordBadge(currentCoords.lat, currentCoords.lng)
              : "Coordinates not set"}
          </div>
        )}
      </div>

      {/* External Google Maps Link */}
      {showExternalLink && hasValidCoords && (
        <div>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${numLat},${numLng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-border-secondary bg-surface-main hover:bg-surface-hover text-text-secondary hover:text-text-primary text-xs font-medium transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open in Google Maps</span>
          </a>
        </div>
      )}
    </div>
  );
}
