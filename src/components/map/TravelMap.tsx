import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { Destination, Journey } from '../../types/larga';

export type MapZoomPreset = 'street' | 'local' | 'regional' | 'national' | 'global';
export type MapLayerStyle = 'ink' | 'streets' | 'satellite';

const ZOOM_PRESETS: Record<MapZoomPreset, { center: [number, number]; zoom: number }> = {
  street: { center: [7.0731, 125.6128], zoom: 16 }, // Davao downtown street level
  local: { center: [7.22, 125.62], zoom: 10 }, // Davao Metro
  regional: { center: [7.45, 125.25], zoom: 7 }, // Mindanao
  national: { center: [11.5, 123.0], zoom: 6 }, // Philippines
  global: { center: [20.0, 15.0], zoom: 2 }, // Whole World
};

export interface CustomFocusPin {
  lat: number;
  lng: number;
  label: string;
  zoom?: number;
  /** If true, flies camera to the pin (used for Search results). Dropped pins stay at current zoom. */
  shouldFly?: boolean;
}

interface TravelMapProps {
  destinations: Destination[];
  journeys?: Journey[];
  theme: 'dark' | 'light';
  selectedDestinationId?: string | null;
  onSelectDestination?: (dest: Destination) => void;
  zoomPreset?: MapZoomPreset;
  layerStyle?: MapLayerStyle;
  showRoutes?: boolean;
  heightClass?: string;
  /** Optional custom searched street/place pin anywhere in the world */
  customFocusPin?: CustomFocusPin | null;
  /** Optional click-on-map handler (only fires when pinDropMode is enabled or on right-click) */
  onMapClickCoordinate?: (lat: number, lng: number) => void;
  pinDropMode?: boolean;
  /** Emits current Leaflet zoom level whenever map finishes zooming */
  onZoomLevelChange?: (zoom: number) => void;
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
  layerStyle = 'ink',
  showRoutes = true,
  heightClass = 'h-[480px]',
  customFocusPin = null,
  onMapClickCoordinate,
  pinDropMode = false,
  onZoomLevelChange,
  friendVisitedIds,
  friendName,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routesLayerRef = useRef<L.LayerGroup | null>(null);
  const customPinLayerRef = useRef<L.LayerGroup | null>(null);

  // Initialize Leaflet map once (supports whole-world zoom 2 up to street-level zoom 19)
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const preset = ZOOM_PRESETS[zoomPreset];
    const map = L.map(containerRef.current, {
      center: preset.center,
      zoom: preset.zoom,
      minZoom: 2,
      maxZoom: 19,
      worldCopyJump: true,
      zoomControl: false,
      attributionControl: false,
    });
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    mapRef.current = map;
    routesLayerRef.current = L.layerGroup().addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);
    customPinLayerRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      markersLayerRef.current = null;
      routesLayerRef.current = null;
      customPinLayerRef.current = null;
    };
  }, []);

  // Wire map click (only when Pin Drop mode is ON) + right-click anywhere to drop a pin smoothly
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !onMapClickCoordinate) return;

    const clickHandler = (e: L.LeafletMouseEvent) => {
      if (pinDropMode) {
        onMapClickCoordinate(e.latlng.lat, e.latlng.lng);
      }
    };
    const contextHandler = (e: L.LeafletMouseEvent) => {
      e.originalEvent.preventDefault();
      onMapClickCoordinate(e.latlng.lat, e.latlng.lng);
    };

    map.on('click', clickHandler);
    map.on('contextmenu', contextHandler);
    return () => {
      map.off('click', clickHandler);
      map.off('contextmenu', contextHandler);
    };
  }, [onMapClickCoordinate, pinDropMode]);

  // Update tile layer on theme or layerStyle change (100% free, zero API keys, English/Romanized labels worldwide)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const url =
      layerStyle === 'satellite'
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        : 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';

    tileLayerRef.current = L.tileLayer(url, {
      maxZoom: 19,
    }).addTo(map);

    const tilePane = map.getPane('tilePane');
    if (tilePane) {
      if (layerStyle === 'ink') {
        tilePane.style.filter =
          theme === 'dark'
            ? 'grayscale(100%) invert(92%) contrast(1.08) brightness(0.92)'
            : 'grayscale(100%) contrast(1.06) brightness(1.02)';
      } else {
        tilePane.style.filter = 'none';
      }
    }
  }, [theme, layerStyle]);

  // Report live zoom level changes so top-right zoom preset pills stay in sync
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !onZoomLevelChange) return;
    const handleZoom = () => onZoomLevelChange(map.getZoom());
    map.on('zoomend', handleZoom);
    return () => {
      map.off('zoomend', handleZoom);
    };
  }, [onZoomLevelChange]);

  // Apply zoom preset when changed
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (zoomPreset === 'street' && selectedDestinationId) {
      const dest = destinations.find((d) => d.id === selectedDestinationId);
      if (dest) {
        map.flyTo([dest.lat, dest.lng], 16, { duration: 0.7 });
        return;
      }
    }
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

  // Render custom searched or dropped pin (only flies camera when shouldFly is true)
  useEffect(() => {
    const map = mapRef.current;
    const layer = customPinLayerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();

    if (customFocusPin) {
      if (customFocusPin.shouldFly) {
        map.flyTo(
          [customFocusPin.lat, customFocusPin.lng],
          customFocusPin.zoom ?? 15,
          { duration: 0.75 }
        );
      }
      const pin = L.circleMarker([customFocusPin.lat, customFocusPin.lng], {
        radius: 9,
        fillColor: '#141414',
        color: '#ffffff',
        weight: 3,
        fillOpacity: 1,
      });
      pin.bindTooltip(
        `<div style="font-size:12px;font-weight:700;">${customFocusPin.label}</div><div style="font-size:11px;opacity:0.75;">${customFocusPin.lat.toFixed(4)}, ${customFocusPin.lng.toFixed(4)}</div>`,
        { direction: 'top', offset: [0, -8] }
      );
      pin.addTo(layer);
    }
  }, [customFocusPin]);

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
            opacity: 0.72,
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
      let strokeColor = theme === 'dark' ? '#f4f5f6' : '#141414';
      const radius = isSelected ? 9.5 : 6.5;

      if (friendSet) {
        if (dest.visited && inFriend) {
          fillColor = '#10b981';
        } else if (dest.visited && !inFriend) {
          fillColor = '#0ea5e9';
        } else if (!dest.visited && inFriend) {
          fillColor = '#8b5cf6';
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
        fillOpacity: dest.visited || dest.wishlist || inFriend ? 0.92 : 0.5,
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
        `<div style="font-size:12px;font-weight:700;">${dest.name}</div><div style="font-size:11px;opacity:0.75;">${dest.province} · ${statusLabel}</div>`,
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
      className={`w-full ${heightClass} rounded-2xl overflow-hidden z-0`}
    />
  );
};
