import { useEffect, useState, type FormEvent } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  FIELD_LIMITS,
  PLOT_NUMBER_PATTERN,
  type BlockId,
  type PlotStatus,
  type PlotView,
} from '../types';

interface PlotEditorModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialPlot: PlotView | null;
  defaultBlock: BlockId;
  nextSortOrder: number;
  saving: boolean;
  onClose: () => void;
  onSave: (data: {
    id: string;
    block: BlockId;
    plotNumber: string;
    label: string;
    status: PlotStatus;
    occupantCount: number;
    sortOrder: number;
    headOfFamily: string;
    phone: string;
    notes: string;
    plotExists: boolean;
    residentExists: boolean;
  }) => Promise<void>;
  onDelete: (plot: PlotView) => Promise<void>;
}

export function PlotEditorModal({
  open,
  mode,
  initialPlot,
  defaultBlock,
  nextSortOrder,
  saving,
  onClose,
  onSave,
  onDelete,
}: PlotEditorModalProps) {
  const [block, setBlock] = useState<BlockId>(defaultBlock);
  const [plotNumber, setPlotNumber] = useState('');
  const [label, setLabel] = useState('');
  const [status, setStatus] = useState<PlotStatus>('TERISI');
  const [occupantCount, setOccupantCount] = useState(1);
  const [headOfFamily, setHeadOfFamily] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setConfirmDelete(false);
    if (mode === 'edit' && initialPlot) {
      setBlock(initialPlot.block);
      setPlotNumber(initialPlot.plotNumber);
      setLabel(initialPlot.label);
      setStatus(initialPlot.status);
      setOccupantCount(initialPlot.occupantCount || (initialPlot.status === 'TERISI' ? 1 : 0));
      setHeadOfFamily(initialPlot.resident?.headOfFamily ?? '');
      setPhone(initialPlot.resident?.phone ?? '');
      setNotes(initialPlot.resident?.notes ?? '');
    } else {
      setBlock(defaultBlock);
      setPlotNumber('');
      setLabel('');
      setStatus('TERISI');
      setOccupantCount(1);
      setHeadOfFamily('');
      setPhone('');
      setNotes('');
    }
  }, [open, mode, initialPlot, defaultBlock]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanNumber = plotNumber.trim().toUpperCase();
    if (!cleanNumber || !PLOT_NUMBER_PATTERN.test(cleanNumber)) {
      setError('Nomor rumah wajib diisi (huruf, angka, atau tanda hubung saja).');
      return;
    }

    const id = mode === 'edit' && initialPlot ? initialPlot.id : `${block}-${cleanNumber}`;
    const finalLabel = label.trim() || (status === 'FASILITAS' ? cleanNumber : `${block}-${cleanNumber}`);

    try {
      await onSave({
        id,
        block,
        plotNumber: cleanNumber,
        label: finalLabel,
        status,
        occupantCount: status === 'TERISI' ? Math.max(0, Math.min(FIELD_LIMITS.maxOccupants, Number(occupantCount) || 0)) : 0,
        sortOrder: mode === 'edit' && initialPlot ? initialPlot.sortOrder : nextSortOrder,
        headOfFamily: status === 'FASILITAS' ? '' : headOfFamily.trim(),
        phone: status === 'FASILITAS' ? '' : phone.trim(),
        notes: status === 'FASILITAS' ? '' : notes.trim(),
        plotExists: mode === 'edit' ? Boolean(initialPlot?.isPersisted) : false,
        residentExists: mode === 'edit' ? Boolean(initialPlot?.resident?.ownerId) : false,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan data kavling.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="plot-modal-title"
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-[#06241b]/95 backdrop-blur-md border border-emerald-400/20 rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl shadow-black/50">
        <div className="px-6 py-4 border-b border-emerald-400/15 flex items-center justify-between gap-4">
          <h2 id="plot-modal-title" className="text-base font-semibold text-white">
            {mode === 'edit' ? `Edit Kavling ${initialPlot?.label ?? ''}` : 'Tambah Kavling Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="text-slate-400 hover:text-white p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="text-xs text-red-200 bg-red-500/15 border border-red-400/30 rounded-lg px-3.5 py-2.5">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-emerald-100/80 mb-1">Blok</label>
              <select
                value={block}
                disabled={mode === 'edit'}
                onChange={(e) => setBlock(e.target.value as BlockId)}
                className="w-full px-3 py-2 text-sm text-slate-100 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70 disabled:bg-white/5 disabled:text-slate-400"
              >
                <option value="M8" className="bg-[#06241b] text-slate-100">Blok M8</option>
                <option value="M7" className="bg-[#06241b] text-slate-100">Blok M7</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-emerald-100/80 mb-1">Nomor Rumah / Kode</label>
              <input
                type="text"
                value={plotNumber}
                maxLength={FIELD_LIMITS.plotNumberMax}
                disabled={mode === 'edit'}
                onChange={(e) => setPlotNumber(e.target.value)}
                placeholder="Contoh: 15"
                className="w-full px-3 py-2 text-sm font-mono text-slate-100 placeholder:text-slate-400 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70 disabled:bg-white/5 disabled:text-slate-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-emerald-100/80 mb-1">Status Hunian</label>
              <select
                value={status}
                onChange={(e) => {
                  const next = e.target.value as PlotStatus;
                  setStatus(next);
                  if (next === 'TERISI' && occupantCount === 0) setOccupantCount(1);
                }}
                className="w-full px-3 py-2 text-sm text-slate-100 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
              >
                <option value="TERISI" className="bg-[#06241b] text-slate-100">Terisi</option>
                <option value="KOSONG" className="bg-[#06241b] text-slate-100">Kosong</option>
                <option value="FASILITAS" className="bg-[#06241b] text-slate-100">Fasilitas / Pompa Air</option>
              </select>
            </div>

            {status === 'TERISI' ? (
              <div>
                <label className="block text-xs font-medium text-emerald-100/80 mb-1">Jumlah Penghuni</label>
                <input
                  type="number"
                  min={0}
                  max={FIELD_LIMITS.maxOccupants}
                  value={occupantCount}
                  onChange={(e) => setOccupantCount(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono text-slate-100 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70 tabular-nums"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-emerald-100/80 mb-1">Label Tampilan</label>
                <input
                  type="text"
                  value={label}
                  maxLength={FIELD_LIMITS.labelMax}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder={status === 'FASILITAS' ? 'Pusat Pompa Air' : `${block}-${plotNumber || '01'}`}
                  className="w-full px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
                />
              </div>
            )}
          </div>

          {status !== 'FASILITAS' && (
            <>
              <div>
                <label className="block text-xs font-medium text-emerald-100/80 mb-1">Nama Kepala Keluarga (KK)</label>
                <input
                  type="text"
                  value={headOfFamily}
                  maxLength={FIELD_LIMITS.headOfFamilyMax}
                  onChange={(e) => setHeadOfFamily(e.target.value)}
                  placeholder="Contoh: Nama lengkap KK"
                  className="w-full px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-emerald-100/80 mb-1">Nomor WhatsApp / HP</label>
                <input
                  type="tel"
                  value={phone}
                  maxLength={FIELD_LIMITS.phoneMax}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Contoh: 081234567890"
                  className="w-full px-3 py-2 text-sm font-mono text-slate-100 placeholder:text-slate-400 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70 tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-emerald-100/80 mb-1">Catatan (opsional)</label>
                <textarea
                  rows={2}
                  value={notes}
                  maxLength={FIELD_LIMITS.notesMax}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Status kontrak, kepemilikan, atau catatan penting lain"
                  className="w-full px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70 resize-none"
                />
              </div>
            </>
          )}

          <div className="pt-3 border-t border-emerald-400/15 flex items-center justify-between gap-3">
            {mode === 'edit' && initialPlot?.isPersisted ? (
              confirmDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      await onDelete(initialPlot);
                      onClose();
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-500 rounded-lg"
                  >
                    Ya, Hapus
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-red-300 hover:text-red-200"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus Kavling
                </button>
              )
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="px-4 py-2 text-xs font-semibold text-emerald-100 bg-white/10 hover:bg-white/15 border border-white/10 rounded-lg transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors disabled:opacity-50"
              >
                {saving ? 'Menyimpan...' : 'Simpan Data'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
