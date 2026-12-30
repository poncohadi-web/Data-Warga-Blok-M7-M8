import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  Trash2,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import {
  FIELD_LIMITS,
  formatEventDateLabel,
  formatPeriodLabel,
  formatRupiah,
  type FinanceEntryDoc,
  type FinanceEntryType,
} from '../types';
import type { SaveFinanceEntryInput } from '../services/firestoreService';
import {
  downloadFinanceTemplate,
  exportFinanceRecapExcel,
  parseFinanceExcelFile,
  type ExcelParseResult,
} from '../utils/financeExcel';

interface FinanceReportSectionProps {
  entries: FinanceEntryDoc[];
  period: string;
  isAdmin: boolean;
  saving: boolean;
  onSaveEntry: (input: SaveFinanceEntryInput) => Promise<void>;
  onImportEntries: (entries: Omit<SaveFinanceEntryInput, 'id' | 'isPersisted'>[]) => Promise<void>;
  onDeleteEntry: (id: string) => Promise<void>;
}

export function FinanceReportSection({
  entries,
  period,
  isAdmin,
  saving,
  onSaveEntry,
  onImportEntries,
  onDeleteEntry,
}: FinanceReportSectionProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [filterType, setFilterType] = useState<'ALL' | FinanceEntryType>('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<FinanceEntryDoc | null>(null);
  const [entryType, setEntryType] = useState<FinanceEntryType>('EXPENSE');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [entryDate, setEntryDate] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const [parsing, setParsing] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [preview, setPreview] = useState<ExcelParseResult | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const periodEntries = useMemo(
    () => entries.filter((e) => e.period === period),
    [entries, period],
  );

  const incomeEntries = useMemo(
    () => periodEntries.filter((e) => e.entryType === 'INCOME'),
    [periodEntries],
  );

  const expenseEntries = useMemo(
    () => periodEntries.filter((e) => e.entryType === 'EXPENSE'),
    [periodEntries],
  );

  const totalIncome = useMemo(
    () => incomeEntries.reduce((sum, e) => sum + e.amount, 0),
    [incomeEntries],
  );

  const totalExpense = useMemo(
    () => expenseEntries.reduce((sum, e) => sum + e.amount, 0),
    [expenseEntries],
  );

  const netBalance = totalIncome - totalExpense;

  const visibleEntries = useMemo(() => {
    if (filterType === 'ALL') return periodEntries;
    return periodEntries.filter((e) => e.entryType === filterType);
  }, [periodEntries, filterType]);

  const previewTotals = useMemo(() => {
    if (!preview) return { income: 0, expense: 0, net: 0 };
    const income = preview.rows
      .filter((r) => r.entryType === 'INCOME')
      .reduce((sum, r) => sum + r.amount, 0);
    const expense = preview.rows
      .filter((r) => r.entryType === 'EXPENSE')
      .reduce((sum, r) => sum + r.amount, 0);
    return { income, expense, net: income - expense };
  }, [preview]);

  const openCreate = (defaultType: FinanceEntryType) => {
    setEditing(null);
    setEntryType(defaultType);
    setTitle('');
    setCategory(defaultType === 'INCOME' ? 'Iuran' : 'Operasional');
    setAmountInput('');
    setEntryDate(`${period}-01`);
    setNotes('');
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (item: FinanceEntryDoc) => {
    setEditing(item);
    setEntryType(item.entryType);
    setTitle(item.title);
    setCategory(item.category);
    setAmountInput(String(item.amount));
    setEntryDate(item.entryDate);
    setNotes(item.notes);
    setFormError('');
    setFormOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const parsedAmount = Number(String(amountInput).replace(/[^\d]/g, '')) || 0;
    if (!title.trim()) {
      setFormError('Nama item wajib diisi.');
      return;
    }
    if (parsedAmount <= 0) {
      setFormError('Nominal rupiah harus lebih dari 0.');
      return;
    }
    const targetPeriod = entryDate && /^\d{4}-\d{2}-\d{2}$/.test(entryDate)
      ? entryDate.slice(0, 7)
      : period;
    try {
      await onSaveEntry({
        id: editing?.id,
        period: targetPeriod,
        entryType,
        title: title.trim(),
        category: category.trim(),
        amount: Math.min(parsedAmount, FIELD_LIMITS.financeMaxAmount),
        entryDate: entryDate.trim(),
        notes: notes.trim(),
        isPersisted: Boolean(editing),
      });
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan item keuangan.');
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError('');
    setPreview(null);
    setParsing(true);
    try {
      const result = await parseFinanceExcelFile(file, period);
      if (result.rows.length === 0) {
        setUploadError('Tidak ada baris transaksi valid yang ditemukan di file Excel.');
      } else {
        setPreview(result);
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Gagal membaca file Excel. Pastikan format .xlsx, .xls, atau .csv.',
      );
    } finally {
      setParsing(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!preview || preview.rows.length === 0) return;
    try {
      await onImportEntries(
        preview.rows.map((r) => ({
          period: r.period,
          entryType: r.entryType,
          title: r.title,
          category: r.category,
          amount: r.amount,
          entryDate: r.entryDate,
          notes: r.notes,
        })),
      );
      setPreview(null);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal menyimpan data Excel ke database.');
    }
  };

  return (
    <div className="bg-[#06241b]/65 backdrop-blur-md border border-emerald-400/15 rounded-xl overflow-hidden shadow-lg shadow-black/25">
      {/* Header & Excel action bar */}
      <div className="px-4 md:px-6 py-4 border-b border-emerald-400/15 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm md:text-base font-semibold text-white">
            Rekap Laporan Keuangan — {formatPeriodLabel(period)}
          </h3>
          <p className="text-xs text-slate-300 mt-0.5">
            Rincian jumlah pendapatan, item pengeluaran, dan saldo bersih kas warga
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {periodEntries.length > 0 && (
            <button
              type="button"
              onClick={() => exportFinanceRecapExcel(period, periodEntries)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-100 bg-white/10 hover:bg-white/15 border border-white/10 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export Excel
            </button>
          )}

          {isAdmin && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={(e) => void handleFileChange(e)}
                className="hidden"
                aria-label="Upload database Excel laporan keuangan"
              />
              <button
                type="button"
                onClick={() => downloadFinanceTemplate(period)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-200 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-colors whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-300" />
                Template Excel
              </button>
              <button
                type="button"
                disabled={parsing || saving}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" />
                {parsing ? 'Membaca...' : 'Upload Excel'}
              </button>
              <button
                type="button"
                onClick={() => openCreate('EXPENSE')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Item
              </button>
            </>
          )}
        </div>
      </div>

      {/* KPI Summary: Jumlah Pendapatan, Total Pengeluaran, Saldo Bersih */}
      <div className="px-4 md:px-6 py-4 border-b border-emerald-400/15 grid grid-cols-1 sm:grid-cols-3 gap-4 bg-[#041610]/35">
        <div className="rounded-lg bg-emerald-500/10 border border-emerald-400/25 px-4 py-3">
          <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-200/85">
            <ArrowUpRight className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
            <span>Jumlah Pendapatan</span>
          </p>
          <p className="text-lg md:text-xl font-semibold font-mono text-emerald-300 tabular-nums mt-1">
            {formatRupiah(totalIncome)}
          </p>
          <p className="text-[11px] text-slate-300 mt-0.5 tabular-nums">
            {incomeEntries.length} item pemasukan
          </p>
        </div>

        <div className="rounded-lg bg-rose-500/10 border border-rose-400/25 px-4 py-3">
          <p className="flex items-center gap-1.5 text-xs font-medium text-rose-200/85">
            <ArrowDownRight className="w-3.5 h-3.5 text-rose-300 shrink-0" />
            <span>Item Pengeluaran</span>
          </p>
          <p className="text-lg md:text-xl font-semibold font-mono text-rose-300 tabular-nums mt-1">
            {formatRupiah(totalExpense)}
          </p>
          <p className="text-[11px] text-slate-300 mt-0.5 tabular-nums">
            {expenseEntries.length} item pengeluaran
          </p>
        </div>

        <div className="rounded-lg bg-sky-500/10 border border-sky-400/25 px-4 py-3">
          <p className="flex items-center gap-1.5 text-xs font-medium text-sky-200/85">
            <Wallet className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <span>Saldo Bersih</span>
          </p>
          <p
            className={`text-lg md:text-xl font-semibold font-mono tabular-nums mt-1 ${
              netBalance >= 0 ? 'text-white' : 'text-amber-300'
            }`}
          >
            {formatRupiah(netBalance)}
          </p>
          <p className="text-[11px] text-slate-300 mt-0.5">
            Pendapatan dikurangi pengeluaran
          </p>
        </div>
      </div>

      {/* Upload Error Alert */}
      {uploadError && (
        <div className="mx-4 md:mx-6 mt-4 flex items-start justify-between gap-3 text-xs text-red-200 bg-red-500/15 border border-red-400/30 rounded-lg px-3.5 py-2.5">
          <span>{uploadError}</span>
          <button
            type="button"
            onClick={() => setUploadError('')}
            aria-label="Tutup pesan error"
            className="text-red-200/80 hover:text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Excel Import Preview Panel */}
      {isAdmin && preview && (
        <div className="mx-4 md:mx-6 mt-4 rounded-xl bg-[#041610]/85 border border-amber-400/35 overflow-hidden">
          <div className="px-4 py-3 border-b border-amber-400/20 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-amber-200">
                Pratinjau Upload Excel (Sheet: {preview.sheetName})
              </p>
              <p className="text-[11px] text-slate-300 mt-0.5 tabular-nums">
                {preview.rows.length} baris siap disimpan · Pendapatan{' '}
                <span className="text-emerald-300 font-medium">{formatRupiah(previewTotals.income)}</span> ·
                Pengeluaran{' '}
                <span className="text-rose-300 font-medium">{formatRupiah(previewTotals.expense)}</span>
                {preview.skippedRows.length > 0 && ` · ${preview.skippedRows.length} baris dilewati`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleConfirmImport()}
                className="px-3.5 py-1.5 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg disabled:opacity-50"
              >
                {saving ? 'Menyimpan...' : `Simpan ${preview.rows.length} Baris`}
              </button>
            </div>
          </div>

          <div className="max-h-56 overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-[#06241b] text-emerald-200/80 border-b border-emerald-400/15">
                <tr>
                  <th className="px-3 py-2">Periode</th>
                  <th className="px-3 py-2">Tanggal</th>
                  <th className="px-3 py-2">Jenis</th>
                  <th className="px-3 py-2">Item</th>
                  <th className="px-3 py-2">Kategori</th>
                  <th className="px-3 py-2 text-right">Jumlah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-400/10">
                {preview.rows.map((r) => (
                  <tr key={r.tempKey}>
                    <td className="px-3 py-1.5 font-mono text-slate-300 whitespace-nowrap">{r.period}</td>
                    <td className="px-3 py-1.5 text-slate-300 whitespace-nowrap">{r.entryDate || '-'}</td>
                    <td className="px-3 py-1.5 whitespace-nowrap">
                      <span
                        className={`text-[11px] font-semibold ${
                          r.entryType === 'INCOME' ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {r.entryType === 'INCOME' ? 'Pendapatan' : 'Pengeluaran'}
                      </span>
                    </td>
                    <td className="px-3 py-1.5 text-white max-w-[240px] truncate">{r.title}</td>
                    <td className="px-3 py-1.5 text-slate-300">{r.category || '-'}</td>
                    <td className="px-3 py-1.5 font-mono text-right text-slate-100 tabular-nums whitespace-nowrap">
                      {formatRupiah(r.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Inline Admin Add / Edit Form */}
      {isAdmin && formOpen && (
        <form
          onSubmit={handleSubmit}
          className="mx-4 md:mx-6 mt-4 p-4 rounded-xl bg-[#041610]/70 border border-emerald-400/20 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-white">
              {editing ? 'Edit Item Keuangan' : 'Tambah Item Pendapatan / Pengeluaran'}
            </h4>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <p className="text-xs text-red-200 bg-red-500/15 border border-red-400/30 rounded-lg px-3 py-2">
              {formError}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-emerald-100/80 mb-1">Jenis</label>
              <select
                value={entryType}
                onChange={(e) => setEntryType(e.target.value as FinanceEntryType)}
                className="w-full px-3 py-2 text-sm text-slate-100 bg-[#06241b] border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
              >
                <option value="INCOME" className="bg-[#06241b]">Pendapatan</option>
                <option value="EXPENSE" className="bg-[#06241b]">Pengeluaran</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-emerald-100/80 mb-1">Tanggal</label>
              <input
                type="date"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="w-full px-3 py-2 text-sm text-slate-100 bg-[#06241b] border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70 [color-scheme:dark]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-emerald-100/80 mb-1">Kategori</label>
              <input
                type="text"
                value={category}
                maxLength={FIELD_LIMITS.financeCategoryMax}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Iuran / Kebersihan / Listrik"
                className="w-full px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 bg-[#06241b] border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-emerald-100/80 mb-1">Nominal (Rp)</label>
              <input
                type="number"
                min={0}
                step={500}
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="50000"
                className="w-full px-3 py-2 text-sm font-mono text-slate-100 placeholder:text-slate-400 bg-[#06241b] border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70 tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-emerald-100/80 mb-1">
                Nama Item / Uraian
              </label>
              <input
                type="text"
                value={title}
                maxLength={FIELD_LIMITS.financeTitleMax}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={entryType === 'INCOME' ? 'Contoh: Iuran Kas Bulan Ini' : 'Contoh: Beli Lampu Jalan Blok M7'}
                className="w-full px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 bg-[#06241b] border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-emerald-100/80 mb-1">
                Catatan (opsional)
              </label>
              <input
                type="text"
                value={notes}
                maxLength={FIELD_LIMITS.financeNotesMax}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Nomor nota atau keterangan tambahan"
                className="w-full px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 bg-[#06241b] border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-3.5 py-1.5 text-xs font-semibold text-emerald-100 bg-white/10 hover:bg-white/15 border border-white/10 rounded-lg"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg disabled:opacity-50"
            >
              {saving ? 'Menyimpan...' : 'Simpan Item'}
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="px-4 md:px-6 py-3 mt-2 border-b border-emerald-400/10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 p-1 bg-[#041610]/65 border border-emerald-400/15 rounded-lg">
          {([
            { id: 'ALL', label: `Semua (${periodEntries.length})` },
            { id: 'INCOME', label: `Pendapatan (${incomeEntries.length})` },
            { id: 'EXPENSE', label: `Pengeluaran (${expenseEntries.length})` },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id)}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                filterType === tab.id
                  ? 'bg-emerald-500/25 text-emerald-100 border border-emerald-400/40'
                  : 'text-slate-300 hover:text-white border border-transparent'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {isAdmin && (
          <p className="text-[11px] text-slate-400">
            Mendukung file .xlsx, .xls, dan .csv
          </p>
        )}
      </div>

      {/* Financial Items Table */}
      <div className="overflow-x-auto">
        {visibleEntries.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Belum ada catatan {filterType === 'INCOME' ? 'pendapatan' : filterType === 'EXPENSE' ? 'pengeluaran' : 'laporan keuangan'} untuk periode {formatPeriodLabel(period)}.
            {isAdmin && ' Klik "Upload Excel" atau "Tambah Item" untuk mulai mencatat.'}
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-emerald-400/15 text-xs font-semibold text-emerald-200/80 bg-[#041610]/45">
                <th className="px-4 md:px-6 py-3">Tanggal</th>
                <th className="px-4 py-3">Jenis</th>
                <th className="px-4 py-3">Item / Uraian</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3 text-right">Jumlah</th>
                {isAdmin && <th className="px-4 md:px-6 py-3 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-400/10">
              {visibleEntries.map((item) => {
                const isIncome = item.entryType === 'INCOME';
                return (
                  <tr key={item.id} className="hover:bg-white/5 transition-colors">
                    <td className="px-4 md:px-6 py-2.5 text-xs text-slate-300 whitespace-nowrap">
                      {item.entryDate ? formatEventDateLabel(item.entryDate) : formatPeriodLabel(item.period)}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          isIncome ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {isIncome ? (
                          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <ArrowDownRight className="w-3.5 h-3.5 shrink-0" />
                        )}
                        {isIncome ? 'Pendapatan' : 'Pengeluaran'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 min-w-[200px]">
                      <p className="text-sm text-white font-medium">{item.title}</p>
                      {item.notes && (
                        <p className="text-xs text-slate-400 mt-0.5">{item.notes}</p>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-300 whitespace-nowrap">
                      {item.category || '-'}
                    </td>
                    <td
                      className={`px-4 py-2.5 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${
                        isIncome ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {isIncome ? '+' : '-'} {formatRupiah(item.amount)}
                    </td>
                    {isAdmin && (
                      <td className="px-4 md:px-6 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            aria-label={`Edit ${item.title}`}
                            className="p-1.5 text-emerald-200 hover:bg-white/10 rounded-lg transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {confirmDeleteId === item.id ? (
                            <>
                              <button
                                type="button"
                                onClick={async () => {
                                  await onDeleteEntry(item.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2 py-1 text-[11px] font-semibold text-white bg-red-600 hover:bg-red-500 rounded"
                              >
                                Hapus
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-1.5 py-1 text-[11px] text-slate-300 hover:text-white"
                              >
                                Batal
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              aria-label={`Hapus ${item.title}`}
                              className="p-1.5 text-red-300 hover:bg-red-500/20 rounded-lg transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
