"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GoogleMap, useJsApiLoader, MarkerF } from "@react-google-maps/api";
import { Loader2, AlertCircle, Search, X, MapPin, LocateFixed } from "lucide-react";
import { toast } from "sonner";
import { darkMapStyles, libraries, DEFAULT_CENTER } from "@/constants/mapStyles";

export interface LocationCoordinates {
  lat: number;
  lng: number;
}

export interface LocationPickerProps {
  label?: React.ReactNode;
  latitude?: number | string | null;
  longitude?: number | string | null;
  onChange: (coords: LocationCoordinates) => void;
  cityName?: string;
  countryName?: string;
  countryCode?: string;
  cityCoords?: LocationCoordinates | null;
  countryCoords?: LocationCoordinates | null;
  heightClassName?: string;
  showBadge?: boolean;
  showTip?: boolean;
  tipText?: string;
  zoom?: number;
  showSearch?: boolean;
  searchPlaceholder?: string;
  showMyLocation?: boolean;
}

interface PlaceSuggestion {
  placeId: string;
  primaryText: string;
  secondaryText: string;
  fullText: string;
}

const generateSessionToken = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return (
    "session-" +
    Math.random().toString(36).substring(2, 15) +
    Date.now().toString(36)
  );
};

export default function LocationPicker({
  label,
  latitude,
  longitude,
  onChange,
  cityCoords,
  countryCoords,
  countryCode = "om",
  heightClassName = "h-72 sm:h-96",
  showBadge = true,
  showTip = true,
  tipText = "Click on map or drag the pin to set exact coordinates.",
  zoom = 14,
  showSearch = true,
  searchPlaceholder = "Search location, area or landmark...",
  showMyLocation = true,
}: LocationPickerProps) {
  const mapRef = useRef<google.maps.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const sessionTokenRef = useRef<string>(generateSessionToken());
  const abortControllerRef = useRef<AbortController | null>(null);
  const cacheRef = useRef<Map<string, PlaceSuggestion[]>>(new Map());

  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [isLocating, setIsLocating] = useState(false);

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAP_API_KEY || "";
  const { isLoaded, loadError } = useJsApiLoader({
    id: "google-map-script",
    googleMapsApiKey: apiKey,
    libraries,
  });

  const numLat = Number(latitude);
  const numLng = Number(longitude);

  const hasValidCoords =
    !isNaN(numLat) && !isNaN(numLng) && numLat !== 0 && numLng !== 0;

  const isDefaultOmanCenter = useMemo(() => {
    return (
      Math.abs(numLat - DEFAULT_CENTER.lat) < 0.001 &&
      Math.abs(numLng - DEFAULT_CENTER.lng) < 0.001
    );
  }, [numLat, numLng]);

  const currentCoords = useMemo<LocationCoordinates>(() => {
    if (hasValidCoords) {
      return { lat: numLat, lng: numLng };
    }
    return DEFAULT_CENTER;
  }, [hasValidCoords, numLat, numLng]);

  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });

  // Pan to city or country coordinates when they change (used in branch creation)
  useEffect(() => {
    if (!mapRef.current) return;

    if (cityCoords && !isNaN(cityCoords.lat) && !isNaN(cityCoords.lng)) {
      mapRef.current.panTo(cityCoords);
      mapRef.current.setZoom(13);
      onChangeRef.current(cityCoords);
    } else if (
      countryCoords &&
      !isNaN(countryCoords.lat) &&
      !isNaN(countryCoords.lng)
    ) {
      mapRef.current.panTo(countryCoords);
      mapRef.current.setZoom(7);
      onChangeRef.current(countryCoords);
    }
  }, [cityCoords, countryCoords]);

  // Pan to current coordinates when lat/lng are updated from outside
  useEffect(() => {
    if (mapRef.current && hasValidCoords) {
      mapRef.current.panTo({ lat: numLat, lng: numLng });
    }
  }, [hasValidCoords, numLat, numLng]);

  // Handle container resize & keep-alive visibility transitions
  useEffect(() => {
    if (!mapContainerRef.current || typeof ResizeObserver === "undefined") {
      return;
    }

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0 && entry.contentRect.height > 0) {
          if (mapRef.current && window.google?.maps?.event) {
            window.google.maps.event.trigger(mapRef.current, "resize");
            mapRef.current.panTo(currentCoords);
          }
        }
      }
    });

    observer.observe(mapContainerRef.current);

    return () => {
      observer.disconnect();
    };
  }, [currentCoords]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Places API (New) debounced autocomplete fetch with SessionToken, Cache & AbortController
  useEffect(() => {
    const timer = setTimeout(async () => {
      const query = searchQuery.trim();
      if (!query || query.length < 3 || !showSearch || !apiKey) {
        setSuggestions([]);
        setShowDropdown(false);
        return;
      }

      // 1. Check in-memory cache first (0 network calls on repeat queries)
      const cacheKey = `${query.toLowerCase()}_${countryCode || ""}`;
      if (cacheRef.current.has(cacheKey)) {
        const cached = cacheRef.current.get(cacheKey) || [];
        setSuggestions(cached);
        setShowDropdown(cached.length > 0);
        setSelectedIndex(-1);
        return;
      }

      // 2. Abort any previous pending request before starting a new one
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        setIsSearching(true);
        const res = await fetch(
          "https://places.googleapis.com/v1/places:autocomplete",
          {
            method: "POST",
            signal: controller.signal,
            headers: {
              "Content-Type": "application/json",
              "X-Goog-Api-Key": apiKey,
            },
            body: JSON.stringify({
              input: query,
              sessionToken: sessionTokenRef.current,
              includedRegionCodes: countryCode ? [countryCode] : undefined,
            }),
          }
        );

        if (!res.ok) {
          setSuggestions([]);
          return;
        }

        const data = await res.json();
        const items: PlaceSuggestion[] = (data.suggestions || [])
          .filter(
            (s: { placePrediction?: unknown }) => Boolean(s.placePrediction)
          )
          .map(
            (s: {
              placePrediction: {
                placeId: string;
                text?: { text?: string };
                structuredFormat?: {
                  mainText?: { text?: string };
                  secondaryText?: { text?: string };
                };
              };
            }) => {
              const p = s.placePrediction;
              return {
                placeId: p.placeId,
                primaryText:
                  p.structuredFormat?.mainText?.text ||
                  p.text?.text ||
                  "Unknown location",
                secondaryText: p.structuredFormat?.secondaryText?.text || "",
                fullText: p.text?.text || "",
              };
            }
          );

        // Store up to 50 cached queries
        if (cacheRef.current.size > 50) {
          const oldestKey = cacheRef.current.keys().next().value;
          if (oldestKey) cacheRef.current.delete(oldestKey);
        }
        cacheRef.current.set(cacheKey, items);

        setSuggestions(items);
        setShowDropdown(items.length > 0);
        setSelectedIndex(-1);
      } catch (err: unknown) {
        if ((err as Error)?.name !== "AbortError") {
          console.error("Autocomplete search error:", err);
        }
      } finally {
        setIsSearching(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [searchQuery, apiKey, countryCode, showSearch]);

  const handleSelectPlace = async (suggestion: PlaceSuggestion) => {
    setShowDropdown(false);
    setSearchQuery(suggestion.primaryText);
    if (inputRef.current) {
      inputRef.current.value = suggestion.primaryText;
    }

    const currentToken = sessionTokenRef.current;
    // Rotate session token immediately for the next search session
    sessionTokenRef.current = generateSessionToken();

    try {
      const res = await fetch(
        `https://places.googleapis.com/v1/places/${suggestion.placeId}?fields=location,displayName&sessionToken=${currentToken}&key=${apiKey}`
      );
      if (!res.ok) return;

      const data = await res.json();
      if (data.location?.latitude && data.location?.longitude) {
        const lat = Number(data.location.latitude.toFixed(6));
        const lng = Number(data.location.longitude.toFixed(6));

        if (mapRef.current) {
          mapRef.current.panTo({ lat, lng });
          mapRef.current.setZoom(16);
        }

        onChangeRef.current({ lat, lng });
      }
    } catch (err) {
      console.error("Place details error:", err);
    }
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setSuggestions([]);
    setShowDropdown(false);
    sessionTokenRef.current = generateSessionToken();
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    if (inputRef.current) {
      inputRef.current.value = "";
      inputRef.current.focus();
    }
  };

  const handleGetMyLocation = () => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false);
        const lat = Number(position.coords.latitude.toFixed(6));
        const lng = Number(position.coords.longitude.toFixed(6));

        if (mapRef.current) {
          mapRef.current.panTo({ lat, lng });
          mapRef.current.setZoom(16);
        }

        onChangeRef.current({ lat, lng });
        toast.success("Location set to your current position");
      },
      (error) => {
        setIsLocating(false);
        let msg = "Could not get your location";
        if (error.code === error.PERMISSION_DENIED) {
          msg = "Location permission denied. Please allow location access in your browser.";
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          msg = "Current location information is unavailable.";
        } else if (error.code === error.TIMEOUT) {
          msg = "Location request timed out. Please try again.";
        }
        toast.error(msg);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (selectedIndex >= 0 && selectedIndex < suggestions.length) {
        handleSelectPlace(suggestions[selectedIndex]);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!showDropdown && suggestions.length > 0) {
        setShowDropdown(true);
      }
      setSelectedIndex((prev) =>
        prev < suggestions.length - 1 ? prev + 1 : prev
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === "Escape") {
      setShowDropdown(false);
    }
  };

  const onMapLoad = useCallback(
    (map: google.maps.Map) => {
      mapRef.current = map;
      map.panTo(currentCoords);
    },
    [currentCoords],
  );

  const onMapUnmount = useCallback(() => {
    mapRef.current = null;
  }, []);

  const handleMapClick = useCallback(
    (e: google.maps.MapMouseEvent) => {
      if (e.latLng) {
        const lat = Number(e.latLng.lat().toFixed(6));
        const lng = Number(e.latLng.lng().toFixed(6));
        onChangeRef.current({ lat, lng });
      }
    },
    [],
  );

  const handleMarkerDragEnd = useCallback(
    (e: google.maps.MapMouseEvent) => {
      if (e.latLng) {
        const lat = Number(e.latLng.lat().toFixed(6));
        const lng = Number(e.latLng.lng().toFixed(6));
        onChangeRef.current({ lat, lng });
      }
    },
    [],
  );

  const formatCoordBadge = (lat: number, lng: number) => {
    const latDir = lat >= 0 ? "N" : "S";
    const lngDir = lng >= 0 ? "E" : "W";
    return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
  };

  if (loadError) {
    return (
      <div className="w-full h-44 rounded-xl border border-border-secondary bg-surface-main/60 flex flex-col items-center justify-center p-4 text-center">
        <AlertCircle className="w-5 h-5 text-status-warning mb-1" />
        <p className="text-xs text-text-muted">
          Failed to load Google Maps. Please check your API key in .env.
        </p>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div
        className={`w-full ${heightClassName} rounded-xl border border-border-secondary bg-surface-main/60 flex flex-col items-center justify-center p-4`}
      >
        <Loader2 className="w-5 h-5 animate-spin text-text-accent mb-1" />
        <p className="text-xs text-text-muted">Loading map...</p>
      </div>
    );
  }

  return (
    <div className="space-y-2 w-full">
      {/* Label and Tip Row */}
      {label && (
        <div className="flex items-center justify-between">
          {typeof label === "string" ? (
            <label className="block text-[11px] font-bold tracking-wider text-text-accent uppercase">
              {label}
            </label>
          ) : (
            label
          )}
          {showTip && (
            <span className="text-[11px] text-text-muted hidden sm:inline">
              ({tipText})
            </span>
          )}
        </div>
      )}

      {/* Control row: Left = Wide Search box, Right = My Location button */}
      <div className="flex items-center gap-2.5 w-full">
        {showSearch && (
          <div ref={searchContainerRef} className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              placeholder={searchPlaceholder}
              defaultValue=""
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => {
                if (suggestions.length > 0) setShowDropdown(true);
              }}
              onKeyDown={handleKeyDown}
              className="w-full rounded-xl border border-border-secondary bg-surface-input/60 pl-8.5 pr-8 py-2 text-xs text-text-primary placeholder:text-text-muted/60 focus:border-border-accent/80 focus:outline-none transition-colors shadow-xs"
            />
            {isSearching ? (
              <Loader2 className="w-3.5 h-3.5 text-text-accent animate-spin absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            ) : searchQuery ? (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary p-0.5 rounded-md transition-colors"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : null}

            {/* Places API (New) Dropdown */}
            {showDropdown && suggestions.length > 0 && (
              <div className="absolute top-full right-0 left-0 mt-1.5 z-50 rounded-xl border border-border-secondary bg-surface-card/95 backdrop-blur-md shadow-2xl overflow-hidden max-h-60 overflow-y-auto animate-in fade-in zoom-in-95 duration-100">
                {suggestions.map((item, idx) => (
                  <button
                    key={item.placeId + idx}
                    type="button"
                    onClick={() => handleSelectPlace(item)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`w-full text-left px-3.5 py-2.5 flex items-start gap-2.5 transition-colors border-b border-border-secondary/40 last:border-b-0 cursor-pointer ${
                      selectedIndex === idx
                        ? "bg-surface-hover"
                        : "hover:bg-surface-hover/80"
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5 text-text-accent shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-text-primary truncate">
                        {item.primaryText}
                      </p>
                      {item.secondaryText && (
                        <p className="text-[11px] text-text-muted truncate">
                          {item.secondaryText}
                        </p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Right side: My Location Button */}
        {showMyLocation && (
          <button
            type="button"
            onClick={handleGetMyLocation}
            disabled={isLocating}
            title="Use current GPS location"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border-secondary bg-surface-card hover:bg-surface-hover hover:border-border-accent/60 text-text-secondary hover:text-text-primary text-xs font-medium transition-all shadow-xs shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLocating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-text-accent" />
            ) : (
              <LocateFixed className="w-3.5 h-3.5 text-text-accent" />
            )}
            <span className="hidden sm:inline">
              {isLocating ? "Locating..." : "My Location"}
            </span>
          </button>
        )}
      </div>

      <div
        ref={mapContainerRef}
        className={`relative w-full ${heightClassName} rounded-xl border border-border-secondary/80 overflow-hidden bg-surface-main/60 shadow-inner`}
      >
        <GoogleMap
          mapContainerStyle={{ width: "100%", height: "100%" }}
          center={currentCoords}
          zoom={hasValidCoords && !isDefaultOmanCenter ? zoom : 7}
          onClick={handleMapClick}
          onLoad={onMapLoad}
          onUnmount={onMapUnmount}
          options={{
            styles: darkMapStyles,
            disableDefaultUI: true,
            zoomControl: true,
            gestureHandling: "greedy",
            scrollwheel: true,
          }}
        >
          <MarkerF
            position={currentCoords}
            draggable={true}
            onDragEnd={handleMarkerDragEnd}
          />
        </GoogleMap>

        {showBadge && (
          <div className="absolute bottom-2.5 left-2.5 pointer-events-none bg-surface-main/90 border border-border-secondary px-2.5 py-1 rounded-md text-[10px] font-mono text-text-secondary shadow-sm">
            {formatCoordBadge(currentCoords.lat, currentCoords.lng)}
          </div>
        )}
      </div>
    </div>
  );
}
