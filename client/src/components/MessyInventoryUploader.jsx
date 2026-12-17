import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Database,
  FileSpreadsheet,
  Sparkles,
  Upload,
} from 'lucide-react';
import { api } from '../api.js';

const SAMPLE_REGISTER_NOTES = `skf 6205 bearing - 4 pcs
omron 24v proxy sensor 2 nos
fenner b52 belt 3
rexroth 4we6 valve qty 1
fag 6308 bearing - 5 units`;

export default function MessyInventoryUploader({ organizations }) {
  const [selectedOrgId, setSelectedOrgId] = useState('');
  const [rawText, setRawText] = useState('');
  const [csvFile, setCsvFile] = useState(null);
  const [previewItems, setPreviewItems] = useState([]);
  const [inventoryList, setInventoryList] = useState([]);

  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!selectedOrgId && organizations.length > 0) {
      setSelectedOrgId(String(organizations[0].id));
    }
  }, [organizations, selectedOrgId]);

  const loadInventory = async (orgId) => {
    try {
      const data = await api.getInventory(orgId ? { org_id: orgId } : {});
      setInventoryList(data);
    } catch (err) {
      console.error('Failed to load inventory', err);
    }
  };

  useEffect(() => {
    if (selectedOrgId) {
      loadInventory(selectedOrgId);
    }
  }, [selectedOrgId]);

  const handleLoadSample = () => {
    setCsvFile(null);
    setRawText(SAMPLE_REGISTER_NOTES);
    setStatusMsg('');
    setErrorMsg('');
  };

  const handlePreviewParse = async () => {
    setErrorMsg('');
    setStatusMsg('');
    if (!csvFile && !rawText.trim()) {
      setErrorMsg('Paste messy register notes or choose a CSV file first.');
      return;
    }

    setParsing(true);
    try {
      let res;
      if (csvFile) {
        const fd = new FormData();
        fd.append('file', csvFile);
        fd.append('orgId', selectedOrgId);
        fd.append('previewOnly', 'true');
        res = await api.messyImportFile(fd);
      } else {
        res = await api.messyImportJson({
          rawText,
          orgId: Number(selectedOrgId),
          previewOnly: true,
        });
      }
      setPreviewItems(res.items || []);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setParsing(false);
    }
  };

  const handleSaveToDb = async () => {
    setErrorMsg('');
    setStatusMsg('');
    setSaving(true);
    try {
      let res;
      if (csvFile) {
        const fd = new FormData();
        fd.append('file', csvFile);
        fd.append('orgId', selectedOrgId);
        fd.append('previewOnly', 'false');
        res = await api.messyImportFile(fd);
      } else {
        res = await api.messyImportJson({
          rawText,
          orgId: Number(selectedOrgId),
          previewOnly: false,
        });
      }
      setStatusMsg(
        `Saved ${res.imported_count} structured spare part(s) to ${res.organization.name} in SQLite!`
      );
      setPreviewItems([]);
      setRawText('');
      setCsvFile(null);
      await loadInventory(selectedOrgId);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
              <FileSpreadsheet className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Messy-Data Inventory Uploader (Zero-ERP Onboarding)
              </h2>
              <p className="text-xs text-slate-500">
                Convert handwritten store registers, WhatsApp lists, or unformatted CSVs into
                searchable equivalent-grouped spares
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLoadSample}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
          >
            <ClipboardList className="h-3.5 w-3.5 text-amber-600" />
            Load Sample Handwritten Notes
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Target Organization Store
                </label>
                <select
                  value={selectedOrgId}
                  onChange={(e) => setSelectedOrgId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                >
                  {organizations.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name} ({org.cluster})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Option A: Upload CSV File
                </label>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-slate-400 hover:bg-slate-100">
                  <Upload className="h-6 w-6 text-slate-400 mb-2" />
                  <span className="text-xs font-semibold text-slate-700">
                    {csvFile ? csvFile.name : 'Click to select .csv register export'}
                  </span>
                  <span className="mt-1 text-[11px] text-slate-500">
                    Supports messy or headered CSV columns
                  </span>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      setCsvFile(f);
                      if (f) setRawText('');
                    }}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="lg:col-span-8 flex flex-col">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Option B: Paste Unstructured WhatsApp / Paper Register Notes
              </label>
              <textarea
                rows={7}
                value={rawText}
                onChange={(e) => {
                  setRawText(e.target.value);
                  if (e.target.value) setCsvFile(null);
                }}
                placeholder="e.g., skf 6205 bearing - 4 pcs, 24v proxy sensor 2 nos, fenner b52 belt 3"
                className="w-full flex-1 rounded-xl border border-slate-300 p-3 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
              <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={parsing}
                  onClick={handlePreviewParse}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                  {parsing ? 'Parsing...' : 'Parse & Preview Structured Parts'}
                </button>
              </div>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          {statusMsg && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              {statusMsg}
            </div>
          )}
        </div>
      </section>

      {/* Preview Table */}
      {previewItems.length > 0 && (
        <section className="rounded-xl border border-amber-300 bg-white shadow-sm overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-5 py-3">
            <div>
              <h3 className="text-sm font-bold text-amber-950">
                Parsed Preview ({previewItems.length} Items Ready to Import)
              </h3>
              <p className="text-xs text-amber-800">
                Auto-tagged with Brands, Categories &amp; Cross-Brand Equivalent Groups
              </p>
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveToDb}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
            >
              <Database className="h-3.5 w-3.5" />
              {saving ? 'Saving to SQLite...' : 'Save to SQLite Inventory'}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase text-[11px]">
                <tr>
                  <th className="px-4 py-2.5">Part Number</th>
                  <th className="px-4 py-2.5">Structured Part Name</th>
                  <th className="px-4 py-2.5">Category</th>
                  <th className="px-4 py-2.5">Brand</th>
                  <th className="px-4 py-2.5">Equivalent Group</th>
                  <th className="px-4 py-2.5">Qty</th>
                  <th className="px-4 py-2.5">Est. Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {previewItems.map((item, idx) => (
                  <tr key={`${item.part_number}-${idx}`} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-mono font-bold text-slate-900">
                      {item.part_number}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-slate-900">{item.part_name}</td>
                    <td className="px-4 py-2.5">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                        {item.category}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-slate-700">{item.brand}</td>
                    <td className="px-4 py-2.5 font-mono text-blue-700">{item.equivalent_group}</td>
                    <td className="px-4 py-2.5 font-bold text-emerald-700">{item.quantity}</td>
                    <td className="px-4 py-2.5">₹{item.unit_price}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Live SQLite Inventory Table for Selected Org */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-3.5 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Live SQLite Stock Ledger ({inventoryList.length} SKUs)
          </h3>
        </div>
        <div className="overflow-x-auto max-h-[360px]">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-slate-50 text-slate-600 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-2.5">Part #</th>
                <th className="px-4 py-2.5">Part Name</th>
                <th className="px-4 py-2.5">Category</th>
                <th className="px-4 py-2.5">Brand</th>
                <th className="px-4 py-2.5">Equiv. Group</th>
                <th className="px-4 py-2.5">Qty</th>
                <th className="px-4 py-2.5">Unit Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {inventoryList.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-mono font-semibold text-slate-800">
                    {item.part_number}
                  </td>
                  <td className="px-4 py-2.5 font-medium text-slate-900">{item.part_name}</td>
                  <td className="px-4 py-2.5">{item.category}</td>
                  <td className="px-4 py-2.5">{item.brand}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-blue-700">
                    {item.equivalent_group}
                  </td>
                  <td className="px-4 py-2.5 font-bold text-emerald-700">{item.quantity}</td>
                  <td className="px-4 py-2.5">₹{item.unit_price?.toLocaleString('en-IN')}</td>
                </tr>
              ))}
              {inventoryList.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No parts listed for this organization yet. Use the uploader above to add stock!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
