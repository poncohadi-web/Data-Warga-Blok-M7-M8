import { useMemo, useState } from 'react';
import { Download, Edit3, Lock, MessageCircle, Plus, Search } from 'lucide-react';
import {
  buildWhatsAppUrl,
  type BlockId,
  type PlotStatus,
  type PlotView,
} from '../types';

interface DirectoryViewProps {
  plots: PlotView[];
  isAdmin: boolean;
  onSignIn: () => void;
  onEditPlot: (plot: PlotView) => void;
  onAddPlot: () => void;
}

export function DirectoryView({
  plots,
  isAdmin,
  onSignIn,
  onEditPlot,
  onAddPlot,
}: DirectoryViewProps) {
  const [search, setSearch] = useState('');
  const [block, setBlock] = useState<'ALL' | BlockId>('ALL');
  const [status, setStatus] = useState<'ALL' | PlotStatus>('ALL');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plots.filter((p) => {
      if (block !== 'ALL' && p.block !== block) return false;
      if (status !== 'ALL' && p.status !== status) return false;
      if (!q) return true;
      return (
        p.label.toLowerCase().includes(q) ||
        p.plotNumber.toLowerCase().includes(q) ||
        (p.resident?.headOfFamily ?? '').toLowerCase().includes(q) ||
        (p.resident?.phone ?? '').toLowerCase().includes(q) ||
        (p.resident?.notes ?? '').toLowerCase().includes(q)
      );
    });
  }, [plots, search, block, status]);

  const handleExportCsv = () => {
    const header = ['Blok', 'Nomor', 'Label', 'Status', 'Penghuni', 'Nama KK', 'WhatsApp', 'Catatan'];
    const rows = filtered.map((p) => [
      p.block,
      p.plotNumber,
      p.label,
      p.status,
      String(p.occupantCount),
      p.resident?.headOfFamily ?? '',
      p.resident?.phone ?? '',
      (p.resident?.notes ?? '').replace(/[\r\n]+/g, ' '),
    ]);
    const csv = [header, ...rows]
      .map((line) => line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'data-warga-m7-m8.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!isAdmin) {
    return (
      <div className="bg-white/60 backdrop-blur-md border border-white/70 rounded-xl p-10 text-center max-w-xl mx-auto shadow-xs">
        <Lock className="w-8 h-8 text-slate-400 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-slate-900">Direktori Data Warga Terlindungi</h2>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed">
          Untuk menjaga privasi warga, daftar lengkap nama kepala keluarga, nomor WhatsApp, dan catatan hunian hanya dapat dilihat oleh Admin RT yang terverifikasi.
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
        >
          Masuk dengan Akun Admin
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white/60 backdrop-blur-md border border-white/70 rounded-xl overflow-hidden shadow-xs">
      <div className="px-4 md:px-6 py-4 border-b border-emerald-900/10 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Daftar Warga &amp; Kavling</h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            Menampilkan {filtered.length} dari {plots.length} entri
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Unduh CSV
          </button>
          <button
            type="button"
            onClick={onAddPlot}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Kavling
          </button>
        </div>
      </div>

      <div className="px-4 md:px-6 py-3 border-b border-emerald-900/10 bg-white/30 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama KK, nomor rumah, no. HP..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
        <select
          value={block}
          onChange={(e) => setBlock(e.target.value as 'ALL' | BlockId)}
          className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
        >
          <option value="ALL">Semua Blok</option>
          <option value="M8">Blok M8</option>
          <option value="M7">Blok M7</option>
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as 'ALL' | PlotStatus)}
          className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
        >
          <option value="ALL">Semua Status</option>
          <option value="TERISI">Terisi</option>
          <option value="KOSONG">Kosong</option>
          <option value="FASILITAS">Fasilitas</option>
        </select>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50/40">
              <th className="px-4 md:px-6 py-3">Kavling</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Kepala Keluarga</th>
              <th className="px-4 py-3 text-right">Penghuni</th>
              <th className="px-4 py-3">No. WhatsApp</th>
              <th className="px-4 md:px-6 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-10 text-center text-sm text-slate-500">
                  Tidak ada kavling yang sesuai dengan pencarian.
                </td>
              </tr>
            ) : (
              filtered.map((plot) => {
                const waUrl = plot.resident?.phone
                  ? buildWhatsAppUrl(plot.resident.phone, plot.label)
                  : null;
                return (
                  <tr key={plot.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 md:px-6 py-3 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap tabular-nums">
                      {plot.label}
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      <span
                        className={
                          plot.status === 'TERISI'
                            ? 'text-emerald-700 font-medium'
                            : plot.status === 'FASILITAS'
                              ? 'text-sky-700 font-medium'
                              : 'text-slate-500'
                        }
                      >
                        {plot.status === 'TERISI'
                          ? 'Terisi'
                          : plot.status === 'FASILITAS'
                            ? 'Fasilitas'
                            : 'Kosong'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-800 max-w-[240px] truncate">
                      {plot.status === 'FASILITAS'
                        ? plot.label
                        : plot.resident?.headOfFamily || <span className="text-slate-400">Belum terdata</span>}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {plot.status === 'TERISI' ? plot.occupantCount : '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                      {plot.resident?.phone || '—'}
                    </td>
                    <td className="px-4 md:px-6 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`WhatsApp ${plot.label}`}
                            className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => onEditPlot(plot)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
