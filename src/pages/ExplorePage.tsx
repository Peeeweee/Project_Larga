import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Bookmark,
  CheckCircle2,
  Circle,
  Route,
  Ticket as TicketIcon,
  Layers,
  MapPin,
  X,
  ExternalLink,
  Plus,
  Globe,
  Loader2,
  Maximize2,
  ArrowLeft,
  LocateFixed,
} from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import type { Destination, DestinationCategory } from '../types/larga';
import {
  TravelMap,
  type CustomFocusPin,
  type MapLayerStyle,
  type MapZoomPreset,
} from '../components/map/TravelMap';
import { ConfirmDialog, LargaSelect, Modal, ModeBadge, PillToggle } from '../components/ui/Primitives';
import { DiscoveryPage } from './DiscoveryPage';
import { formatMoney, formatShortDate } from '../utils/format';
import { getTranslations } from '../i18n/translations';

interface GlobalPlaceResult {
  id: string;
  name: string;
  subtitle: string;
  street?: string;
  city?: string;
  state?: string;
  country?: string;
  lat: number;
  lng: number;
}

const COORD_REGEX = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/;

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export const ExplorePage: React.FC = () => {
  const {
    state,
    metrics,
    focusedDestinationId,
    clearFocusedDestination,
    exploreInitialTab,
    setExploreInitialTab,
    confirmVisit,
    toggleWishlist,
    addCustomDestination,
    setActivePage,
    openLogTripModal,
    pushToast,
  } = useLarga();

  const [checkingInGps, setCheckingInGps] = useState(false);
  const t = getTranslations(state.settings.language);

  const mapSectionRef = useRef<HTMLDivElement | null>(null);
  const discoverSectionRef = useRef<HTMLDivElement | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(
    focusedDestinationId || null
  );
  const [focusPinnedSignal, setFocusPinnedSignal] = useState(0);

  useEffect(() => {
    if (exploreInitialTab === 'discover') {
      window.setTimeout(() => {
        discoverSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
      setExploreInitialTab('map');
    }
  }, [exploreInitialTab, setExploreInitialTab]);
  const [zoomPreset, setZoomPreset] = useState<MapZoomPreset>('global');
  const [activeZoomDisplay, setActiveZoomDisplay] = useState<MapZoomPreset>('global');
  const [layerStyle, setLayerStyle] = useState<MapLayerStyle>('ink');
  const [statusFilter, setStatusFilter] = useState<'all' | 'visited' | 'unexplored' | 'wishlist'>('all');
  const [showRoutes, setShowRoutes] = useState(true);
  const [pinDropMode, setPinDropMode] = useState(false);

  // In-app expanded Google Maps viewer (no new tab required!)
  const [expandedGmap, setExpandedGmap] = useState<{
    lat: number;
    lng: number;
    label: string;
    mode: 'satellite' | 'roadmap';
  } | null>(null);

  // Save & Assign pinned area/place to Discover modal
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignName, setAssignName] = useState('');
  const [assignCategory, setAssignCategory] = useState<DestinationCategory>('urban');
  const [assignStatus, setAssignStatus] = useState<'wishlist' | 'visited' | 'unexplored'>('wishlist');
  const [assignBudget, setAssignBudget] = useState('1500');
  const [assignNotes, setAssignNotes] = useState('');
  const [pendingVisitToggle, setPendingVisitToggle] = useState<{
    dest: Destination;
    nextVisited: boolean;
  } | null>(null);

  // Global street & place search (OpenStreetMap Nominatim — 100% free, whole world)
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [globalResults, setGlobalResults] = useState<GlobalPlaceResult[]>([]);
  const [searchingGlobal, setSearchingGlobal] = useState(false);
  const [customPin, setCustomPin] = useState<
    (CustomFocusPin & {
      address?: string;
      city?: string;
      country?: string;
      resolving?: boolean;
    }) | null
  >(null);

  /** Reverse-geocodes any dropped coordinate on Earth via fast free Photon + BigDataCloud English APIs */
  const inspectCoordinates = async (lat: number, lng: number, shouldFly = false, zoom = 16) => {
    setSelectedId(null);
    setCustomPin({
      lat,
      lng,
      label: 'Scanning coordinates...',
      address: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      zoom,
      shouldFly,
      resolving: true,
    });

    try {
      const res = await fetch(
        `https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}&lang=en&limit=1`
      );
      if (res.ok) {
        const data = await res.json();
        const feat = data?.features?.[0];
        if (feat?.properties) {
          const p = feat.properties;
          const primary =
            p.name ||
            [p.housenumber, p.street].filter(Boolean).join(' ') ||
            p.district ||
            p.city ||
            p.county ||
            p.state ||
            p.country ||
            'Dropped Location';
          const parts = [p.street, p.district, p.city || p.county, p.state, p.country].filter(
            (v, idx, arr) => Boolean(v) && arr.indexOf(v) === idx && v !== primary
          );
          setCustomPin({
            lat,
            lng,
            label: primary,
            address: parts.join(', ') || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
            city: p.city || p.county || p.state || primary,
            country: p.country || 'World',
            zoom,
            shouldFly: false,
            resolving: false,
          });
          return;
        }
      }

      // Secondary English fallback (handles coastal, rural, and sea coordinates cleanly)
      const bdcRes = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`
      );
      if (bdcRes.ok) {
        const bdc = await bdcRes.json();
        const primary =
          bdc.locality || bdc.city || bdc.principalSubdivision || bdc.countryName || 'Pinned Location';
        const parts = [bdc.city, bdc.principalSubdivision, bdc.countryName].filter(
          (v, idx, arr) => Boolean(v) && arr.indexOf(v) === idx && v !== primary
        );
        setCustomPin({
          lat,
          lng,
          label: primary,
          address: parts.join(', ') || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
          city: bdc.city || bdc.principalSubdivision || primary,
          country: bdc.countryName || 'World',
          zoom,
          shouldFly: false,
          resolving: false,
        });
        return;
      }
    } catch {
      // fallback below
    }

    setCustomPin({
      lat,
      lng,
      label: `Pinned (${lat.toFixed(3)}, ${lng.toFixed(3)})`,
      address: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      city: 'Custom Location',
      country: 'World',
      zoom,
      shouldFly: false,
      resolving: false,
    });
  };

  useEffect(() => {
    if (focusedDestinationId) {
      setSelectedId(focusedDestinationId);
      setCustomPin(null);
      clearFocusedDestination();
      mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [focusedDestinationId, clearFocusedDestination]);

  // Local matching destinations for search dropdown
  const localMatches = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return state.destinations
      .filter((d) => `${d.name} ${d.province} ${d.region} ${d.country}`.toLowerCase().includes(q))
      .slice(0, 4);
  }, [state.destinations, searchQuery]);

  // Fast worldwide street, landmark, city, and raw coordinate search (Photon by Komoot — 100% free)
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setGlobalResults([]);
      setSearchingGlobal(false);
      return;
    }

    // Direct coordinate entry (e.g., "7.0731, 125.6128")
    const coordMatch = q.match(COORD_REGEX);
    if (coordMatch) {
      const lat = parseFloat(coordMatch[1]);
      const lng = parseFloat(coordMatch[2]);
      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        setGlobalResults([
          {
            id: `coord-${lat}-${lng}`,
            name: `Jump to ${lat.toFixed(5)}, ${lng.toFixed(5)}`,
            subtitle: 'Scan & inspect exact street coordinates',
            lat,
            lng,
          },
        ]);
        setSearchingGlobal(false);
        return;
      }
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearchingGlobal(true);
      try {
        const res = await fetch(
          `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lang=en&limit=6`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const data = await res.json();
          const mapped: GlobalPlaceResult[] = (data.features || []).map(
            (f: {
              geometry: { coordinates: [number, number] };
              properties: Record<string, string | number | undefined>;
            }, idx: number) => {
              const p = f.properties || {};
              const name = String(
                p.name || p.street || p.city || p.state || p.country || 'Place'
              );
              const sub = [p.street, p.city, p.state, p.country]
                .filter((v, i, arr) => Boolean(v) && arr.indexOf(v) === i && v !== name)
                .join(', ');
              return {
                id: `${p.osm_id || idx}-${idx}`,
                name,
                subtitle: sub || String(p.country || 'World'),
                street: p.street ? String(p.street) : undefined,
                city: p.city ? String(p.city) : undefined,
                state: p.state ? String(p.state) : undefined,
                country: p.country ? String(p.country) : undefined,
                lat: f.geometry.coordinates[1],
                lng: f.geometry.coordinates[0],
              };
            }
          );
          setGlobalResults(mapped);
        }
      } catch {
        // ignore abort or network errors
      } finally {
        setSearchingGlobal(false);
      }
    }, 260);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  const filteredDestinations = useMemo(() => {
    return state.destinations.filter((d) => {
      if (statusFilter === 'visited' && !d.visited) return false;
      if (statusFilter === 'unexplored' && d.visited) return false;
      if (statusFilter === 'wishlist' && !d.wishlist) return false;
      return true;
    });
  }, [state.destinations, statusFilter]);

  const selectedDestination = selectedId
    ? state.destinations.find((d) => d.id === selectedId) || null
    : null;

  const destinationJourneys = useMemo(() => {
    if (!selectedDestination) return [];
    return state.journeys.filter(
      (j) => j.destinationId === selectedDestination.id || j.originId === selectedDestination.id
    );
  }, [state.journeys, selectedDestination]);

  const openStreetViewUrl = (lat: number, lng: number) =>
    `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lng}`;

  const handleSelectGlobalResult = (item: GlobalPlaceResult) => {
    setSearchFocused(false);
    if (item.id.startsWith('coord-')) {
      void inspectCoordinates(item.lat, item.lng, true, 16);
      return;
    }
    setSelectedId(null);
    setCustomPin({
      lat: item.lat,
      lng: item.lng,
      label: item.name,
      address: item.subtitle,
      city: item.city || item.state || item.name,
      country: item.country || 'World',
      zoom: item.street ? 16 : 13,
      shouldFly: true,
      resolving: false,
    });
  };

  const openAssignModal = () => {
    if (!customPin) return;
    setAssignName(customPin.label);
    setAssignCategory(customPin.country === 'Philippines' ? 'urban' : 'international');
    setAssignStatus('wishlist');
    setAssignBudget('1500');
    setAssignNotes(customPin.address || '');
    setAssignModalOpen(true);
  };

  const handleConfirmAssignSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customPin || !assignName.trim()) return;
    const id = `custom-${Date.now()}`;
    const isPh = (customPin.country || '').toLowerCase().includes('philippines');
    const newDest: Destination = {
      id,
      name: assignName.trim(),
      level: 'city',
      province: customPin.city || 'Pinned Area',
      region: isPh ? 'Philippines' : 'Global',
      country: customPin.country || 'World',
      islandGroup: isPh ? 'Mindanao' : 'International',
      lat: customPin.lat,
      lng: customPin.lng,
      visited: assignStatus === 'visited',
      visitedConfirmedAt:
        assignStatus === 'visited' ? new Date().toISOString().slice(0, 10) : undefined,
      wishlist: assignStatus === 'wishlist',
      category: assignCategory,
      estimatedBudgetPhp: Math.max(0, Number(assignBudget) || 0),
      transportModes: ['bus', 'taxi', 'train', 'airplane'],
      description:
        assignNotes.trim() ||
        `Saved from Explore Map (${customPin.lat.toFixed(4)}, ${customPin.lng.toFixed(4)}).`,
      nearbyAttractions: [assignName.trim()],
      accessibilityScore: 88,
      savedFromExplore: true,
    };
    addCustomDestination(newDest);
    setAssignModalOpen(false);
    setCustomPin(null);
    setSelectedId(id);
    setFocusPinnedSignal((n) => n + 1);
    window.setTimeout(() => {
      discoverSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 180);
  };

  const handleGpsCheckIn = () => {
    if (checkingInGps) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      pushToast({
        title: 'GPS unavailable',
        description: 'Your browser does not support geolocation.',
        variant: 'warning',
      });
      return;
    }

    setCheckingInGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCheckingInGps(false);
        const { latitude: lat, longitude: lng } = pos.coords;

        // Find nearest destination in Larga catalog
        let nearest: Destination | null = null;
        let nearestDist = Infinity;
        for (const d of state.destinations) {
          const dist = haversineKm(lat, lng, d.lat, d.lng);
          if (dist < nearestDist) {
            nearestDist = dist;
            nearest = d;
          }
        }

        if (nearest && nearestDist <= 35) {
          setCustomPin(null);
          setSelectedId(nearest.id);
          setZoomPreset('local');
          setActiveZoomDisplay('local');
          if (!nearest.visited) {
            confirmVisit(nearest.id, true);
            pushToast({
              title: `GPS Check-In: ${nearest.name}`,
              description: `Verified ${nearestDist.toFixed(1)} km away and stamped on your Travel Chain.`,
              variant: 'success',
            });
          } else {
            pushToast({
              title: `Located near ${nearest.name}`,
              description: `${nearestDist.toFixed(1)} km away · Already stamped as visited.`,
              variant: 'info',
            });
          }
        } else {
          void inspectCoordinates(lat, lng, true);
          pushToast({
            title: 'Live GPS location pinned',
            description: `${lat.toFixed(4)}, ${lng.toFixed(4)} — tap "Save Pin" to add this spot to your map.`,
            variant: 'info',
          });
        }
      },
      (err) => {
        setCheckingInGps(false);
        pushToast({
          title: 'Could not get GPS location',
          description: err.message || 'Location permission was denied or timed out.',
          variant: 'warning',
        });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  };

  return (
    <div className="space-y-8">
      {/* Unified Explore + Discover Page (No separate toggle tabs) */}
      <div ref={mapSectionRef} className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-sketch text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-tight">
              <span className="ink-highlight">{t.pages.exploreTitle}</span>
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
              {t.pages.exploreSubtitle}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleGpsCheckIn}
              disabled={checkingInGps}
              title="Use your device GPS to check in and stamp your current destination"
              className="larga-btn-primary px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {checkingInGps ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <LocateFixed className="w-3.5 h-3.5" />
              )}
              {checkingInGps ? 'Locating...' : 'GPS Check-In'}
            </button>
            <span className="font-mono-code text-xs font-bold px-3 py-1.5 rounded-full border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-surface)]">
              {metrics.totalDestinationsVisited}/{metrics.totalDestinationsCount} visited ·{' '}
              {metrics.explorationPercent}%
            </span>
            <PillToggle
              size="sm"
              value={activeZoomDisplay}
              onChange={(val) => {
                setExpandedGmap(null);
                setCustomPin(null);
                setZoomPreset(val);
                setActiveZoomDisplay(val);
              }}
              options={[
                { value: 'street', label: 'Street' },
                { value: 'local', label: 'City' },
                { value: 'national', label: 'PH' },
                { value: 'global', label: 'World' },
              ]}
            />
          </div>
        </div>

        {/* Full-Bleed Immersive Map Container (isolated stacking context so Modals always sit cleanly on top) */}
        <div className="relative isolate larga-surface rounded-3xl overflow-hidden h-[calc(100vh-13rem)] min-h-[540px]">
        <TravelMap
          destinations={filteredDestinations}
          journeys={state.journeys}
          theme={state.settings.theme}
          selectedDestinationId={selectedDestination?.id ?? null}
          onSelectDestination={(d) => {
            setCustomPin(null);
            setSelectedId(d.id);
          }}
          zoomPreset={zoomPreset}
          layerStyle={layerStyle}
          showRoutes={showRoutes}
          heightClass="h-full"
          customFocusPin={customPin}
          pinDropMode={pinDropMode}
          onZoomLevelChange={(z) => {
            if (z >= 14) setActiveZoomDisplay('street');
            else if (z >= 9) setActiveZoomDisplay('local');
            else if (z >= 5) setActiveZoomDisplay('national');
            else setActiveZoomDisplay('global');
          }}
          onMapClickCoordinate={(lat, lng) => {
            void inspectCoordinates(lat, lng, false);
            setPinDropMode(false);
          }}
        />

        {/* Floating Top-Left Search + Filter Dock */}
        <div className="absolute top-3.5 left-3.5 right-3.5 sm:right-auto sm:w-[440px] z-[400] space-y-2 pointer-events-none">
          <div className="relative pointer-events-auto">
            <div className="larga-surface rounded-2xl flex items-center px-3.5 py-2.5 gap-2">
              <Search className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search any street, landmark, city, or country..."
                className="w-full bg-transparent text-xs font-semibold text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              {searchingGlobal && (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--text-muted)] shrink-0" />
              )}
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setGlobalResults([]);
                  }}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Instant Google-Maps-Style Search Dropdown (Saved Places + Live Whole World Streets) */}
            {searchFocused && (localMatches.length > 0 || globalResults.length > 0) && (
              <div className="mt-1.5 larga-surface rounded-2xl p-1.5 max-h-72 overflow-y-auto space-y-1">
                {localMatches.length > 0 && (
                  <div>
                    <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Your Larga Places
                    </div>
                    {localMatches.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          setCustomPin(null);
                          setSelectedId(d.id);
                          setSearchFocused(false);
                        }}
                        className="w-full px-2.5 py-2 rounded-xl text-left hover:bg-[var(--bg-elevated)] flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{d.name}</div>
                            <div className="text-[10px] text-[var(--text-muted)] truncate">
                              {d.province}, {d.country}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            d.visited
                              ? 'bg-emerald-500'
                              : d.wishlist
                              ? 'bg-amber-500'
                              : 'bg-[var(--text-muted)]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                )}

                {globalResults.length > 0 && (
                  <div>
                    <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Worldwide Streets &amp; Places
                    </div>
                    {globalResults.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectGlobalResult(item)}
                        className="w-full px-2.5 py-2 rounded-xl text-left hover:bg-[var(--bg-elevated)] flex items-start gap-2 cursor-pointer"
                      >
                        <Globe className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--text-secondary)]" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{item.name}</div>
                          <div className="text-[10px] text-[var(--text-muted)] line-clamp-1">
                            {item.subtitle}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Floating Filter Pills */}
          <div className="flex items-center gap-1.5 flex-wrap pointer-events-auto">
            {(['all', 'visited', 'unexplored', 'wishlist'] as const).map((st) => {
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold capitalize border-[1.5px] transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[var(--border-strong)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  {st}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setShowRoutes((v) => !v)}
              className={`px-3 py-1 rounded-full text-[11px] font-bold border-[1.5px] inline-flex items-center gap-1 cursor-pointer ${
                showRoutes
                  ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[var(--border-strong)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-strong)]'
              }`}
            >
              <Layers className="w-3 h-3" />
              Routes
            </button>
            <button
              type="button"
              onClick={() => setPinDropMode((v) => !v)}
              title="Click to toggle Pin Drop mode (or right-click anywhere on the map)"
              className={`px-3 py-1 rounded-full text-[11px] font-bold border-[1.5px] inline-flex items-center gap-1 cursor-pointer ${
                pinDropMode
                  ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[var(--border-strong)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <MapPin className="w-3 h-3" />
              {pinDropMode ? 'Click map to drop pin...' : 'Drop Pin'}
            </button>
          </div>
        </div>

        {/* Floating Bottom-Left Map Style Switcher (Ink B&W | Streets | Satellite) */}
        <div className="absolute bottom-4 left-3.5 z-[400] flex items-center gap-2 flex-wrap">
          <div className="larga-surface rounded-full p-1 inline-flex items-center gap-0.5">
            {(
              [
                { id: 'ink', label: 'Ink B&W' },
                { id: 'streets', label: 'Streets' },
                { id: 'satellite', label: 'Satellite' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLayerStyle(opt.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                  layerStyle === opt.id
                    ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Floating Slide-Over Inspector Card (Right Side — Collapsible, clears zoom controls) */}
        {(selectedDestination || customPin) && (
          <div className="absolute top-3.5 right-3.5 bottom-24 w-[calc(100%-1.75rem)] sm:w-[340px] z-[400] larga-surface rounded-2xl p-4 overflow-y-auto flex flex-col justify-between gap-4">
            {selectedDestination ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-[var(--border-hairline)]">
                  <div>
                    <span className="text-[10px] font-mono-code uppercase font-bold px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
                      {selectedDestination.level} · {selectedDestination.islandGroup}
                    </span>
                    <h2 className="font-sketch text-2xl font-bold text-[var(--text-primary)] mt-1 leading-tight">
                      {selectedDestination.name}
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {selectedDestination.province}, {selectedDestination.country}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    className="p-1.5 rounded-full border border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] cursor-pointer shrink-0"
                    aria-label="Close place details"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full ${
                      selectedDestination.visited
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {selectedDestination.visited ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Visited
                      </>
                    ) : (
                      <>
                        <Circle className="w-3.5 h-3.5" /> Unexplored
                      </>
                    )}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedGmap({
                        lat: selectedDestination.lat,
                        lng: selectedDestination.lng,
                        label: selectedDestination.name,
                        mode: 'satellite',
                      })
                    }
                    className="text-xs font-bold underline underline-offset-2 inline-flex items-center gap-1 text-[var(--text-primary)] cursor-pointer"
                  >
                    Expand Street Map <Maximize2 className="w-3 h-3" />
                  </button>
                </div>

                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {selectedDestination.description}
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <div className="larga-elevated rounded-xl p-2.5">
                    <div className="text-[10px] uppercase text-[var(--text-muted)]">Est. Budget</div>
                    <div className="font-mono-code text-sm font-bold mt-0.5">
                      {formatMoney(selectedDestination.estimatedBudgetPhp, state.settings.currency)}
                    </div>
                  </div>
                  <div className="larga-elevated rounded-xl p-2.5">
                    <div className="text-[10px] uppercase text-[var(--text-muted)]">Trips Logged</div>
                    <div className="font-mono-code text-sm font-bold mt-0.5">
                      {destinationJourneys.length}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {selectedDestination.transportModes.map((m) => (
                    <ModeBadge key={m} mode={m} />
                  ))}
                </div>

                {selectedDestination.visited && selectedDestination.visitedConfirmedAt && (
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Confirmed visited on {formatShortDate(selectedDestination.visitedConfirmedAt)}
                  </div>
                )}

                <div className="space-y-2 pt-1">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setPendingVisitToggle({
                          dest: selectedDestination,
                          nextVisited: !selectedDestination.visited,
                        })
                      }
                      className="larga-btn-primary px-3 py-2 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {selectedDestination.visited ? 'Unmark' : 'Visited'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(selectedDestination.id)}
                      className="larga-btn-secondary px-3 py-2 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      {selectedDestination.wishlist ? 'Saved' : 'Wishlist'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={openLogTripModal}
                      className="larga-btn-secondary px-3 py-2 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Route className="w-3.5 h-3.5" />
                      Log Trip
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePage('tickets')}
                      className="larga-btn-secondary px-3 py-2 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <TicketIcon className="w-3.5 h-3.5" />
                      Tickets
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              customPin && (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2 pb-3 border-b border-[var(--border-hairline)]">
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono-code uppercase font-bold px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] inline-flex items-center gap-1">
                        {customPin.resolving && <Loader2 className="w-2.5 h-2.5 animate-spin" />}
                        {customPin.resolving ? 'Scanning Coordinates' : 'Street / Coordinate Pin'}
                      </span>
                      <h2 className="font-sketch text-2xl font-bold text-[var(--text-primary)] mt-1 leading-tight">
                        {customPin.label}
                      </h2>
                      {customPin.address && (
                        <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                          {customPin.address}
                        </div>
                      )}
                      <div className="font-mono-code text-[11px] text-[var(--text-muted)] mt-0.5">
                        {customPin.lat.toFixed(5)}, {customPin.lng.toFixed(5)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCustomPin(null)}
                      className="p-1.5 rounded-full border border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Clickable Live Street / Aerial Embed Preview (expands in-app!) */}
                  <div className="relative rounded-xl overflow-hidden border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-elevated)] h-36 group">
                    <iframe
                      title="Street preview"
                      src={`https://maps.google.com/maps?q=${customPin.lat},${customPin.lng}&t=k&z=18&output=embed`}
                      className="w-full h-full border-0"
                      loading="lazy"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedGmap({
                          lat: customPin.lat,
                          lng: customPin.lng,
                          label: customPin.label,
                          mode: 'satellite',
                        })
                      }
                      className="absolute top-2 right-2 px-2.5 py-1 rounded-full text-[10px] font-bold bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border border-[var(--border-strong)] inline-flex items-center gap-1 cursor-pointer shadow"
                    >
                      <Maximize2 className="w-2.5 h-2.5" /> Expand
                    </button>
                  </div>

                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    Expand the embedded Google Maps view right inside Larga, or save this place to
                    your travel passport.
                  </p>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedGmap({
                          lat: customPin.lat,
                          lng: customPin.lng,
                          label: customPin.label,
                          mode: 'satellite',
                        })
                      }
                      className="larga-btn-primary w-full py-2.5 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      Expand Street Map Here
                    </button>
                    <button
                      type="button"
                      onClick={openAssignModal}
                      className="larga-btn-secondary w-full py-2.5 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Save &amp; Assign to Discover
                    </button>
                  </div>
                </div>
              )
            )}
          </div>
        )}
        {/* In-App Expanded Embedded Google Maps Overlay (Stays inside Larga — No New Tab!) */}
        {expandedGmap && (
          <div className="absolute inset-0 z-[500] bg-[var(--bg-surface)] flex flex-col">
            <div className="px-4 py-3 border-b-[1.5px] border-[var(--border-strong)] bg-[var(--bg-surface)] flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setExpandedGmap(null)}
                  className="larga-btn-secondary px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Larga Map
                </button>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                    {expandedGmap.label}
                  </div>
                  <div className="font-mono-code text-[11px] text-[var(--text-muted)]">
                    {expandedGmap.lat.toFixed(5)}, {expandedGmap.lng.toFixed(5)}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <PillToggle
                  size="sm"
                  value={expandedGmap.mode}
                  onChange={(m) => setExpandedGmap((prev) => (prev ? { ...prev, mode: m } : null))}
                  options={[
                    { value: 'satellite', label: 'Satellite' },
                    { value: 'roadmap', label: 'Streets' },
                  ]}
                />
                <a
                  href={openStreetViewUrl(expandedGmap.lat, expandedGmap.lng)}
                  target="_blank"
                  rel="noreferrer"
                  className="larga-btn-primary px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5"
                >
                  360° Pano <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            <iframe
              title={`Google Maps — ${expandedGmap.label}`}
              src={`https://maps.google.com/maps?q=${expandedGmap.lat},${expandedGmap.lng}&t=${
                expandedGmap.mode === 'satellite' ? 'k' : 'm'
              }&z=18&output=embed`}
              className="w-full flex-1 border-0"
              allowFullScreen
            />
          </div>
        )}
        </div>
      </div>

      {/* Seamless Discover Places Section Directly Below on the Same Page */}
      <div ref={discoverSectionRef}>
        <DiscoveryPage
          embedded
          focusPinnedSignal={focusPinnedSignal}
          onPinOnMap={() => {
            setExpandedGmap(null);
            setPinDropMode(true);
            mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          onSelectOnMap={(destId) => {
            setExpandedGmap(null);
            setCustomPin(null);
            setSelectedId(destId);
            mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
        />
      </div>

      {/* Save & Assign Pinned Area / Place to Discover Modal */}
      <Modal
        open={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        title="Save & Assign Place"
        subtitle="Mark this area and save it to your Discover collection & Explore Map."
      >
        <form onSubmit={handleConfirmAssignSave} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
              Place or Area Name
            </label>
            <input
              type="text"
              value={assignName}
              onChange={(e) => setAssignName(e.target.value)}
              placeholder="e.g. Shibuya Crossing, Roxas Night Market"
              className="larga-input w-full px-3 py-2.5 rounded-xl text-xs font-semibold"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                Assign Category
              </label>
              <LargaSelect
                value={assignCategory}
                onChange={(val) => setAssignCategory(val as DestinationCategory)}
                options={[
                  { value: 'urban', label: 'Urban / City' },
                  { value: 'coastal', label: 'Coastal / Beach' },
                  { value: 'island', label: 'Island' },
                  { value: 'mountain', label: 'Mountain / Nature' },
                  { value: 'heritage', label: 'Heritage / Culture' },
                  { value: 'international', label: 'International' },
                ]}
              />
            </div>

            <div>
              <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                Est. Transit Budget (₱)
              </label>
              <input
                type="number"
                min={0}
                value={assignBudget}
                onChange={(e) => setAssignBudget(e.target.value)}
                className="larga-input w-full px-3 py-2.5 rounded-xl font-mono-code font-bold text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
              Mark Status
            </label>
            <PillToggle
              size="sm"
              value={assignStatus}
              onChange={setAssignStatus}
              options={[
                { value: 'wishlist', label: 'Save to Wishlist' },
                { value: 'visited', label: 'Mark Visited' },
                { value: 'unexplored', label: 'Unexplored' },
              ]}
            />
          </div>

          <div>
            <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
              Notes / Why save this spot?
            </label>
            <textarea
              rows={2}
              value={assignNotes}
              onChange={(e) => setAssignNotes(e.target.value)}
              placeholder="Address, landmark, food spots, or transit tips..."
              className="larga-input w-full px-3 py-2.5 rounded-xl text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAssignModalOpen(false)}
              className="larga-btn-secondary px-4 py-2 rounded-full font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="larga-btn-primary px-5 py-2 rounded-full font-bold cursor-pointer"
            >
              Save to Discover
            </button>
          </div>
        </form>
      </Modal>

      {/* Branded Confirmation Notifier for Confirming / Unmarking Visited Stamp */}
      <ConfirmDialog
        open={Boolean(pendingVisitToggle)}
        onClose={() => setPendingVisitToggle(null)}
        onConfirm={() => {
          if (!pendingVisitToggle) return;
          confirmVisit(pendingVisitToggle.dest.id, pendingVisitToggle.nextVisited);
        }}
        actionType={pendingVisitToggle?.nextVisited ? 'transaction' : 'archive'}
        badge={
          pendingVisitToggle?.nextVisited ? 'VISIT STAMP · SHA-256 BLOCK' : 'UNMARK VISIT STAMP'
        }
        title={
          pendingVisitToggle?.nextVisited
            ? 'Confirm visit & stamp passport?'
            : 'Remove visited mark?'
        }
        description={
          pendingVisitToggle?.nextVisited
            ? 'Confirming this destination will seal a verified VISIT_CONFIRMED block onto your Tamper-Proof Travel Chain and update your exploration progress.'
            : 'This will remove the visited status from your map and lower your exploration count.'
        }
        confirmLabel={
          pendingVisitToggle?.nextVisited ? 'Yes, Confirm Visit' : 'Yes, Unmark Visit'
        }
        details={
          pendingVisitToggle
            ? [
                { label: 'Destination', value: pendingVisitToggle.dest.name },
                {
                  label: 'Location',
                  value: `${pendingVisitToggle.dest.province}, ${pendingVisitToggle.dest.country}`,
                },
              ]
            : undefined
        }
      />
    </div>
  );
};
