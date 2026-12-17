import React, { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  Cpu,
  Factory,
  Filter,
  Layers,
  Lock,
  MapPin,
  Navigation,
  Phone,
  Radio,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import { api } from '../api.js';
import { MAP_ICONS } from './mapIcons.js';

const DEMO_CHIPS = [
  {
    label: 'SKF 6205 Bearing',
    category: 'Bearing',
    specs: { bore_mm: 25, od_mm: 52, width_mm: 15, seal: '2Z' },
  },
  {
    label: 'Omron 24V Sensor',
    category: 'Sensor',
    specs: { voltage: '24VDC', thread: 'M12', output: 'PNP NO' },
  },
  {
    label: 'Fenner B52 Belt',
    category: 'Belt',
    specs: { section: 'B', inside_length_in: 52, top_width_mm: 17 },
  },
  {
    label: 'Rexroth 4WE6 Valve',
    category: 'Valve',
    specs: { size: 'NG6 / CETOP 3', voltage: '24VDC' },
  },
];

function MapAutoCenter({ center, radiusKm }) {
  const map = useMap();
  useEffect(() => {
    if (!center) return;
    const zoom = radiusKm <= 5 ? 13 : radiusKm <= 15 ? 12 : 11;
    map.setView(center, zoom, { animate: true });
  }, [center, radiusKm, map]);
  return null;
}

export default function EmergencySOSDispatch({
  organizations,
  activeSosResult,
  onSosLoaded,
  onLockSuccess,
  onOpenPhoneDrawer,
  onNavigateGatePass,
}) {
  const factories = useMemo(
    () => organizations.filter((o) => o.type === 'FACTORY'),
    [organizations]
  );

  const [requesterOrgId, setRequesterOrgId] = useState('');
  const [partQuery, setPartQuery] = useState('SKF 6205 Bearing');
  const [category, setCategory] = useState('AUTO');
  const [radiusKm, setRadiusKm] = useState(15);
  const [urgency, setUrgency] = useState('CRITICAL');
  const [extractedSpecs, setExtractedSpecs] = useState(null);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [layerFilter, setLayerFilter] = useState('ALL');

  const [dispatching, setDispatching] = useState(false);
  const [lockingKey, setLockingKey] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [lockBanner, setLockBanner] = useState(null);
  const [workshopContacted, setWorkshopContacted] = useState(null);

  useEffect(() => {
    if (!requesterOrgId && factories.length > 0) {
      setRequesterOrgId(String(factories[0].id));
    }
  }, [factories, requesterOrgId]);

  const handleSelectChip = (chip) => {
    setPartQuery(chip.label);
    setCategory(chip.category);
    setExtractedSpecs(chip.specs);
    setUploadedFileName('');
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFileName(file.name);
    const lower = `${file.name} ${partQuery}`.toLowerCase();
    if (/sensor|omron|24v|prox/.test(lower)) {
      setExtractedSpecs({
        ocr_source: file.name,
        voltage: '24VDC',
        thread: 'M12x1',
        sensing_distance: '4mm Flush',
        output: 'PNP NO',
      });
      if (!partQuery.trim()) setPartQuery('Omron 24V Sensor');
    } else if (/belt|b52|fenner/.test(lower)) {
      setExtractedSpecs({
        ocr_source: file.name,
        section: 'B-Section',
        inside_length: '52 in (1321mm)',
        top_width: '17mm',
      });
      if (!partQuery.trim()) setPartQuery('Fenner B52 Belt');
    } else if (/valve|4we6|rexroth|hyd/.test(lower)) {
      setExtractedSpecs({
        ocr_source: file.name,
        port_size: 'NG6 / CETOP 3',
        coil: '24VDC',
        max_pressure: '350 bar',
      });
      if (!partQuery.trim()) setPartQuery('Rexroth 4WE6 Valve');
    } else {
      setExtractedSpecs({
        ocr_source: file.name,
        bore_mm: 25,
        od_mm: 52,
        width_mm: 15,
        shield: '2Z / ZZ',
      });
    }
  };

  const handleDispatchSos = async (e) => {
    e?.preventDefault();
    if (!partQuery.trim()) {
      setErrorMsg('Enter a spare part number or description to dispatch SOS.');
      return;
    }
    setErrorMsg('');
    setLockBanner(null);
    setDispatching(true);
    try {
      const result = await api.createSos({
        requester_org_id: Number(requesterOrgId) || undefined,
        part_query: partQuery.trim(),
        category: category === 'AUTO' ? undefined : category,
        specs: extractedSpecs || {},
        radius_km: Number(radiusKm),
        urgency,
      });
      onSosLoaded(result);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setDispatching(false);
    }
  };

  const handleLockPart = async (match, mode) => {
    if (!activeSosResult?.sos?.id || !match.inventory?.id) return;
    const key = `${match.inventory.id}-${mode}`;
    setLockingKey(key);
    setErrorMsg('');
    try {
      const res = await api.createLock({
        sos_id: activeSosResult.sos.id,
        provider_org_id: match.organization.id,
        inventory_id: match.inventory.id,
        mode,
      });
      setLockBanner({
        ...res,
        partName: match.inventory.part_name,
        providerName: match.organization.name,
      });
      const refreshed = await api.getSos(activeSosResult.sos.id);
      onSosLoaded(refreshed);
      onLockSuccess?.();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLockingKey(null);
    }
  };

  const handleRefreshSos = async () => {
    if (!activeSosResult?.sos?.id) return;
    try {
      const refreshed = await api.getSos(activeSosResult.sos.id);
      onSosLoaded(refreshed);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const requester = activeSosResult?.requester;
  const exactMatches = activeSosResult?.exact_matches || [];
  const equivalentMatches = activeSosResult?.equivalent_matches || [];
  const darkPings = activeSosResult?.dark_stock_pings || [];
  const workshops = activeSosResult?.bridge_workshops || [];

  const confirmedDarkMatches = darkPings.filter(
    (p) => p.status === 'CONFIRMED_AVAILABLE' && p.inventory?.quantity > 0
  );
  const pendingDarkPings = darkPings.filter((p) => p.status === 'PENDING');

  const mapCenter = requester
    ? [requester.lat, requester.lng]
    : [21.1215, 78.9852];
  const activeRadiusKm = activeSosResult?.sos?.radius_km || radiusKm;

  const showLayer = (layerNum) => layerFilter === 'ALL' || layerFilter === String(layerNum);

  return (
    <div className="space-y-5">
      {/* 1-Minute SOS Dispatch Form */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-600 text-white shadow-sm">
              <AlertTriangle className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">1-Minute Line-Down SOS Dispatch</h2>
              <p className="text-xs text-slate-500">
                4-Layer Smart Matching across Hingna MIDC, MIHAN &amp; Butibori in under 30 mins
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenPhoneDrawer}
              className="inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
            >
              <Smartphone className="h-3.5 w-3.5 text-amber-600" />
              Neighbor Phone Simulator
              {pendingDarkPings.length > 0 && (
                <span className="rounded-full bg-amber-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {pendingDarkPings.length}
                </span>
              )}
            </button>
          </div>
        </div>

        <form onSubmit={handleDispatchSos} className="p-5 space-y-4">
          {/* Quick-fill demo chips */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Quick-Fill Breakdown:
            </span>
            {DEMO_CHIPS.map((chip) => {
              const selected = partQuery.toLowerCase() === chip.label.toLowerCase();
              return (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => handleSelectChip(chip)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                    selected
                      ? 'border-red-500 bg-red-50 text-red-700'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <Zap className="h-3 w-3 text-amber-500" />
                  {chip.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Requester Factory */}
            <div className="lg:col-span-3">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Affected Factory
              </label>
              <select
                value={requesterOrgId}
                onChange={(e) => setRequesterOrgId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                {factories.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.cluster})
                  </option>
                ))}
              </select>
            </div>

            {/* Part Query */}
            <div className="lg:col-span-4">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Failed Part Number / Spec
              </label>
              <input
                type="text"
                value={partQuery}
                onChange={(e) => setPartQuery(e.target.value)}
                placeholder="e.g., SKF 6205 Bearing, Omron 24V Sensor..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>

            {/* Category */}
            <div className="lg:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                <option value="AUTO">Auto-Detect</option>
                <option value="Bearing">Bearing</option>
                <option value="Sensor">Sensor</option>
                <option value="Belt">Belt</option>
                <option value="Valve">Valve</option>
              </select>
            </div>

            {/* Radius */}
            <div className="lg:col-span-3">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Search Radius
              </label>
              <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-slate-200 bg-slate-50 p-1">
                {[5, 15, 30].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRadiusKm(r)}
                    className={`rounded-md py-1.5 text-xs font-semibold transition ${
                      radiusKm === r
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-white'
                    }`}
                  >
                    {r} km
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom row: Urgency + Optional Photo Spec Extractor + Submit */}
          <div className="flex flex-col gap-3 pt-1 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 p-1">
                <button
                  type="button"
                  onClick={() => setUrgency('CRITICAL')}
                  className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                    urgency === 'CRITICAL'
                      ? 'bg-red-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-white'
                  }`}
                >
                  CRITICAL (Line Stopped)
                </button>
                <button
                  type="button"
                  onClick={() => setUrgency('HIGH')}
                  className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                    urgency === 'HIGH'
                      ? 'bg-amber-500 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-white'
                  }`}
                >
                  HIGH (Degraded)
                </button>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-400 hover:bg-slate-100">
                <Camera className="h-3.5 w-3.5 text-slate-500" />
                <span>{uploadedFileName ? `Photo: ${uploadedFileName}` : 'Snap Part / Nameplate (Optional)'}</span>
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>

              {extractedSpecs && (
                <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 border border-emerald-200">
                  <Sparkles className="h-3 w-3 text-emerald-600" />
                  Specs Extracted:{' '}
                  {Object.entries(extractedSpecs)
                    .filter(([k]) => k !== 'ocr_source')
                    .slice(0, 3)
                    .map(([k, v]) => `${k}: ${v}`)
                    .join(' • ')}
                </span>
              )}
            </div>

            <button
              type="submit"
              disabled={dispatching}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-red-700 disabled:opacity-60"
            >
              <Radio className="h-4 w-4" />
              {dispatching ? 'Scanning Cluster Network...' : 'DISPATCH SOS ALERT'}
            </button>
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {errorMsg}
            </div>
          )}
        </form>
      </section>

      {/* Lock Success Confirmation Banner */}
      {lockBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-5 py-3.5 shadow-sm">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-6 w-6 text-emerald-600" />
            <div>
              <p className="text-sm font-bold text-emerald-950">
                Part Locked &amp; Digital Gate Pass Issued:{' '}
                <span className="font-mono text-emerald-700">{lockBanner.lock.gate_pass_code}</span>
              </p>
              <p className="text-xs text-emerald-800">
                {lockBanner.partName} reserved at {lockBanner.providerName} for 45 mins •{' '}
                <span className="font-semibold">+{lockBanner.karma_awarded} Karma awarded</span>
                {lockBanner.lock.replenishment_status === 'AUTO_ORDERED_48H' &&
                  ' • 48-Hr Auto-Replenishment PO triggered'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onNavigateGatePass}
            className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-800"
          >
            Open Digital Gate Pass →
          </button>
        </div>
      )}

      {/* Workshop Dispatch Toast */}
      {workshopContacted && (
        <div className="flex items-center justify-between rounded-xl border border-violet-300 bg-violet-50 px-5 py-3 text-xs text-violet-900">
          <div className="flex items-center gap-2.5">
            <Wrench className="h-4 w-4 text-violet-700" />
            <span>
              <strong>Bridge-Fix Alert Sent</strong> to {workshopContacted.organization.name} (
              {workshopContacted.organization.contact_phone}) — ETA{' '}
              <strong>{workshopContacted.total_eta_mins} mins</strong> for:{' '}
              {workshopContacted.bridge_fix_capability}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setWorkshopContacted(null)}
            className="font-semibold text-violet-700 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Live Split Results View */}
      {activeSosResult && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* LEFT: Interactive Leaflet Map */}
          <div className="xl:col-span-6 flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-red-600" />
                  Live Cluster Radar — {activeSosResult.sos.part_query}
                </h3>
                <p className="text-xs text-slate-500">
                  {requester?.name} • {activeRadiusKm} km radius •{' '}
                  {activeSosResult.summary.fastest_eta_mins
                    ? `Fastest ETA: ${activeSosResult.summary.fastest_eta_mins} mins`
                    : 'Workshop / Dark Stock active'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleRefreshSos}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Sync
              </button>
            </div>

            <div className="relative h-[490px] w-full">
              <MapContainer center={mapCenter} zoom={12} className="h-full w-full">
                <MapAutoCenter center={mapCenter} radiusKm={activeRadiusKm} />
                <TileLayer
                  attribution="&copy; OpenStreetMap contributors"
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                {requester && (
                  <>
                    <Circle
                      center={[requester.lat, requester.lng]}
                      radius={activeRadiusKm * 1000}
                      pathOptions={{
                        color: '#dc2626',
                        fillColor: '#ef4444',
                        fillOpacity: 0.06,
                        weight: 1.5,
                        dashArray: '6 4',
                      }}
                    />
                    <Marker position={[requester.lat, requester.lng]} icon={MAP_ICONS.REQUESTER}>
                      <Popup>
                        <div className="text-xs space-y-1">
                          <div className="font-bold text-red-600">SOS REQUESTER (LINE DOWN)</div>
                          <div className="font-semibold text-slate-900">{requester.name}</div>
                          <div className="text-slate-600">{requester.address}</div>
                        </div>
                      </Popup>
                    </Marker>
                  </>
                )}

                {showLayer(1) &&
                  exactMatches.map((m) => (
                    <Marker
                      key={`ex-${m.inventory.id}`}
                      position={[m.organization.lat, m.organization.lng]}
                      icon={MAP_ICONS.EXACT}
                    >
                      <Popup>
                        <div className="text-xs space-y-1 min-w-[180px]">
                          <span className="inline-block rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                            LAYER 1 • EXACT MATCH
                          </span>
                          <div className="font-bold text-slate-900">{m.organization.name}</div>
                          <div className="text-slate-700">{m.inventory.part_name}</div>
                          <div className="font-semibold text-emerald-700">
                            ETA: {m.total_eta_mins} mins ({m.distance_km} km) • Qty: {m.inventory.quantity}
                          </div>
                        </div>
                      </Popup>
                    </Marker>
                  ))}

                {showLayer(2) &&
                  equivalentMatches.map((m) => (
                    <Marker
                      key={`eq-${m.inventory.id}`}
                      position={[m.organization.lat, m.organization.lng]}
                      icon={MAP_ICONS.EQUIVALENT}
                    >
                      <Popup>
                        <div className="text-xs space-y-1 min-w-[180px]">
                          <span className="inline-block rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-800">
                            LAYER 2 • {m.compatibility_score}% SPEC MATCH
                          </span>
                          <div className="font-bold text-slate-900">{m.organization.name}</div>
                          <div className="text-slate-700">{m.inventory.part_name}</div>
                          <div className="font-semibold text-blue-700">
                            ETA: {m.total_eta_mins} mins ({m.distance_km} km) • Qty: {m.inventory.quantity}
                          </div>
                        </div>
                      </Popup>
                    </Marker>
                  ))}

                {showLayer(3) &&
                  darkPings
                    .filter((p) => p.status !== 'NO_STOCK')
                    .map((p) => (
                      <Marker
                        key={`ds-${p.id}`}
                        position={[p.organization.lat, p.organization.lng]}
                        icon={
                          p.status === 'CONFIRMED_AVAILABLE'
                            ? MAP_ICONS.DARK_CONFIRMED
                            : MAP_ICONS.DARK_PENDING
                        }
                      >
                        <Popup>
                          <div className="text-xs space-y-1 min-w-[180px]">
                            <span
                              className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                p.status === 'CONFIRMED_AVAILABLE'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {p.status === 'CONFIRMED_AVAILABLE'
                                ? 'DARK STOCK CONFIRMED!'
                                : 'LAYER 3 • DARK STOCK PINGED'}
                            </span>
                            <div className="font-bold text-slate-900">{p.organization.name}</div>
                            <div className="text-slate-600">
                              ETA: {p.total_eta_mins} mins ({p.distance_km} km)
                            </div>
                            {p.confirmed_part_note && (
                              <div className="font-medium text-emerald-700">{p.confirmed_part_note}</div>
                            )}
                          </div>
                        </Popup>
                      </Marker>
                    ))}

                {showLayer(4) &&
                  workshops.map((w) => (
                    <Marker
                      key={`ws-${w.organization.id}`}
                      position={[w.organization.lat, w.organization.lng]}
                      icon={MAP_ICONS.WORKSHOP}
                    >
                      <Popup>
                        <div className="text-xs space-y-1 min-w-[180px]">
                          <span className="inline-block rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold text-violet-800">
                            LAYER 4 • BRIDGE-FIX WORKSHOP
                          </span>
                          <div className="font-bold text-slate-900">{w.organization.name}</div>
                          <div className="text-slate-600">{w.bridge_fix_capability}</div>
                          <div className="font-semibold text-violet-700">
                            ETA: {w.total_eta_mins} mins ({w.distance_km} km)
                          </div>
                        </div>
                      </Popup>
                    </Marker>
                  ))}
              </MapContainer>

              {/* Map Legend */}
              <div className="pointer-events-auto absolute bottom-3 left-3 z-[400] flex flex-wrap gap-2 rounded-lg border border-slate-200 bg-white/95 px-3 py-2 text-[11px] font-medium text-slate-700 shadow-md backdrop-blur">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-600" /> Requester
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Exact ({exactMatches.length})
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-blue-600" /> Equivalent ({equivalentMatches.length})
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Dark Stock ({darkPings.length})
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-violet-600" /> Bridge-Fix ({workshops.length})
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT: 4-Layer Ranked Match Cards */}
          <div className="xl:col-span-6 flex flex-col space-y-3">
            {/* Layer Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Filter className="h-3.5 w-3.5 text-slate-500" />
                <span>4-Layer Matches:</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'ALL', label: 'All Layers' },
                  { id: '1', label: `Exact (${exactMatches.length})` },
                  { id: '2', label: `Cross-Brand (${equivalentMatches.length})` },
                  { id: '3', label: `Dark Stock (${darkPings.length})` },
                  { id: '4', label: `Bridge-Fix (${workshops.length})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLayerFilter(tab.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                      layerFilter === tab.id
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-[490px] space-y-3 overflow-y-auto pr-1">
              {/* Confirmed Dark Stock Matches promoted to top! */}
              {showLayer(3) &&
                confirmedDarkMatches.map((ping) => (
                  <MatchCard
                    key={`confirmed-ds-${ping.id}`}
                    badgeText="DARK STOCK CONFIRMED LIVE"
                    badgeColor="bg-emerald-600 text-white"
                    borderColor="border-emerald-400 ring-2 ring-emerald-100"
                    title={ping.inventory.part_name}
                    subtitle={`${ping.organization.name} • ${ping.organization.cluster} • ${ping.confirmed_part_note}`}
                    etaMins={ping.total_eta_mins}
                    travelMins={ping.travel_mins}
                    responseMins={ping.response_mins}
                    distanceKm={ping.distance_km}
                    karmaScore={ping.organization.karma_score}
                    quantity={ping.inventory.quantity}
                    unitPrice={ping.inventory.unit_price}
                    compatText="Neighboring Store Cupboard Match"
                    onLockBuy={() => handleLockPart(ping, 'BUY')}
                    onBorrowRgp={() => handleLockPart(ping, 'BORROW_RGP')}
                    lockingKey={lockingKey}
                    inventoryId={ping.inventory.id}
                  />
                ))}

              {/* Layer 1: Exact Matches */}
              {showLayer(1) &&
                exactMatches.map((m) => (
                  <MatchCard
                    key={`card-ex-${m.inventory.id}`}
                    badgeText="LAYER 1 • 100% EXACT MATCH"
                    badgeColor="bg-emerald-100 text-emerald-800 border border-emerald-200"
                    borderColor="border-slate-200"
                    title={m.inventory.part_name}
                    subtitle={`${m.organization.name} (${m.organization.type}) • ${m.organization.cluster}`}
                    etaMins={m.total_eta_mins}
                    travelMins={m.travel_mins}
                    responseMins={m.response_mins}
                    distanceKm={m.distance_km}
                    karmaScore={m.organization.karma_score}
                    quantity={m.inventory.quantity}
                    unitPrice={m.inventory.unit_price}
                    compatText={m.compatibility_reason}
                    onLockBuy={() => handleLockPart(m, 'BUY')}
                    onBorrowRgp={() => handleLockPart(m, 'BORROW_RGP')}
                    lockingKey={lockingKey}
                    inventoryId={m.inventory.id}
                  />
                ))}

              {/* Layer 2: Cross-Brand Equivalents */}
              {showLayer(2) &&
                equivalentMatches.map((m) => (
                  <MatchCard
                    key={`card-eq-${m.inventory.id}`}
                    badgeText={`LAYER 2 • ${m.compatibility_score}% SPEC MATCH`}
                    badgeColor="bg-blue-100 text-blue-800 border border-blue-200"
                    borderColor="border-slate-200"
                    title={m.inventory.part_name}
                    subtitle={`${m.organization.name} (${m.organization.type}) • ${m.organization.cluster}`}
                    etaMins={m.total_eta_mins}
                    travelMins={m.travel_mins}
                    responseMins={m.response_mins}
                    distanceKm={m.distance_km}
                    karmaScore={m.organization.karma_score}
                    quantity={m.inventory.quantity}
                    unitPrice={m.inventory.unit_price}
                    compatText={m.compatibility_reason}
                    onLockBuy={() => handleLockPart(m, 'BUY')}
                    onBorrowRgp={() => handleLockPart(m, 'BORROW_RGP')}
                    lockingKey={lockingKey}
                    inventoryId={m.inventory.id}
                  />
                ))}

              {/* Layer 3: Pending / No-Stock Dark Stock Pings */}
              {showLayer(3) &&
                darkPings
                  .filter((p) => p.status !== 'CONFIRMED_AVAILABLE')
                  .map((ping) => (
                    <div
                      key={`card-ds-${ping.id}`}
                      className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                              ping.status === 'NO_STOCK'
                                ? 'bg-slate-200 text-slate-700'
                                : 'bg-amber-100 text-amber-800 border border-amber-300'
                            }`}
                          >
                            <Cpu className="h-3 w-3" />
                            LAYER 3 • DARK STOCK PING ({ping.status})
                          </span>
                          <h4 className="mt-1.5 text-sm font-bold text-slate-900">
                            {ping.organization.name}
                          </h4>
                          <p className="text-xs text-slate-600">
                            {ping.organization.cluster} • Runs{' '}
                            <span className="font-semibold">
                              {ping.matching_machines.join(', ') || ping.organization.machine_profiles.join(', ')}
                            </span>
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-bold text-slate-900">~{ping.total_eta_mins} mins</div>
                          <div className="text-[11px] text-slate-500">{ping.distance_km} km away</div>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-amber-200/60 pt-2.5">
                        <span className="text-xs text-amber-900">
                          {ping.status === 'PENDING'
                            ? 'WhatsApp/SMS ping sent to plant store manager...'
                            : 'Manager reported no spare available'}
                        </span>
                        {ping.status === 'PENDING' && (
                          <button
                            type="button"
                            onClick={onOpenPhoneDrawer}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
                          >
                            <Smartphone className="h-3.5 w-3.5" />
                            Reply in Phone Simulator →
                          </button>
                        )}
                      </div>
                    </div>
                  ))}

              {/* Layer 4: Bridge-Fix Workshops */}
              {showLayer(4) &&
                workshops.map((w) => (
                  <div
                    key={`card-ws-${w.organization.id}`}
                    className="rounded-xl border border-violet-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="inline-flex items-center gap-1 rounded-md border border-violet-200 bg-violet-100 px-2 py-0.5 text-[11px] font-bold text-violet-800">
                          <Wrench className="h-3 w-3" />
                          LAYER 4 • BRIDGE-FIX WORKSHOP FALLBACK
                        </span>
                        <h4 className="mt-1.5 text-sm font-bold text-slate-900">
                          {w.organization.name}
                        </h4>
                        <p className="text-xs text-slate-600">
                          {w.organization.cluster} • {w.bridge_fix_capability}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-base font-extrabold text-violet-700">
                          {w.total_eta_mins} mins
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {w.distance_km} km • Karma {w.organization.karma_score}
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        {w.organization.capabilities.slice(0, 3).map((cap) => (
                          <span
                            key={cap}
                            className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                          >
                            {cap}
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setWorkshopContacted(w)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-violet-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-violet-800"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        Dispatch 2-Hr Bridge Fix
                      </button>
                    </div>
                  </div>
                ))}

              {exactMatches.length === 0 &&
                equivalentMatches.length === 0 &&
                darkPings.length === 0 &&
                workshops.length === 0 && (
                  <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                    No matches found within {activeRadiusKm} km. Try expanding the search radius to{' '}
                    <strong>15 km</strong> or <strong>30 km</strong> to include MIHAN &amp; Butibori.
                  </div>
                )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MatchCard({
  badgeText,
  badgeColor,
  borderColor,
  title,
  subtitle,
  etaMins,
  travelMins,
  responseMins,
  distanceKm,
  karmaScore,
  quantity,
  unitPrice,
  compatText,
  onLockBuy,
  onBorrowRgp,
  lockingKey,
  inventoryId,
}) {
  const isBuying = lockingKey === `${inventoryId}-BUY`;
  const isBorrowing = lockingKey === `${inventoryId}-BORROW_RGP`;

  return (
    <div className={`rounded-xl border bg-white p-4 shadow-sm transition ${borderColor}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${badgeColor}`}>
              <Layers className="h-3 w-3" />
              {badgeText}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
              <ShieldCheck className="h-3 w-3 text-amber-500" />
              Karma {karmaScore}/100
            </span>
          </div>
          <h4 className="mt-1.5 text-sm font-bold text-slate-900">{title}</h4>
          <p className="text-xs text-slate-600">{subtitle}</p>
          <p className="mt-1 text-xs font-medium text-slate-500">{compatText}</p>
        </div>

        <div className="text-right shrink-0">
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-white">
            <Clock className="h-3.5 w-3.5 text-emerald-400" />
            <span className="text-sm font-extrabold">{etaMins} min</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {travelMins}m drive + {responseMins}m gate
          </div>
          <div className="mt-0.5 flex items-center justify-end gap-1 text-[11px] font-semibold text-slate-700">
            <Navigation className="h-3 w-3 text-slate-400" />
            {distanceKm} km
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <div className="flex items-center gap-3 text-xs">
          <span className="font-semibold text-emerald-700">{quantity} pcs available</span>
          <span className="text-slate-300">|</span>
          <span className="font-bold text-slate-800">₹{unitPrice?.toLocaleString('en-IN')}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isBuying || isBorrowing}
            onClick={onLockBuy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <Lock className="h-3.5 w-3.5 text-slate-600" />
            {isBuying ? 'Locking...' : 'Lock & Buy'}
          </button>
          <button
            type="button"
            disabled={isBuying || isBorrowing}
            onClick={onBorrowRgp}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
          >
            <Factory className="h-3.5 w-3.5" />
            {isBorrowing ? 'Issuing RGP...' : 'Borrow & Replace (Zero-Cash RGP)'}
          </button>
        </div>
      </div>
    </div>
  );
}
