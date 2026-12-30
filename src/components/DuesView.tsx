import { useState, type FormEvent } from 'react';
import { Check, Lock, Settings2 } from 'lucide-react';
import {
  formatPeriodLabel,
  formatRupiah,
  type BlockId,
  type CommunityConfig,
  type DueDoc,
  type FinanceEntryDoc,
  type PlotView,
} from '../types';
import type { SaveFinanceEntryInput } from '../services/firestoreService';
import { FinanceReportSection } from './FinanceReportSection';

interface DuesViewProps {
  plots: PlotView[];
  duesByPlot: Record<string, DueDoc>;
  financeEntries: FinanceEntryDoc[];
  savingFinance: boolean;
  period: string;
  onPeriodChange: (period: string) => void;
  config: CommunityConfig;
  isAdmin: boolean;
  busyKey: string | null;
  onSignIn: () => void;
  onToggleDue: (plot: PlotView, field: 'kasPaid' | 'sosialPaid') => Promise<void>;
  onSaveConfig: (payload: {
    name: string;
    kasMonthlyAmount: number;
    sosialMonthlyAmount: number;
  }) => Promise<void>;
  onSaveFinanceEntry: (input: SaveFinanceEntryInput) => Promise<void>;
  onImportFinanceEntries: (entries: Omit<SaveFinanceEntryInput, 'id' | 'isPersisted'>[]) => Promise<void>;
  onDeleteFinanceEntry: (id: string) => Promise<void>;
}

export function DuesView({
  plots,
  duesByPlot,
  financeEntries,
  savingFinance,
  period,
  onPeriodChange,
  config,
  isAdmin,
  busyKey,
  onSignIn,
  onToggleDue,
  onSaveConfig,
  onSaveFinanceEntry,
  onImportFinanceEntries,
  onDeleteFinanceEntry,
}: DuesViewProps) {
  const [blockFilter, setBlockFilter] = useState<'ALL' | BlockId>('ALL');
  const [editingRates, setEditingRates] = useState(false);
  const [kasInput, setKasInput] = useState(config.kasMonthlyAmount);
  const [sosialInput, setSosialInput] = useState(config.sosialMonthlyAmount);
  const [savingRates, setSavingRates] = useState(false);

  const residentialPlots = plots.filter((p) => p.status !== 'FASILITAS');
  const occupiedPlots = residentialPlots.filter((p) => p.status === 'TERISI');
  const visiblePlots = residentialPlots.filter(
    (p) => blockFilter === 'ALL' || p.block === blockFilter,
  );

  const kasPaidCount = occupiedPlots.filter((p) => duesByPlot[p.id]?.kasPaid).length;
  const sosialPaidCount = occupiedPlots.filter((p) => duesByPlot[p.id]?.sosialPaid).length;
  const kasCollected = occupiedPlots.reduce((sum, p) => {
    const due = duesByPlot[p.id];
    return sum + (due?.kasPaid ? due.kasAmount : 0);
  }, 0);
  const sosialCollected = occupiedPlots.reduce((sum, p) => {
    const due = duesByPlot[p.id];
    return sum + (due?.sosialPaid ? due.sosialAmount : 0);
  }, 0);
  const totalTarget =
    occupiedPlots.length * (config.kasMonthlyAmount + config.sosialMonthlyAmount);

  const handleSaveRates = async (e: FormEvent) => {
    e.preventDefault();
    setSavingRates(true);
    try {
      await onSaveConfig({
        name: config.name,
        kasMonthlyAmount: Math.max(0, Number(kasInput) || 0),
        sosialMonthlyAmount: Math.max(0, Number(sosialInput) || 0),
      });
      setEditingRates(false);
    } finally {
      setSavingRates(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Summary & Rate strip */}
      <div className="bg-[#06241b]/65 backdrop-blur-md border border-emerald-400/15 rounded-xl p-5 md:p-6 shadow-lg shadow-black/25">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-emerald-400/15">
          <div>
            <h2 className="text-base font-semibold text-white">
              Iuran Bulanan Warga
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Periode {formatPeriodLabel(period)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="month"
              value={period}
              onChange={(e) => {
                if (e.target.value) onPeriodChange(e.target.value);
              }}
              className="px-3 py-1.5 text-xs font-mono text-slate-100 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70 [color-scheme:dark]"
            />
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setKasInput(config.kasMonthlyAmount);
                  setSosialInput(config.sosialMonthlyAmount);
                  setEditingRates((prev) => !prev);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-100 bg-white/10 hover:bg-white/15 border border-white/10 rounded-lg transition-colors whitespace-nowrap"
              >
                <Settings2 className="w-3.5 h-3.5" />
                Ubah Tarif
              </button>
            )}
          </div>
        </div>

        {editingRates && isAdmin && (
          <form
            onSubmit={handleSaveRates}
            className="py-4 border-b border-emerald-400/15 flex flex-wrap items-end gap-3"
          >
            <div>
              <label className="block text-xs font-medium text-emerald-100/80 mb-1">
                KAS Wajib (Rp/bln)
              </label>
              <input
                type="number"
                min={0}
                step={500}
                value={kasInput}
                onChange={(e) => setKasInput(Number(e.target.value))}
                className="w-40 px-3 py-1.5 text-sm font-mono text-slate-100 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70 tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-emerald-100/80 mb-1">
                Dana Sosial (Rp/bln)
              </label>
              <input
                type="number"
                min={0}
                step={500}
                value={sosialInput}
                onChange={(e) => setSosialInput(Number(e.target.value))}
                className="w-40 px-3 py-1.5 text-sm font-mono text-slate-100 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70 tabular-nums"
              />
            </div>
            <button
              type="submit"
              disabled={savingRates}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors disabled:opacity-50"
            >
              {savingRates ? 'Menyimpan...' : 'Simpan Tarif'}
            </button>
            <button
              type="button"
              onClick={() => setEditingRates(false)}
              className="px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white"
            >
              Batal
            </button>
          </form>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-5">
          <div>
            <p className="text-xs text-slate-400">Tarif KAS Wajib</p>
            <p className="text-xl font-semibold font-mono text-white tabular-nums mt-1">
              {formatRupiah(config.kasMonthlyAmount)}
            </p>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">per kavling / bulan</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Tarif Dana Sosial</p>
            <p className="text-xl font-semibold font-mono text-white tabular-nums mt-1">
              {formatRupiah(config.sosialMonthlyAmount)}
            </p>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">per kavling / bulan</p>
          </div>
          {isAdmin ? (
            <>
              <div>
                <p className="text-xs text-slate-400">Terkumpul Bulan Ini</p>
                <p className="text-xl font-semibold font-mono text-emerald-300 tabular-nums mt-1">
                  {formatRupiah(kasCollected + sosialCollected)}
                </p>
                <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                  Target {formatRupiah(totalTarget)} ({occupiedPlots.length} terisi)
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Status Pelunasan</p>
                <p className="text-xl font-semibold font-mono text-white tabular-nums mt-1">
                  {kasPaidCount}/{occupiedPlots.length} <span className="text-xs font-sans font-normal text-slate-400">KAS</span>
                </p>
                <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                  {sosialPaidCount}/{occupiedPlots.length} Dana Sosial
                </p>
              </div>
            </>
          ) : (
            <div className="col-span-2 flex items-center gap-3 text-xs text-slate-300">
              <Lock className="w-4 h-4 text-emerald-300/70 shrink-0" />
              <p>
                Catatan pembayaran per kavling hanya dapat diakses Admin.{' '}
                <button
                  type="button"
                  onClick={onSignIn}
                  className="font-semibold text-emerald-300 hover:text-emerald-200 underline underline-offset-2"
                >
                  Masuk Admin
                </button>
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Rekap Laporan Keuangan (Pendapatan, Pengeluaran & Upload Excel) */}
      <FinanceReportSection
        entries={financeEntries}
        period={period}
        isAdmin={isAdmin}
        saving={savingFinance}
        onSaveEntry={onSaveFinanceEntry}
        onImportEntries={onImportFinanceEntries}
        onDeleteEntry={onDeleteFinanceEntry}
      />

      {/* Interactive Dues Ledger for Admin */}
      {isAdmin && (
        <div className="bg-[#06241b]/65 backdrop-blur-md border border-emerald-400/15 rounded-xl overflow-hidden shadow-lg shadow-black/25">
          <div className="px-4 md:px-6 py-3.5 border-b border-emerald-400/15 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-white">
              Rekap Pembayaran Kavling — {formatPeriodLabel(period)}
            </h3>
            <div className="flex items-center gap-1 p-1 bg-[#041610]/65 border border-emerald-400/15 rounded-lg">
              {(['ALL', 'M8', 'M7'] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBlockFilter(b)}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                    blockFilter === b
                      ? 'bg-emerald-500/25 text-emerald-100 border border-emerald-400/40 shadow-xs'
                      : 'text-slate-300 hover:text-white border border-transparent'
                  }`}
                >
                  {b === 'ALL' ? 'Semua' : b}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-emerald-400/15 text-xs font-semibold text-emerald-200/80 bg-[#041610]/45">
                  <th className="px-4 md:px-6 py-3">Kavling</th>
                  <th className="px-4 py-3">Kepala Keluarga</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-center">KAS Wajib</th>
                  <th className="px-4 md:px-6 py-3 text-center">Dana Sosial</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-400/10">
                {visiblePlots.map((plot) => {
                  const due = duesByPlot[plot.id];
                  const kasPaid = Boolean(due?.kasPaid);
                  const sosialPaid = Boolean(due?.sosialPaid);
                  const kasBusy = busyKey === `${plot.id}:kasPaid`;
                  const sosialBusy = busyKey === `${plot.id}:sosialPaid`;
                  return (
                    <tr key={plot.id} className="hover:bg-white/5 transition-colors">
                      <td className="px-4 md:px-6 py-2.5 font-mono text-xs font-semibold text-white tabular-nums whitespace-nowrap">
                        {plot.label}
                      </td>
                      <td className="px-4 py-2.5 text-slate-100 truncate max-w-[220px]">
                        {plot.resident?.headOfFamily || (
                          <span className="text-slate-400">Belum terdata</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-300 whitespace-nowrap">
                        {plot.status === 'TERISI' ? 'Terisi' : 'Kosong'}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <button
                          type="button"
                          disabled={kasBusy}
                          onClick={() => void onToggleDue(plot, 'kasPaid')}
                          className={`inline-flex items-center justify-center gap-1.5 min-w-[96px] px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors disabled:opacity-50 ${
                            kasPaid
                              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200 hover:bg-emerald-500/30'
                              : 'bg-white/5 border-white/15 text-slate-300 hover:border-emerald-300/40 hover:text-white'
                          }`}
                        >
                          {kasPaid && <Check className="w-3.5 h-3.5" />}
                          <span>{kasPaid ? 'Lunas' : 'Belum'}</span>
                        </button>
                      </td>
                      <td className="px-4 md:px-6 py-2.5 text-center">
                        <button
                          type="button"
                          disabled={sosialBusy}
                          onClick={() => void onToggleDue(plot, 'sosialPaid')}
                          className={`inline-flex items-center justify-center gap-1.5 min-w-[96px] px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors disabled:opacity-50 ${
                            sosialPaid
                              ? 'bg-sky-500/20 border-sky-400/50 text-sky-200 hover:bg-sky-500/30'
                              : 'bg-white/5 border-white/15 text-slate-300 hover:border-sky-300/40 hover:text-white'
                          }`}
                        >
                          {sosialPaid && <Check className="w-3.5 h-3.5" />}
                          <span>{sosialPaid ? 'Lunas' : 'Belum'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
