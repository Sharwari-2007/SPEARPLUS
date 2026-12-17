import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileCheck2,
  MapPin,
  PackageCheck,
  Phone,
  Printer,
  RefreshCw,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { api } from '../api.js';

function QrVisual({ code }) {
  // Deterministic 9x9 QR-style matrix generated from gate pass code string
  const size = 9;
  const seed = (code || 'RGP-MIDC').split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const cells = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inCorner =
        (r < 3 && c < 3) || (r < 3 && c >= size - 3) || (r >= size - 3 && c < 3);
      const isBorder =
        r === 0 || c === 0 || r === 2 || c === 2 || r === size - 1 || c === size - 1;
      const hash = ((seed * (r + 3) + c * 17 + r * c * 7) % 11) > 4;
      const filled = inCorner ? isBorder || (r === 1 && c === 1) || (r === 1 && c === size - 2) || (r === size - 2 && c === 1) : hash;
      cells.push({ r, c, filled });
    }
  }
  return (
    <svg viewBox="0 0 90 90" className="h-24 w-24 rounded-lg border border-slate-200 bg-white p-1.5">
      {cells.map((cell) =>
        cell.filled ? (
          <rect
            key={`${cell.r}-${cell.c}`}
            x={cell.c * 10}
            y={cell.r * 10}
            width="9"
            height="9"
            rx="1.5"
            fill="#0f172a"
          />
        ) : null
      )}
    </svg>
  );
}

function formatCountdown(expiresAtIso, nowMs) {
  const diffMs = new Date(expiresAtIso).getTime() - nowMs;
  if (diffMs <= 0) return '00:00 (EXPIRED)';
  const totalSec = Math.floor(diffMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function GatePassTracker({ onLocksChanged }) {
  const [locks, setLocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState(Date.now());
  const [updatingId, setUpdatingId] = useState(null);

  const loadLocks = async () => {
    setLoading(true);
    try {
      const data = await api.getLocks();
      setLocks(data);
    } catch (err) {
      console.error('Failed to fetch locks', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLocks();
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleVerifyPickup = async (lockId) => {
    setUpdatingId(lockId);
    try {
      await api.updateLockStatus(lockId, 'PICKED_UP');
      await loadLocks();
      onLocksChanged?.();
    } catch (err) {
      console.error('Failed to update lock status', err);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm no-print">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Active Gate Passes &amp; Zero-Cash RGP Tracker
          </h2>
          <p className="text-xs text-slate-500">
            45-minute exclusive part locks, security gate verification QR passes, and 48-hour
            automated vendor replenishment
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Active Passes
          </button>
          <button
            type="button"
            onClick={loadLocks}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {loading && locks.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading active Gate Passes...
        </div>
      ) : locks.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No locked parts or RGP passes yet. Dispatch an SOS and lock a part to generate a Digital
          Gate Pass.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {locks.map((lock) => {
            const isActive = lock.status === 'ACTIVE' && new Date(lock.expires_at).getTime() > nowMs;
            const isPickedUp = lock.status === 'PICKED_UP';
            const isBorrow = lock.mode === 'BORROW_RGP';
            const countdown = formatCountdown(lock.expires_at, nowMs);

            return (
              <div
                key={lock.id}
                className={`rounded-xl border bg-white shadow-sm overflow-hidden ${
                  isActive
                    ? 'border-emerald-300'
                    : isPickedUp
                    ? 'border-slate-300'
                    : 'border-red-200 opacity-85'
                }`}
              >
                {/* RGP Header Strip */}
                <div
                  className={`flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-white ${
                    isActive
                      ? 'bg-slate-900'
                      : isPickedUp
                      ? 'bg-emerald-800'
                      : 'bg-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <FileCheck2 className="h-4 w-4 text-emerald-400" />
                    <span className="font-mono text-sm font-bold tracking-wide">
                      {lock.gate_pass_code}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                        isBorrow
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                          : 'bg-blue-500/20 text-blue-300 border border-blue-400/30'
                      }`}
                    >
                      {isBorrow ? 'Zero-Cash RGP Borrow' : 'Direct Lock & Buy'}
                    </span>
                  </div>

                  {isActive ? (
                    <div className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 px-2.5 py-1 text-xs font-extrabold text-slate-950">
                      <Clock className="h-3.5 w-3.5" />
                      Lock Expires: {countdown}
                    </div>
                  ) : isPickedUp ? (
                    <div className="inline-flex items-center gap-1 rounded-md bg-emerald-500/20 px-2.5 py-1 text-xs font-bold text-emerald-200">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      GATE CLEARED / PICKED UP
                    </div>
                  ) : (
                    <div className="rounded-md bg-red-500/20 px-2.5 py-1 text-xs font-bold text-red-200">
                      LOCK EXPIRED
                    </div>
                  )}
                </div>

                {/* Printable Gate Pass Body */}
                <div className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Reserved Spare Part
                      </div>
                      <h3 className="text-base font-bold text-slate-900">
                        {lock.part_label || lock.part_query}
                      </h3>
                      <p className="text-xs text-slate-600">
                        SOS Query: <span className="font-medium">{lock.part_query}</span> • Qty:{' '}
                        <strong>1 pc</strong> • Ref Value:{' '}
                        <strong>₹{(lock.unit_price || 0).toLocaleString('en-IN')}</strong>
                      </p>

                      <div className="pt-2 space-y-1 text-xs">
                        <div className="flex items-start gap-1.5 text-slate-700">
                          <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-emerald-600" />
                          <div>
                            <span className="font-bold">Pickup Gate:</span> {lock.provider_name} (
                            {lock.provider_cluster})
                            <div className="text-slate-500">{lock.provider_address}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-700">
                          <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span>
                            Store Gate Contact: <strong>{lock.provider_phone}</strong>
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-700">
                          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                          <span>
                            Receiver: <strong>{lock.requester_name}</strong> ({lock.requester_cluster})
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-center shrink-0">
                      <QrVisual code={lock.gate_pass_code} />
                      <span className="mt-1 font-mono text-[10px] font-semibold text-slate-500">
                        GATE SCAN TOKEN
                      </span>
                    </div>
                  </div>

                  {/* 48-Hour Auto-Replenishment Tracker */}
                  {isBorrow && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3">
                      <div className="flex items-center justify-between text-xs font-bold text-emerald-900">
                        <span className="flex items-center gap-1.5">
                          <Truck className="h-4 w-4 text-emerald-700" />
                          48-Hour Auto-Replenishment Tracker
                        </span>
                        <span className="rounded bg-emerald-200/70 px-2 py-0.5 text-[10px] text-emerald-900">
                          {lock.replenishment_status}
                        </span>
                      </div>
                      <div className="mt-2.5 grid grid-cols-3 gap-2 text-[11px]">
                        <div className="rounded bg-white p-2 border border-emerald-200">
                          <div className="font-bold text-emerald-700">1. PO Auto-Triggered</div>
                          <div className="text-slate-500">Supplier notified at lock</div>
                        </div>
                        <div className="rounded bg-white p-2 border border-emerald-200">
                          <div className="font-bold text-emerald-800">2. Vendor Dispatch</div>
                          <div className="text-slate-500">ETA &lt; 24–48 hrs</div>
                        </div>
                        <div className="rounded bg-white/70 p-2 border border-slate-200">
                          <div className="font-semibold text-slate-600">3. Lender Restocked</div>
                          <div className="text-slate-500">Closes RGP ledger</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Security Verification Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 no-print">
                    <span className="text-xs text-slate-500">
                      Security Gate Status:{' '}
                      <strong className={isPickedUp ? 'text-emerald-700' : 'text-amber-700'}>
                        {isPickedUp
                          ? 'Verified & Handed Over to Runner'
                          : isActive
                          ? 'Awaiting Runner at Security Gate'
                          : 'Expired'}
                      </strong>
                    </span>

                    {isActive && (
                      <button
                        type="button"
                        disabled={updatingId === lock.id}
                        onClick={() => handleVerifyPickup(lock.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <PackageCheck className="h-3.5 w-3.5" />
                        {updatingId === lock.id ? 'Verifying...' : 'Verify Security Gate Pickup'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
