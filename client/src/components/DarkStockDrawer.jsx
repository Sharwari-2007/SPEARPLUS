import React, { useEffect, useState } from 'react';
import { Check, MessageSquare, PhoneCall, Smartphone, X } from 'lucide-react';
import { api } from '../api.js';

export default function DarkStockDrawer({ open, onClose, activeSosId, onPingResponded }) {
  const [pings, setPings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submittingId, setSubmittingId] = useState(null);
  const [customNotes, setCustomNotes] = useState({});

  const loadPings = async () => {
    setLoading(true);
    try {
      const data = await api.getPings(activeSosId || undefined);
      setPings(data);
    } catch (err) {
      console.error('Failed to load pings', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadPings();
    }
  }, [open, activeSosId]);

  const handleRespond = async (ping, response) => {
    setSubmittingId(ping.id);
    try {
      const res = await api.respondToPing(ping.id, {
        response,
        part_note:
          customNotes[ping.id] ||
          `1 spare ${ping.part_query} found in ${ping.target_org_name} maintenance cupboard`,
        quantity: 1,
      });
      await loadPings();
      onPingResponded?.(res.sos);
    } catch (err) {
      console.error('Failed to respond to ping', err);
    } finally {
      setSubmittingId(null);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[1000] flex justify-end bg-slate-950/40 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-md flex-col bg-slate-900 text-slate-100 shadow-2xl">
        {/* Phone Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Dark Stock WhatsApp/SMS Simulator</h3>
              <p className="text-[11px] text-slate-400">
                Neighboring Factory Store Manager&apos;s Phone
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Simulated WhatsApp Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-950/60">
          <div className="rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-2 text-[11px] text-slate-400">
            Passive pings are auto-sent to nearby factories with matching machine profiles even if
            their digital inventory wasn&apos;t uploaded. Tap{' '}
            <strong className="text-emerald-400">Yes, I have 1 spare</strong> to update the live SOS
            map instantly.
          </div>

          {loading && pings.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">Loading incoming alerts...</div>
          ) : pings.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No Dark Stock pings yet. Dispatch an SOS alert first!
            </div>
          ) : (
            pings.map((ping) => {
              const isPending = ping.status === 'PENDING';
              const isConfirmed = ping.status === 'CONFIRMED_AVAILABLE';
              return (
                <div
                  key={ping.id}
                  className={`rounded-xl border p-3.5 transition ${
                    isPending
                      ? 'border-amber-500/50 bg-slate-900'
                      : isConfirmed
                      ? 'border-emerald-500/50 bg-emerald-950/30'
                      : 'border-slate-800 bg-slate-900/50 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-amber-400 flex items-center gap-1">
                      <MessageSquare className="h-3 w-3" />
                      TO: {ping.target_org_name}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        isPending
                          ? 'bg-amber-500/20 text-amber-300'
                          : isConfirmed
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-700 text-slate-300'
                      }`}
                    >
                      {ping.status}
                    </span>
                  </div>

                  <div className="mt-2 rounded-lg bg-slate-800/80 p-2.5 text-xs text-slate-200 leading-relaxed">
                    <span className="font-bold text-red-400">[SparePulse SOS]</span>{' '}
                    <strong>{ping.requester_name}</strong> ({ping.requester_cluster}) has a{' '}
                    <span className="font-semibold text-white">{ping.urgency}</span> line-down for{' '}
                    <span className="font-bold text-amber-300">{ping.part_query}</span>. Your plant
                    runs {ping.target_machines.slice(0, 2).join(' & ')}. Got an emergency spare in
                    your store cupboard? (+10 Karma)
                  </div>

                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <PhoneCall className="h-3 w-3" />
                      {ping.target_phone}
                    </span>
                    <span>{ping.target_cluster}</span>
                  </div>

                  {isPending && (
                    <div className="mt-3 space-y-2">
                      <input
                        type="text"
                        value={customNotes[ping.id] || ''}
                        onChange={(e) =>
                          setCustomNotes((prev) => ({ ...prev, [ping.id]: e.target.value }))
                        }
                        placeholder="Optional store note (e.g., 1 pc in Rack B2)"
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={submittingId === ping.id}
                          onClick={() => handleRespond(ping, 'CONFIRMED_AVAILABLE')}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Yes, I have 1 spare
                        </button>
                        <button
                          type="button"
                          disabled={submittingId === ping.id}
                          onClick={() => handleRespond(ping, 'NO_STOCK')}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-slate-700 disabled:opacity-50"
                        >
                          No Stock
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
