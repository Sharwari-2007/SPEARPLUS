import React, { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import {
  Activity,
  Award,
  Clock,
  Layers,
  Network,
  ShieldCheck,
  TrendingDown,
} from 'lucide-react';
import { api } from '../api.js';
import { MAP_ICONS } from './mapIcons.js';

function ClusterMapAdjuster({ phase }) {
  const map = useMap();
  useEffect(() => {
    if (phase === 1 || phase === 2) {
      map.setView([21.1215, 78.989], 13, { animate: true });
    } else {
      map.setView([21.035, 79.008], 10, { animate: true });
    }
  }, [phase, map]);
  return null;
}

export default function ClusterScaleKarma() {
  const [stats, setStats] = useState(null);
  const [selectedPhase, setSelectedPhase] = useState(3);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .getClusterStats()
      .then((data) => {
        if (active) setStats(data);
      })
      .catch((err) => console.error('Failed to fetch cluster stats', err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const currentPhaseInfo = useMemo(() => {
    if (!stats?.phases) return null;
    return stats.phases.find((p) => p.phase === selectedPhase) || stats.phases[2];
  }, [stats, selectedPhase]);

  const visibleOrgs = useMemo(() => {
    if (!stats?.organizations) return [];
    return stats.organizations.filter((o) => o.rollout_phase <= selectedPhase);
  }, [stats, selectedPhase]);

  if (loading && !stats) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        Loading Nagpur Industrial Belt telemetry...
      </div>
    );
  }

  const metrics = stats?.metrics || {};
  const leaderboard = stats?.leaderboard || [];

  return (
    <div className="space-y-5">
      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard
          label="Connected Industrial Nodes"
          value={metrics.total_organizations || 0}
          sub="Hingna • MIHAN • Butibori"
          icon={Network}
          accent="text-slate-900 bg-slate-100"
        />
        <KpiCard
          label="Indexed Live Spare SKUs"
          value={`${metrics.total_skus || 0} (${metrics.total_units || 0} pcs)`}
          sub="4-Category Cross-Brand Mesh"
          icon={Layers}
          accent="text-blue-700 bg-blue-100"
        />
        <KpiCard
          label="Active RGP & Part Locks"
          value={metrics.active_locks || 0}
          sub={`${metrics.rgp_borrows || 0} Zero-Cash RGP Borrows`}
          icon={ShieldCheck}
          accent="text-emerald-700 bg-emerald-100"
        />
        <KpiCard
          label="Phase Downtime Reduction"
          value={`${currentPhaseInfo?.downtime_reduction_pct || 95}%`}
          sub={`${currentPhaseInfo?.avg_downtime_before_mins || 240}m → ${
            currentPhaseInfo?.avg_downtime_after_mins || 11
          }m avg recovery`}
          icon={TrendingDown}
          accent="text-amber-700 bg-amber-100"
        />
      </div>

      {/* Interactive 3-Phase Rollout Simulator */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Activity className="h-4 w-4 text-emerald-600" />
            3-Phase Nagpur Cluster Rollout Simulator
          </h2>
          <p className="text-xs text-slate-500">
            Toggle rollout phases to simulate how adding dealers, workshops, and MIHAN/Butibori
            corridors collapses line-down recovery time
          </p>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            {(stats?.phases || []).map((p) => {
              const active = selectedPhase === p.phase;
              return (
                <button
                  key={p.phase}
                  type="button"
                  onClick={() => setSelectedPhase(p.phase)}
                  className={`rounded-xl border p-3.5 text-left transition ${
                    active
                      ? 'border-slate-900 bg-slate-900 text-white shadow-md'
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                        active ? 'bg-emerald-500 text-slate-950' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      Phase {p.phase}
                    </span>
                    <span
                      className={`text-xs font-extrabold ${
                        active ? 'text-emerald-400' : 'text-emerald-700'
                      }`}
                    >
                      -{p.downtime_reduction_pct}% Downtime
                    </span>
                  </div>
                  <div className="mt-2 text-xs font-bold">{p.title.replace(/^Phase \d+:\s*/, '')}</div>
                  <div className={`mt-1 text-[11px] ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                    {p.subtitle}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 h-[360px]">
            <MapContainer center={[21.035, 79.008]} zoom={10} className="h-full w-full">
              <ClusterMapAdjuster phase={selectedPhase} />
              <TileLayer
                attribution="&copy; OpenStreetMap contributors"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {/* Hingna Core Ring */}
              <Circle
                center={[21.1215, 78.989]}
                radius={3200}
                pathOptions={{ color: '#0f172a', fillOpacity: 0.05, weight: 1.5 }}
              />
              {selectedPhase >= 3 && (
                <>
                  <Circle
                    center={[21.058, 79.038]}
                    radius={3200}
                    pathOptions={{ color: '#2563eb', fillOpacity: 0.05, weight: 1.5 }}
                  />
                  <Circle
                    center={[20.936, 78.994]}
                    radius={3600}
                    pathOptions={{ color: '#059669', fillOpacity: 0.05, weight: 1.5 }}
                  />
                </>
              )}

              {visibleOrgs.map((org) => {
                const icon =
                  org.type === 'FACTORY'
                    ? MAP_ICONS.FACTORY
                    : org.type === 'DEALER'
                    ? MAP_ICONS.DEALER
                    : MAP_ICONS.WORKSHOP;
                return (
                  <Marker key={org.id} position={[org.lat, org.lng]} icon={icon}>
                    <Popup>
                      <div className="text-xs space-y-1">
                        <div className="font-bold text-slate-900">{org.name}</div>
                        <div className="text-slate-600">
                          {org.type} • {org.cluster}
                        </div>
                        <div className="font-semibold text-emerald-700">
                          Karma: {org.karma_score}/100 • Avg Gate: {org.avg_response_mins}m
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>
          </div>

          <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-slate-100 p-5 flex flex-col justify-between bg-slate-50/50">
            <div className="space-y-4">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Simulated Phase {selectedPhase} Impact
              </div>
              <h3 className="text-lg font-extrabold text-slate-900">{currentPhaseInfo?.title}</h3>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
                  <span className="text-slate-600">Active Nodes on Mesh</span>
                  <span className="font-bold text-slate-900">{visibleOrgs.length} organizations</span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
                  <span className="text-slate-600">Traditional Spare Sourcing</span>
                  <span className="font-bold text-red-600">
                    {currentPhaseInfo?.avg_downtime_before_mins} mins (4 hrs)
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs">
                  <span className="text-emerald-900 font-medium">SparePulse Median Recovery</span>
                  <span className="font-extrabold text-emerald-700 flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {currentPhaseInfo?.avg_downtime_after_mins} mins
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-3 text-[11px] font-medium text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-900" /> Factory (F)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-600" /> Dealer (D)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-violet-600" /> Workshop (W)
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Mutual-Aid Karma Leaderboard */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-500" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Mutual-Aid Karma Leaderboard &amp; Priority Routing
              </h3>
              <p className="text-xs text-slate-500">
                Lending spares awards +10 Karma and unlocks Apex &lt;5m emergency dispatch priority
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-2.5">Rank</th>
                <th className="px-4 py-2.5">Organization</th>
                <th className="px-4 py-2.5">Type</th>
                <th className="px-4 py-2.5">Cluster</th>
                <th className="px-4 py-2.5">Karma Score</th>
                <th className="px-4 py-2.5">Parts Shared</th>
                <th className="px-4 py-2.5">Avg Gate Time</th>
                <th className="px-4 py-2.5">Routing Tier</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leaderboard.map((org) => (
                <tr key={org.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-bold text-slate-500">#{org.rank}</td>
                  <td className="px-4 py-2.5 font-bold text-slate-900">{org.name}</td>
                  <td className="px-4 py-2.5">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                      {org.type}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-slate-600">{org.cluster}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${org.karma_score}%` }}
                        />
                      </div>
                      <span className="font-bold text-slate-900">{org.karma_score}</span>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-emerald-700">
                    {org.parts_shared}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600">{org.avg_response_mins} mins</td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        org.karma_score >= 90
                          ? 'bg-emerald-100 text-emerald-800'
                          : org.karma_score >= 80
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {org.priority_tier}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function KpiCard({ label, value, sub, icon: Icon, accent }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-500">{label}</span>
        <span className={`rounded-lg p-2 ${accent}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-2 text-xl font-extrabold text-slate-900">{value}</div>
      <div className="mt-0.5 text-[11px] text-slate-500">{sub}</div>
    </div>
  );
}
