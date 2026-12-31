/// <reference types="google.maps" />
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  APILoadingStatus,
  useMap,
  useMapsLibrary,
} from "@vis.gl/react-google-maps";
import { ExternalLink, LocateFixed, RotateCw } from "lucide-react";
import { DESTINATIONS } from "../data/cambodia";
import {
  ADMIN_LEVEL_ZOOM,
  CAMBODIA_PROVINCES,
  buildCambodiaSearchQuery,
  buildProvinceSearchQuery,
  type AdministrativeLevel,
} from "../data/cambodiaProvinces";
import { ArrowRightIcon, MapPinIcon, SearchIcon } from "./DomnerIcons";

const GMP_ATTRIBUTION_IDS = ["gmp_mcp_codeassist_v1_aistudio"];

export interface ResolvedMapPlace {
  id: string;
  destinationId?: string;
  name: string;
  khmerName?: string;
  address: string;
  position: google.maps.LatLngLiteral;
  rating?: number;
  levelLabel?: string;
}

const cachedProvincePlaces = new Map<
  string,
  { place: ResolvedMapPlace; viewport?: google.maps.LatLngBoundsLiteral }
>();

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  return (
    msg.includes("RESOURCE_EXHAUSTED") ||
    msg.includes("OVER_QUERY_LIMIT") ||
    msg.includes("OverQuotaMapError") ||
    msg.includes("429")
  );
}

function CambodiaRouteLayer({
  origin,
  destination,
  onRouteInfo,
}: {
  origin: google.maps.LatLngLiteral | null;
  destination: google.maps.LatLngLiteral | null;
  onRouteInfo: (info: { distanceKm: string; durationText: string } | null) => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary("routes");
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{
    key: string;
    promise: ReturnType<typeof google.maps.routes.Route.computeRoutes>;
  } | null>(null);

  const originLat = origin?.lat;
  const originLng = origin?.lng;
  const destLat = destination?.lat;
  const destLng = destination?.lng;

  useEffect(() => {
    if (
      !routesLib ||
      !map ||
      originLat === undefined ||
      originLng === undefined ||
      destLat === undefined ||
      destLng === undefined
    ) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      onRouteInfo(null);
      return;
    }

    const requestKey = `${originLat},${originLng}->${destLat},${destLng}:DRIVING`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    let activePromise: ReturnType<typeof google.maps.routes.Route.computeRoutes>;

    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      activePromise = routesLib.Route.computeRoutes({
        origin: { lat: originLat, lng: originLng },
        destination: { lat: destLat, lng: destLng },
        travelMode: "DRIVING",
        fields: ["path", "distanceMeters", "durationMillis", "viewport"],
      });
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    activePromise
      .then((res) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        const route = res?.routes?.[0];
        if (!route) {
          onRouteInfo(null);
          return;
        }

        const newPolylines = route.createPolylines();
        newPolylines.forEach((poly) => {
          poly.setOptions({
            strokeColor: "#173D2D",
            strokeOpacity: 0.9,
            strokeWeight: 5,
          });
          poly.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (route.viewport) {
          map.fitBounds(route.viewport);
        }

        const km = route.distanceMeters
          ? `${Math.round(route.distanceMeters / 1000)} km`
          : "—";
        const minsTotal = route.durationMillis
          ? Math.round(route.durationMillis / 60000)
          : 0;
        const hrs = Math.floor(minsTotal / 60);
        const mins = minsTotal % 60;
        const durationText =
          hrs > 0 ? `${hrs} hr ${mins} min` : `${mins} min`;
        onRouteInfo({ distanceKm: km, durationText });
      })
      .catch((err) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
        }
        onRouteInfo(null);
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originLat, originLng, destLat, destLng, onRouteInfo]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

function DestinationMarker({
  place,
  selected,
  onSelect,
}: {
  place: ResolvedMapPlace;
  selected: boolean;
  onSelect: (
    place: ResolvedMapPlace,
    marker: google.maps.marker.AdvancedMarkerElement
  ) => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <AdvancedMarker
      ref={markerRef}
      position={place.position}
      title={place.name}
      zIndex={selected ? 1000 : 10}
      onClick={() => {
        if (marker) onSelect(place, marker);
      }}
    >
      <Pin
        background={selected ? "#C28E3A" : "#173D2D"}
        borderColor="#FBF9F5"
        glyphColor="#FBF9F5"
      />
    </AdvancedMarker>
  );
}

let cachedSeedPlaces: ResolvedMapPlace[] | null = null;

function CambodiaMapContent({
  focusDestinationId,
  onOpenDestination,
  onAddPlaceToPlan,
  onRetryMap,
}: {
  focusDestinationId?: string;
  onOpenDestination: (id: string) => void;
  onAddPlaceToPlan?: (place: ResolvedMapPlace) => void;
  onRetryMap?: () => void;
}) {
  const map = useMap();
  const placesLib = useMapsLibrary("places");
  const loadingStatus = useApiLoadingStatus();

  const [places, setPlaces] = useState<ResolvedMapPlace[]>(
    () => cachedSeedPlaces ?? []
  );
  const [selectedPlace, setSelectedPlace] = useState<ResolvedMapPlace | null>(
    null
  );
  const [selectedMarker, setSelectedMarker] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProvinceId, setSelectedProvinceId] = useState("");
  const [adminLevel, setAdminLevel] = useState<AdministrativeLevel>("all");
  const [isLoadingProvince, setIsLoadingProvince] = useState(false);
  const [suggestions, setSuggestions] = useState<
    Array<{
      placeId: string;
      primaryText: string;
      secondaryText: string;
      prediction: google.maps.places.PlacePrediction;
    }>
  >([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const searchBoxRef = useRef<HTMLFormElement | null>(null);
  const [routeOriginId, setRouteOriginId] = useState<string>(() => {
    if (!cachedSeedPlaces) return "";
    return (
      cachedSeedPlaces.find((p) => p.destinationId === "phnom-penh")?.id ?? ""
    );
  });
  const [routeDestId, setRouteDestId] = useState<string>(() => {
    if (!cachedSeedPlaces) return "";
    return (
      cachedSeedPlaces.find((p) => p.destinationId === "siem-reap")?.id ?? ""
    );
  });
  const [routeInfo, setRouteInfo] = useState<{
    distanceKm: string;
    durationText: string;
  } | null>(null);

  const didFitBoundsRef = useRef(false);

  // Resolve DOMNER's Cambodia destinations live via Places API (New)
  useEffect(() => {
    if (!placesLib || cachedSeedPlaces) return;

    let cancelled = false;
    const resolveDestinations = async () => {
      try {
        const queries = DESTINATIONS.map(async (dest) => {
          const { places: found } = await placesLib.Place.searchByText({
            textQuery: `${dest.name}, Cambodia`,
            fields: ["id", "displayName", "formattedAddress", "location"],
            region: "KH",
            maxResultCount: 1,
          });
          const top = found?.[0];
          if (!top?.location) return null;
          return {
            id: top.id ?? dest.id,
            destinationId: dest.id,
            name: top.displayName ?? dest.name,
            khmerName: dest.khmerName,
            address: top.formattedAddress ?? dest.regionLabel,
            position: {
              lat: top.location.lat(),
              lng: top.location.lng(),
            },
          } as ResolvedMapPlace;
        });

        const settled = (await Promise.all(queries)).filter(
          (item): item is ResolvedMapPlace => Boolean(item)
        );
        if (!cancelled && settled.length > 0) {
          cachedSeedPlaces = settled;
          setPlaces(settled);
          const pp = settled.find((p) => p.destinationId === "phnom-penh");
          const sr = settled.find((p) => p.destinationId === "siem-reap");
          if (pp && sr) {
            setRouteOriginId(pp.id);
            setRouteDestId(sr.id);
          }
        }
      } catch (err) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
        }
      }
    };

    void resolveDestinations();
    return () => {
      cancelled = true;
    };
  }, [placesLib]);

  // Fit bounds once both map and destination pins are ready
  useEffect(() => {
    if (!map || places.length === 0 || didFitBoundsRef.current) return;
    didFitBoundsRef.current = true;
    const bounds = new google.maps.LatLngBounds();
    places.forEach((p) => bounds.extend(p.position));
    map.fitBounds(bounds, 48);
  }, [map, places]);

  // Focus destination if parent specifies one
  useEffect(() => {
    if (!focusDestinationId || !map || places.length === 0) return;
    const match = places.find((p) => p.destinationId === focusDestinationId);
    if (match) {
      map.panTo(match.position);
      map.setZoom(10);
      setSelectedPlace(match);
    }
  }, [focusDestinationId, map, places]);

  const handleMarkerClick = useCallback(
    (
      place: ResolvedMapPlace,
      marker: google.maps.marker.AdvancedMarkerElement
    ) => {
      setSelectedPlace(place);
      setSelectedMarker(marker);
    },
    []
  );

  // Close autocomplete dropdown on outside click
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  // Debounced live Cambodia Places Autocomplete (provinces, districts, communes, villages)
  useEffect(() => {
    const q = searchTerm.trim();
    if (q.length < 2 || !placesLib?.AutocompleteSuggestion) {
      setSuggestions([]);
      return;
    }

    const activeProvince = CAMBODIA_PROVINCES.find(
      (p) => p.id === selectedProvinceId
    );
    const input =
      activeProvince || adminLevel !== "all"
        ? buildCambodiaSearchQuery({
            query: q,
            provinceName: activeProvince?.name,
            level: adminLevel,
          })
        : q;

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const { suggestions: raw } =
          await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
            input,
            includedRegionCodes: ["kh"],
            language: "en",
            region: "KH",
          });
        if (cancelled) return;
        const next = (raw ?? [])
          .map((s) => s.placePrediction)
          .filter(
            (pred): pred is google.maps.places.PlacePrediction => Boolean(pred)
          )
          .slice(0, 5)
          .map((pred) => ({
            placeId: pred.placeId,
            primaryText: pred.mainText?.text ?? pred.text.text,
            secondaryText: pred.secondaryText?.text ?? "Cambodia",
            prediction: pred,
          }));
        setSuggestions(next);
      } catch (err) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
        }
        if (!cancelled) setSuggestions([]);
      }
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchTerm, placesLib, selectedProvinceId, adminLevel]);

  const upsertAndFocusPlace = useCallback(
    (
      place: ResolvedMapPlace,
      zoomLevel: number,
      viewport?: google.maps.LatLngBoundsLiteral | google.maps.LatLngBounds
    ) => {
      setPlaces((prev) => {
        const existingIdx = prev.findIndex((x) => x.id === place.id);
        if (existingIdx >= 0) {
          const copy = [...prev];
          copy[existingIdx] = { ...copy[existingIdx], ...place };
          return copy;
        }
        return [...prev, place];
      });
      setSelectedPlace(place);
      if (map) {
        if (viewport) {
          map.fitBounds(viewport, 36);
        } else {
          map.panTo(place.position);
          map.setZoom(zoomLevel);
        }
      }
    },
    [map]
  );

  const handleSelectProvince = async (provinceId: string) => {
    setSelectedProvinceId(provinceId);
    setSearchError("");
    setSuggestions([]);
    setShowSuggestions(false);
    if (!provinceId) {
      if (map && places.length > 0) {
        const bounds = new google.maps.LatLngBounds();
        places.slice(0, 4).forEach((p) => bounds.extend(p.position));
        map.fitBounds(bounds, 48);
      }
      return;
    }

    const province = CAMBODIA_PROVINCES.find((p) => p.id === provinceId);
    if (!province || !placesLib) return;

    const cached = cachedProvincePlaces.get(province.id);
    if (cached) {
      upsertAndFocusPlace(
        cached.place,
        ADMIN_LEVEL_ZOOM.province,
        cached.viewport
      );
      return;
    }

    setIsLoadingProvince(true);
    try {
      const { places: found } = await placesLib.Place.searchByText({
        textQuery: buildProvinceSearchQuery(province),
        fields: ["id", "displayName", "formattedAddress", "location", "viewport"],
        region: "KH",
        maxResultCount: 1,
      });
      const top = found?.[0];
      if (!top?.location) {
        setSearchError(`Could not locate ${province.name} on the map.`);
        return;
      }
      const resolved: ResolvedMapPlace = {
        id: top.id ?? `prov-${province.id}`,
        destinationId: province.destinationId,
        name: province.isCapital
          ? province.name
          : `${province.name} Province`,
        khmerName: province.khmerName,
        address: top.formattedAddress ?? `${province.name}, Cambodia`,
        position: {
          lat: top.location.lat(),
          lng: top.location.lng(),
        },
        levelLabel: province.isCapital ? "Capital" : "Province",
      };
      const viewportLiteral = top.viewport?.toJSON();
      cachedProvincePlaces.set(province.id, {
        place: resolved,
        viewport: viewportLiteral,
      });
      upsertAndFocusPlace(resolved, ADMIN_LEVEL_ZOOM.province, viewportLiteral);
    } catch (err) {
      if (isQuotaError(err)) {
        window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
      }
      setSearchError(`Unable to load ${province.name} right now.`);
    } finally {
      setIsLoadingProvince(false);
    }
  };

  const handleSelectSuggestion = async (item: {
    placeId: string;
    primaryText: string;
    secondaryText: string;
    prediction: google.maps.places.PlacePrediction;
  }) => {
    setShowSuggestions(false);
    setSearchTerm(item.primaryText);
    setSearchError("");
    setIsSearching(true);
    try {
      const placeObj = item.prediction.toPlace();
      await placeObj.fetchFields({
        fields: ["id", "displayName", "formattedAddress", "location", "viewport", "rating"],
      });
      if (!placeObj.location) {
        setSearchError(`No coordinates found for "${item.primaryText}".`);
        return;
      }
      const levelLabel =
        adminLevel === "district"
          ? "District / Khan"
          : adminLevel === "commune"
            ? "Commune / Sangkat"
            : adminLevel === "village"
              ? "Village / Phum"
              : undefined;
      const resolved: ResolvedMapPlace = {
        id: placeObj.id ?? item.placeId,
        name: placeObj.displayName ?? item.primaryText,
        address: placeObj.formattedAddress ?? item.secondaryText,
        position: {
          lat: placeObj.location.lat(),
          lng: placeObj.location.lng(),
        },
        rating:
          typeof placeObj.rating === "number" ? placeObj.rating : undefined,
        levelLabel,
      };
      upsertAndFocusPlace(
        resolved,
        ADMIN_LEVEL_ZOOM[adminLevel],
        placeObj.viewport?.toJSON()
      );
    } catch (err) {
      if (isQuotaError(err)) {
        window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
      }
      setSearchError("Unable to load that location right now.");
    } finally {
      setIsSearching(false);
    }
  };

  const handlePlaceSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    if (!q || !placesLib) return;
    setShowSuggestions(false);
    setIsSearching(true);
    setSearchError("");
    const activeProvince = CAMBODIA_PROVINCES.find(
      (p) => p.id === selectedProvinceId
    );
    const fullQuery = buildCambodiaSearchQuery({
      query: q,
      provinceName: activeProvince?.name,
      level: adminLevel,
    });
    const levelLabel =
      adminLevel === "district"
        ? "District / Khan"
        : adminLevel === "commune"
          ? "Commune / Sangkat"
          : adminLevel === "village"
            ? "Village / Phum"
            : undefined;
    try {
      const { places: found } = await placesLib.Place.searchByText({
        textQuery: fullQuery,
        fields: ["id", "displayName", "formattedAddress", "location", "rating"],
        region: "KH",
        maxResultCount: 4,
      });
      const mapped: ResolvedMapPlace[] = (found ?? [])
        .filter((p) => Boolean(p.location))
        .map((p, idx) => ({
          id: p.id ?? `search-${idx}-${Date.now()}`,
          name: p.displayName ?? q,
          address: p.formattedAddress ?? "Cambodia",
          position: {
            lat: p.location!.lat(),
            lng: p.location!.lng(),
          },
          rating: typeof p.rating === "number" ? p.rating : undefined,
          levelLabel,
        }));

      if (mapped.length === 0) {
        setSearchError(
          `No Cambodia places found for "${q}"${activeProvince ? ` in ${activeProvince.name}` : ""}.`
        );
      } else {
        setPlaces((prev) => {
          const existingIds = new Set(prev.map((x) => x.id));
          const merged = [...prev];
          mapped.forEach((m) => {
            if (!existingIds.has(m.id)) merged.push(m);
          });
          return merged;
        });
        setSelectedPlace(mapped[0]);
        if (map) {
          map.panTo(mapped[0].position);
          map.setZoom(ADMIN_LEVEL_ZOOM[adminLevel]);
        }
      }
    } catch (err) {
      if (isQuotaError(err)) {
        window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
      }
      setSearchError("Unable to search places right now.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleUseMyLocation = () => {
    setLocationError("");
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported in this browser.");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const userPlace: ResolvedMapPlace = {
          id: "user-current-location",
          name: "Your Location",
          address: `${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`,
          position: {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          },
        };
        setPlaces((prev) => [
          userPlace,
          ...prev.filter((p) => p.id !== "user-current-location"),
        ]);
        setRouteOriginId("user-current-location");
        setSelectedPlace(userPlace);
        if (map) {
          map.panTo(userPlace.position);
          map.setZoom(13);
        }
        setIsLocating(false);
      },
      (err) => {
        setIsLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocationError(
            "Location permission was blocked. Allow location access in your browser settings to center on your position."
          );
        } else {
          setLocationError("Unable to retrieve your current location.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const originPlace = places.find((p) => p.id === routeOriginId) ?? null;
  const destPlace = places.find((p) => p.id === routeDestId) ?? null;

  const externalMapsUrl =
    originPlace && destPlace
      ? `https://www.google.com/maps/dir/?api=1&origin=${originPlace.position.lat},${originPlace.position.lng}&destination=${destPlace.position.lat},${destPlace.position.lng}&travelmode=driving`
      : "https://www.google.com/maps/search/?api=1&query=Cambodia";

  return (
    <div className="bg-[#FBF9F5] border-2 border-[#173D2D]/22 rounded-xl shadow-[0_14px_38px_rgba(13,33,24,0.10)] overflow-hidden">
      {/* Top Toolbar Row 1: All 25 Provinces + Administrative Level + Live Search */}
      <div className="p-4 border-b border-[#173D2D]/10 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <label htmlFor="gmp-province-select" className="sr-only">
              Select Cambodia province or capital
            </label>
            <select
              id="gmp-province-select"
              value={selectedProvinceId}
              disabled={!placesLib || isLoadingProvince}
              onChange={(e) => void handleSelectProvince(e.target.value)}
              className="h-9 px-2.5 bg-[#F7F5F0] border border-[#173D2D]/18 rounded-md text-xs font-medium text-[#1A241E] min-w-[195px] disabled:opacity-60"
            >
              <option value="">All 25 Provinces & Capital</option>
              {CAMBODIA_PROVINCES.map((prov) => (
                <option key={prov.id} value={prov.id}>
                  {prov.name} — {prov.khmerName}
                </option>
              ))}
            </select>

            <label htmlFor="gmp-admin-level" className="sr-only">
              Administrative level filter
            </label>
            <select
              id="gmp-admin-level"
              value={adminLevel}
              onChange={(e) =>
                setAdminLevel(e.target.value as AdministrativeLevel)
              }
              className="h-9 px-2.5 bg-[#F7F5F0] border border-[#173D2D]/18 rounded-md text-xs font-medium text-[#1A241E] min-w-[150px]"
            >
              <option value="all">All Levels</option>
              <option value="district">District / Khan (ស្រុក/ខណ្ឌ)</option>
              <option value="commune">Commune / Sangkat (ឃុំ/សង្កាត់)</option>
              <option value="village">Village / Phum (ភូមិ)</option>
            </select>
          </div>

          <form
            ref={searchBoxRef}
            onSubmit={handlePlaceSearch}
            className="relative flex items-center gap-2 flex-1"
          >
            <div className="relative flex-1">
              <SearchIcon
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#556159] pointer-events-none"
              />
              <label htmlFor="gmp-place-search" className="sr-only">
                Search any province, district, commune, or village in Cambodia
              </label>
              <input
                id="gmp-place-search"
                type="text"
                value={searchTerm}
                onFocus={() => setShowSuggestions(true)}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setShowSuggestions(true);
                }}
                placeholder={
                  adminLevel === "district"
                    ? "Type district / khan name (English or ខ្មែរ)..."
                    : adminLevel === "commune"
                      ? "Type commune / sangkat name (English or ខ្មែរ)..."
                      : adminLevel === "village"
                        ? "Type village / phum name (English or ខ្មែរ)..."
                        : "Search any province, district, commune, village..."
                }
                autoComplete="off"
                className="w-full h-9 pl-9 pr-3 bg-[#F7F5F0] border border-[#173D2D]/18 rounded-md text-xs sm:text-sm text-[#1A241E]"
              />

              {showSuggestions && suggestions.length > 0 && (
                <ul
                  role="listbox"
                  aria-label="Cambodia location suggestions"
                  className="absolute left-0 right-0 top-10 z-30 bg-[#FBF9F5] border border-[#173D2D]/20 rounded-md shadow-xl overflow-hidden divide-y divide-[#173D2D]/10"
                >
                  {suggestions.map((item) => (
                    <li key={item.placeId}>
                      <button
                        type="button"
                        onClick={() => void handleSelectSuggestion(item)}
                        className="w-full px-3 py-2 text-left hover:bg-[#173D2D]/6 transition-colors flex items-start gap-2 cursor-pointer"
                      >
                        <MapPinIcon
                          size={14}
                          className="text-[#173D2D] mt-0.5 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#173D2D] truncate">
                            {item.primaryText}
                          </div>
                          <div className="text-[11px] text-[#556159] truncate">
                            {item.secondaryText}
                          </div>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <button
              type="submit"
              disabled={isSearching || isLoadingProvince || !placesLib}
              className="h-9 px-3.5 rounded-md bg-[#173D2D] text-[#FBF9F5] text-xs font-semibold hover:bg-[#102D21] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isSearching || isLoadingProvince ? "Finding..." : "Find"}
            </button>
          </form>
        </div>

        {/* Row 2: Geolocation, Route Planner & External Maps */}
        <div className="pt-2.5 border-t border-[#173D2D]/10 flex flex-wrap items-center justify-between gap-2 text-xs">
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={isLocating}
            className="h-9 px-3 inline-flex items-center gap-1.5 rounded-md border border-[#173D2D]/20 bg-[#FBF9F5] text-[#173D2D] font-semibold hover:bg-[#173D2D]/6 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LocateFixed size={14} aria-hidden="true" />
            <span>{isLocating ? "Locating..." : "My Location"}</span>
          </button>

          <span className="font-semibold text-[#556159] ml-1">Route:</span>
          <select
            aria-label="Route origin"
            value={routeOriginId}
            onChange={(e) => setRouteOriginId(e.target.value)}
            className="h-9 px-2.5 bg-[#F7F5F0] border border-[#173D2D]/18 rounded-md text-xs text-[#1A241E]"
          >
            <option value="">Select start</option>
            {places.map((p) => (
              <option key={`orig-${p.id}`} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <ArrowRightIcon size={14} className="text-[#556159]" />
          <select
            aria-label="Route destination"
            value={routeDestId}
            onChange={(e) => setRouteDestId(e.target.value)}
            className="h-9 px-2.5 bg-[#F7F5F0] border border-[#173D2D]/18 rounded-md text-xs text-[#1A241E]"
          >
            <option value="">Select destination</option>
            {places.map((p) => (
              <option key={`dest-${p.id}`} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          {routeInfo && (
            <span className="ml-1 font-semibold text-[#173D2D] tabular-nums">
              {routeInfo.distanceKm} · {routeInfo.durationText}
            </span>
          )}

          <a
            href={externalMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="h-9 px-3 inline-flex items-center gap-1.5 rounded-md border border-[#173D2D]/20 bg-[#FBF9F5] text-[#173D2D] font-semibold hover:bg-[#173D2D]/6 whitespace-nowrap shrink-0"
          >
            <ExternalLink size={13} aria-hidden="true" />
            <span>Open in Google Maps</span>
          </a>
        </div>
      </div>

      {(searchError || locationError) && (
        <div className="px-4 py-2 bg-[#F7F5F0] border-b border-[#173D2D]/10 text-xs text-[#9A3412]">
          {searchError || locationError}
        </div>
      )}

      {/* Framed Map Canvas Container with explicit height (CF2) */}
      <div className="p-3 sm:p-4 bg-[#F2EFE8]">
        <div className="relative w-full h-[380px] sm:h-[440px] bg-[#E8E5DC] rounded-lg border-2 border-[#173D2D]/30 ring-1 ring-[#C28E3A]/40 shadow-[inset_0_2px_10px_rgba(13,33,24,0.10)] overflow-hidden">
        {loadingStatus === APILoadingStatus.FAILED ||
        loadingStatus === APILoadingStatus.AUTH_FAILURE ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
            <MapPinIcon size={28} className="text-[#173D2D]" />
            <p className="mt-2 font-editorial text-lg text-[#173D2D]">
              Google Maps could not be initialized
            </p>
            <p className="mt-1 text-xs text-[#556159] max-w-md">
              Check your network connection or Google Maps API key configuration.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {onRetryMap && (
                <button
                  type="button"
                  onClick={onRetryMap}
                  className="h-9 px-4 inline-flex items-center gap-1.5 rounded-md bg-[#173D2D] text-[#FBF9F5] text-xs font-semibold hover:bg-[#102D21] cursor-pointer"
                >
                  <RotateCw size={13} aria-hidden="true" />
                  <span>Retry Map</span>
                </button>
              )}
              <a
                href={externalMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-9 px-4 inline-flex items-center gap-1.5 rounded-md border border-[#173D2D]/20 bg-[#FBF9F5] text-[#173D2D] text-xs font-semibold hover:bg-[#173D2D]/6"
              >
                <ExternalLink size={13} aria-hidden="true" />
                <span>Open in Google Maps</span>
              </a>
            </div>
          </div>
        ) : (
          <GoogleMap
            mapId="DEMO_MAP_ID"
            defaultCenter={{ lat: 12.15, lng: 104.7 }}
            defaultZoom={7}
            gestureHandling="greedy"
            internalUsageAttributionIds={GMP_ATTRIBUTION_IDS}
            style={{ width: "100%", height: "100%" }}
          >
            {places.map((place) => (
              <DestinationMarker
                key={place.id}
                place={place}
                selected={selectedPlace?.id === place.id}
                onSelect={handleMarkerClick}
              />
            ))}

            {selectedPlace && selectedMarker && (
              <InfoWindow
                anchor={selectedMarker}
                onCloseClick={() => setSelectedPlace(null)}
              >
                <div className="p-1 max-w-[230px] text-[#1A241E]">
                  {selectedPlace.levelLabel && (
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#556159]">
                      {selectedPlace.levelLabel}
                    </div>
                  )}
                  <div className="font-semibold text-sm text-[#173D2D]">
                    {selectedPlace.name}
                    {selectedPlace.khmerName && (
                      <span className="font-khmer font-normal text-xs text-[#556159] ml-1.5">
                        {selectedPlace.khmerName}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#556159]">
                    {selectedPlace.address}
                  </p>
                  {typeof selectedPlace.rating === "number" && (
                    <p className="mt-1 text-xs font-medium text-[#173D2D] tabular-nums">
                      Rating: {selectedPlace.rating.toFixed(1)} / 5
                    </p>
                  )}
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {selectedPlace.destinationId && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenDestination(selectedPlace.destinationId!)
                        }
                        className="px-2.5 py-1 rounded bg-[#173D2D] text-[#FBF9F5] text-[11px] font-semibold cursor-pointer"
                      >
                        Details
                      </button>
                    )}
                    {onAddPlaceToPlan && (
                      <button
                        type="button"
                        onClick={() => onAddPlaceToPlan(selectedPlace)}
                        className="px-2.5 py-1 rounded border border-[#173D2D]/25 text-[#173D2D] text-[11px] font-semibold cursor-pointer"
                      >
                        + Trip Plan
                      </button>
                    )}
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${selectedPlace.position.lat},${selectedPlace.position.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 inline-flex items-center gap-1 rounded border border-[#173D2D]/25 text-[#173D2D] text-[11px] font-semibold"
                    >
                      <ExternalLink size={10} aria-hidden="true" />
                      <span>Open in Google Maps</span>
                    </a>
                  </div>
                </div>
              </InfoWindow>
            )}

            <CambodiaRouteLayer
              origin={originPlace?.position ?? null}
              destination={destPlace?.position ?? null}
              onRouteInfo={setRouteInfo}
            />
          </GoogleMap>
        )}
        </div>
      </div>

      {/* Quick Destination Pin Strip */}
      {places.length > 0 && (
        <div className="px-4 py-3 bg-[#F7F5F0] border-t border-[#173D2D]/10 flex items-center gap-2 overflow-x-auto">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#556159] shrink-0">
            Pins ({places.length}):
          </span>
          {places.map((p) => (
            <button
              key={`chip-${p.id}`}
              type="button"
              onClick={() => {
                setSelectedPlace(p);
                if (map) {
                  map.panTo(p.position);
                  map.setZoom(p.levelLabel === "Village / Phum" ? 15 : p.levelLabel === "Commune / Sangkat" ? 14 : p.levelLabel === "District / Khan" ? 12 : 10);
                }
              }}
              className={`px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedPlace?.id === p.id
                  ? "bg-[#173D2D] text-[#FBF9F5]"
                  : "bg-[#FBF9F5] border border-[#173D2D]/14 text-[#173D2D] hover:bg-[#173D2D]/6"
              }`}
            >
              {p.name}
            </button>
          ))}
          {cachedSeedPlaces && places.length > cachedSeedPlaces.length && (
            <button
              type="button"
              onClick={() => {
                setPlaces(cachedSeedPlaces!);
                setSelectedProvinceId("");
                setSelectedPlace(null);
                setSearchTerm("");
                if (map) {
                  const bounds = new google.maps.LatLngBounds();
                  cachedSeedPlaces!.forEach((p) => bounds.extend(p.position));
                  map.fitBounds(bounds, 48);
                }
              }}
              className="ml-auto px-2.5 py-1 text-[11px] font-semibold text-[#556159] hover:text-[#173D2D] underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reset pins
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function CambodiaGoogleMap({
  focusDestinationId,
  onOpenDestination,
  onAddPlaceToPlan,
}: {
  focusDestinationId?: string;
  onOpenDestination: (id: string) => void;
  onAddPlaceToPlan?: (place: ResolvedMapPlace) => void;
}) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim() ?? "";
  const [retryCount, setRetryCount] = useState(0);

  if (!apiKey) {
    return (
      <div className="p-6 bg-[#FBF9F5] border border-[#173D2D]/15 rounded-lg text-center">
        <MapPinIcon size={26} className="mx-auto text-[#173D2D]" />
        <h3 className="mt-2 font-editorial text-lg font-medium text-[#173D2D]">
          Google Maps key not configured
        </h3>
        <p className="mt-1 text-xs text-[#556159]">
          Add <code>VITE_GOOGLE_MAPS_API_KEY</code> in Settings &gt; Secrets to
          enable the interactive Cambodia map.
        </p>
      </div>
    );
  }

  return (
    <APIProvider
      key={retryCount}
      apiKey={apiKey}
      language="en"
      region="KH"
      libraries={["places", "routes", "marker"]}
    >
      <CambodiaMapContent
        focusDestinationId={focusDestinationId}
        onOpenDestination={onOpenDestination}
        onAddPlaceToPlan={onAddPlaceToPlan}
        onRetryMap={() => setRetryCount((c) => c + 1)}
      />
    </APIProvider>
  );
}
