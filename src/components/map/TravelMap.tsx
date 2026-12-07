import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { Destination, Journey } from '../../types/larga';

export type MapZoomPreset = 'local' | 'regional' | 'national' | 'global';

const ZOOM_PRESETS: Record<MapZoomPreset, { center: [number, number]; zoom: number }> = {
  local: { center: [7.22, 125.62], zoom: 10 }, // Davao Metro & Samal/Panabo/Tagum
  regional: { center: [7.45, 125.25], zoom: 7 }, // Mindanao
  national: { center: [11.5, 123.0], zoom: 6 }, // Philippines
  global: { center: [14.0, 121.0], zoom: 4 }, // Asia-Pacific / International
};

interface TravelMapProps {
  destinations: Destination[];
  journeys?: Journey[];
  theme: 'dark' | 'light';
  selectedDestinationId?: string | null;
  onSelectDestination?: (dest: Destination) => void;
  zoomPreset?: MapZoomPreset;
  showRoutes?: boolean;
  heightClass?: string;
  /** Optional friend visited IDs for social comparison overlay */
  friendVisitedIds?: string[];
  friendName?: string;
}

export const TravelMap: React.FC<TravelMapProps> = ({
  destinations,
  journeys = [],
  theme,
  selectedDestinationId,
  onSelectDestination,
  zoomPreset = 'national',
  showRoutes = true,
  heightClass = 'h-[480px]',
  friendVisitedIds,
  friendName,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routesLayerRef = useRef<L.LayerGroup | null>(null);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const preset = ZOOM_PRESETS[zoomPreset];
    const map = L.map(containerRef.current, {
      center: preset.center,
      zoom: preset.zoom,
      zoomControl: true,
      attributionControl: false,
    });
    mapRef.current = map;
    routesLayerRef.current = L.layerGroup().addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      markersLayerRef.current = null;
      routesLayerRef.current = null;
    };
  }, []);

  // Update tile layer on theme change (100% free OpenStreetMap + B&W CSS filter)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    tileLayerRef.current = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
    }).addTo(map);

    const tilePane = map.getPane('tilePane');
    if (tilePane) {
      tilePane.style.filter =
        theme === 'dark'
          ? 'grayscale(100%) invert(92%) contrast(1.06) brightness(0.92)'
          : 'grayscale(100%) contrast(1.04) brightness(1.02)';
    }
  }, [theme]);

  // Apply zoom preset when changed
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const preset = ZOOM_PRESETS[zoomPreset];
    map.flyTo(preset.center, preset.zoom, { duration: 0.7 });
  }, [zoomPreset]);

  // Fly to selected destination
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedDestinationId) return;
    const dest = destinations.find((d) => d.id === selectedDestinationId);
    if (dest) {
      map.flyTo([dest.lat, dest.lng], Math.max(map.getZoom(), 8), { duration: 0.65 });
    }
  }, [selectedDestinationId, destinations]);

  // Render routes & markers
  useEffect(() => {
    const markersLayer = markersLayerRef.current;
    const routesLayer = routesLayerRef.current;
    if (!markersLayer || !routesLayer) return;

    markersLayer.clearLayers();
    routesLayer.clearLayers();

    const destById = new Map(destinations.map((d) => [d.id, d]));

    if (showRoutes && journeys.length > 0) {
      const drawnPairs = new Set<string>();
      for (const j of journeys) {
        if (j.originId === j.destinationId) continue;
        const pairKey = [j.originId, j.destinationId].sort().join('--');
        if (drawnPairs.has(pairKey)) continue;
        drawnPairs.add(pairKey);

        const o = destById.get(j.originId);
        const d = destById.get(j.destinationId);
        if (!o || !d) continue;

        const isAir = j.mode === 'airplane';
        L.polyline(
          [
            [o.lat, o.lng],
            [d.lat, d.lng],
          ],
          {
            color: isAir ? '#ec4899' : j.mode === 'ferry' ? '#0ea5e9' : '#10b981',
            weight: 2,
            opacity: 0.65,
            dashArray: isAir ? '5 6' : undefined,
          }
        ).addTo(routesLayer);
      }
    }

    const friendSet = friendVisitedIds ? new Set(friendVisitedIds) : null;

    for (const dest of destinations) {
      const isSelected = dest.id === selectedDestinationId;
      const inFriend = friendSet ? friendSet.has(dest.id) : false;

      let fillColor = theme === 'dark' ? '#525866' : '#9ca3af';
      let strokeColor = theme === 'dark' ? '#f4f5f6' : '#16181a';
      let radius = isSelected ? 9 : 6.5;

      if (friendSet) {
        if (dest.visited && inFriend) {
          fillColor = '#10b981'; // both visited
        } else if (dest.visited && !inFriend) {
          fillColor = '#0ea5e9'; // only you
        } else if (!dest.visited && inFriend) {
          fillColor = '#8b5cf6'; // only friend
        } else {
          fillColor = theme === 'dark' ? '#3a3f47' : '#cbd5e1';
        }
      } else {
        if (dest.visited) {
          fillColor = '#10b981';
        } else if (dest.wishlist) {
          fillColor = '#f59e0b';
        }
      }

      const marker = L.circleMarker([dest.lat, dest.lng], {
        radius,
        fillColor,
        color: isSelected ? '#ffffff' : strokeColor,
        weight: isSelected ? 3 : 1.5,
        opacity: 0.95,
        fillOpacity: dest.visited || dest.wishlist || inFriend ? 0.92 : 0.45,
      });

      const statusLabel = friendSet
        ? dest.visited && inFriend
          ? `Visited by both you & ${friendName || 'friend'}`
          : dest.visited
          ? 'Visited by you only'
          : inFriend
          ? `Visited by ${friendName || 'friend'} only`
          : 'Unexplored by both'
        : dest.visited
        ? 'Confirmed Visited'
        : dest.wishlist
        ? 'On Wishlist'
        : 'Unexplored';

      marker.bindTooltip(
        `<div style="font-size:12px;font-weight:600;">${dest.name}</div><div style="font-size:11px;opacity:0.75;">${dest.province} · ${statusLabel}</div>`,
        { direction: 'top', offset: [0, -6] }
      );

      if (onSelectDestination) {
        marker.on('click', () => onSelectDestination(dest));
      }

      marker.addTo(markersLayer);
    }
  }, [
    destinations,
    journeys,
    theme,
    selectedDestinationId,
    showRoutes,
    friendVisitedIds,
    friendName,
    onSelectDestination,
  ]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-xl overflow-hidden border border-[var(--border-hairline)] z-0`}
    />
  );
};
