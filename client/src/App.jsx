import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  FileCheck2,
  FileSpreadsheet,
  Menu,
  Radio,
  Smartphone,
  X,
} from 'lucide-react';
import { api } from './api.js';
import EmergencySOSDispatch from './components/EmergencySOSDispatch.jsx';
import GatePassTracker from './components/GatePassTracker.jsx';
import MessyInventoryUploader from './components/MessyInventoryUploader.jsx';
import ClusterScaleKarma from './components/ClusterScaleKarma.jsx';
import DarkStockDrawer from './components/DarkStockDrawer.jsx';

const NAV_ITEMS = [
  { id: 'sos', label: 'Emergency SOS Dispatch', icon: Radio },
  { id: 'rgp', label: 'Active Gate Passes & RGP', icon: FileCheck2 },
  { id: 'messy', label: 'Messy-Data Inventory', icon: FileSpreadsheet },
  { id: 'cluster', label: 'Cluster Scale & Karma', icon: Award },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('sos');
  const [organizations, setOrganizations] = useState([]);
  const [activeSosResult, setActiveSosResult] = useState(null);
  const [activeLocksCount, setActiveLocksCount] = useState(0);
  const [phoneDrawerOpen, setPhoneDrawerOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [apiError, setApiError] = useState('');

  const refreshCounts = async () => {
    try {
      const locks = await api.getLocks();
      setActiveLocksCount(locks.filter((l) => l.status === 'ACTIVE').length);
    } catch (err) {
      console.error('Failed to refresh lock count', err);
    }
  };

  useEffect(() => {
    let mounted = true;
    async function bootstrap() {
      try {
        const [orgs, sosList, locks] = await Promise.all([
          api.getOrganizations(),
          api.listSos(),
          api.getLocks(),
        ]);
        if (!mounted) return;
        setOrganizations(orgs);
        setActiveLocksCount(locks.filter((l) => l.status === 'ACTIVE').length);

        if (sosList.length > 0) {
          const latest = await api.getSos(sosList[0].id);
          if (mounted) setActiveSosResult(latest);
        } else if (orgs.length > 0) {
          const firstFactory = orgs.find((o) => o.type === 'FACTORY') || orgs[0];
          const initial = await api.createSos({
            requester_org_id: firstFactory.id,
            part_query: 'SKF 6205 Bearing',
            category: 'Bearing',
            radius_km: 15,
            urgency: 'CRITICAL',
          });
          if (mounted) setActiveSosResult(initial);
        }
      } catch (err) {
        if (mounted) setApiError(err.message || 'Unable to connect to SparePulse backend API');
      }
    }
    bootstrap();
    return () => {
      mounted = false;
    };
  }, []);

  const pendingPingsCount =
    activeSosResult?.dark_stock_pings?.filter((p) => p.status === 'PENDING').length || 0;

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Dark Slate Sidebar (#0F172A) */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[#0F172A] text-slate-100 transition-transform lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-600 text-white shadow-md">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight text-white">SparePulse</div>
              <div className="text-[10px] font-semibold uppercase tracking-widest text-emerald-400">
                Nagpur Industrial SOS
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-4 py-3 border-b border-slate-800/80">
          <div className="rounded-lg bg-slate-800/70 px-3 py-2 text-[11px] text-slate-300">
            <div className="flex items-center gap-1.5 font-semibold text-white">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Cluster Mesh Online
            </div>
            <div className="mt-0.5 text-slate-400">Hingna MIDC • MIHAN • Butibori</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-xs font-semibold transition ${
                  active
                    ? 'bg-red-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </span>
                {item.id === 'rgp' && activeLocksCount > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      active ? 'bg-white text-red-700' : 'bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    {activeLocksCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-4 space-y-2.5">
          <button
            type="button"
            onClick={() => setPhoneDrawerOpen(true)}
            className="flex w-full items-center justify-between rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-xs font-bold text-amber-300 transition hover:bg-amber-500/20"
          >
            <span className="flex items-center gap-2">
              <Smartphone className="h-4 w-4" />
              Dark Stock Phone
            </span>
            {pendingPingsCount > 0 && (
              <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                {pendingPingsCount}
              </span>
            )}
          </button>
          <div className="text-[10px] text-slate-500 text-center">
            Target SLA: Line-Down Recovery &lt; 30 mins
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-sm font-bold text-slate-900">
                {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </h1>
              <p className="text-[11px] text-slate-500">
                Hyperlocal Industrial Mutual-Aid &amp; Emergency Spares Network
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {activeSosResult?.sos && (
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-[11px] font-bold text-red-700">
                <span className="h-2 w-2 rounded-full bg-red-600 animate-pulse" />
                Active SOS #{activeSosResult.sos.id}: {activeSosResult.sos.part_query}
              </span>
            )}
            <button
              type="button"
              onClick={() => setPhoneDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Smartphone className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden sm:inline">Ping Simulator</span>
              {pendingPingsCount > 0 && (
                <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                  {pendingPingsCount}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">
          {apiError && (
            <div className="mb-4 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
              API Connection Warning: {apiError}. Ensure the Express server is running on port 5000.
            </div>
          )}

          {activeTab === 'sos' && (
            <EmergencySOSDispatch
              organizations={organizations}
              activeSosResult={activeSosResult}
              onSosLoaded={setActiveSosResult}
              onLockSuccess={refreshCounts}
              onOpenPhoneDrawer={() => setPhoneDrawerOpen(true)}
              onNavigateGatePass={() => setActiveTab('rgp')}
            />
          )}

          {activeTab === 'rgp' && <GatePassTracker onLocksChanged={refreshCounts} />}

          {activeTab === 'messy' && <MessyInventoryUploader organizations={organizations} />}

          {activeTab === 'cluster' && <ClusterScaleKarma />}
        </main>
      </div>

      {/* Live Dark Stock Ping Simulator Drawer */}
      <DarkStockDrawer
        open={phoneDrawerOpen}
        onClose={() => setPhoneDrawerOpen(false)}
        activeSosId={activeSosResult?.sos?.id}
        onPingResponded={(updatedSos) => {
          if (updatedSos) {
            setActiveSosResult(updatedSos);
          }
        }}
      />
    </div>
  );
}
