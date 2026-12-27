import { useMemo, useState, type FormEvent } from 'react';
import {
  Download,
  Edit3,
  Lock,
  MessageCircle,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  EMAIL_ID_PATTERN,
  buildWhatsAppUrl,
  isDesignatedAdminPlot,
  type AdminEmailDoc,
  type BlockId,
  type PlotStatus,
  type PlotView,
} from '../types';

interface DirectoryViewProps {
  plots: PlotView[];
  adminEmails: AdminEmailDoc[];
  isAdmin: boolean;
  onSignIn: () => void;
  onEditPlot: (plot: PlotView) => void;
  onAddPlot: () => void;
  onAddAdminEmail: (payload: {
    email: string;
    displayName: string;
    plotId: string;
  }) => Promise<void>;
  onDeleteAdminEmail: (email: string) => Promise<void>;
}

export function DirectoryView({
  plots,
  adminEmails,
  isAdmin,
  onSignIn,
  onEditPlot,
  onAddPlot,
  onAddAdminEmail,
  onDeleteAdminEmail,
}: DirectoryViewProps) {
  const [search, setSearch] = useState('');
  const [block, setBlock] = useState<'ALL' | BlockId>('ALL');
  const [status, setStatus] = useState<'ALL' | PlotStatus>('ALL');

  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [newAdminPlotId, setNewAdminPlotId] = useState('M8-14');
  const [newAdminName, setNewAdminName] = useState('Arif Pratama P.');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [adminBusy, setAdminBusy] = useState(false);
  const [adminError, setAdminError] = useState('');

  const arifEntry = adminEmails.find((a) => a.plotId === 'M8-14');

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
    const header = ['Blok', 'Nomor', 'Label', 'Status', 'Peran', 'Penghuni', 'Nama KK', 'WhatsApp', 'Catatan'];
    const rows = filtered.map((p) => [
      p.block,
      p.plotNumber,
      p.label,
      p.status,
      isDesignatedAdminPlot(p.id) ? 'Admin' : 'Warga',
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

  const handleAddAdminSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAdminError('');
    const email = newAdminEmail.trim().toLowerCase();
    if (!EMAIL_ID_PATTERN.test(email)) {
      setAdminError('Masukkan alamat email Google yang valid (contoh: nama@gmail.com).');
      return;
    }
    if (!newAdminName.trim()) {
      setAdminError('Nama penghuni wajib diisi.');
      return;
    }
    setAdminBusy(true);
    try {
      await onAddAdminEmail({
        email,
        displayName: newAdminName.trim(),
        plotId: newAdminPlotId,
      });
      setNewAdminEmail('');
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Gagal menambahkan akses admin.');
    } finally {
      setAdminBusy(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="bg-[#06241b]/65 backdrop-blur-md border border-emerald-400/15 rounded-xl p-10 text-center max-w-xl mx-auto shadow-lg shadow-black/25">
        <Lock className="w-8 h-8 text-emerald-300/80 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-white">Direktori Data Warga Terlindungi</h2>
        <p className="text-sm text-slate-300 mt-2 leading-relaxed">
          Untuk menjaga privasi warga, daftar lengkap nama kepala keluarga, nomor WhatsApp, dan catatan hunian hanya dapat dilihat oleh Admin yang terverifikasi.
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors"
        >
          Masuk dengan Akun Admin
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Kelola Admin Panel */}
      {adminPanelOpen && (
        <div className="bg-[#06241b]/70 backdrop-blur-md border border-emerald-400/20 rounded-xl p-5 md:p-6 space-y-4 shadow-lg shadow-black/25">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-300" />
                Kelola Admin
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Admin aktif: Ponco Hadi M. (M7-33) &amp; Arif Pratama P. (M8-14)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAdminPanelOpen(false)}
              aria-label="Tutup panel admin"
              className="text-slate-400 hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <ul className="divide-y divide-emerald-400/10 text-sm">
            <li className="py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-white">Ponco Hadi M.</p>
                <p className="text-xs text-slate-300 font-mono">
                  M7-33 <span aria-hidden="true">·</span> {ADMIN_EMAIL}
                </p>
              </div>
              <span className="text-xs font-semibold text-emerald-300">Admin Utama</span>
            </li>

            {adminEmails.map((entry) => (
              <li
                key={entry.email}
                className="py-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <p className="font-semibold text-white">{entry.displayName}</p>
                  <p className="text-xs text-slate-300 font-mono">
                    {entry.plotId} <span aria-hidden="true">·</span> {entry.email}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-amber-300">Admin Aktif</span>
                  <button
                    type="button"
                    onClick={() => void onDeleteAdminEmail(entry.email)}
                    aria-label={`Hapus akses admin ${entry.displayName}`}
                    className="p-1 text-red-300 hover:bg-red-500/20 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            ))}

            {!arifEntry && (
              <li className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-white">Arif Pratama P.</p>
                  <p className="text-xs text-slate-300">
                    M8-14 <span aria-hidden="true">·</span> Daftarkan email Google di bawah agar bisa login admin
                  </p>
                </div>
                <span className="text-xs font-medium text-amber-300">Menunggu Email</span>
              </li>
            )}
          </ul>

          <form
            onSubmit={handleAddAdminSubmit}
            className="pt-3 border-t border-emerald-400/15 space-y-3"
          >
            {adminError && (
              <p className="text-xs text-red-200 bg-red-500/15 border border-red-400/30 rounded-lg px-3 py-2">
                {adminError}
              </p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
              <select
                value={newAdminPlotId}
                onChange={(e) => {
                  const pid = e.target.value;
                  setNewAdminPlotId(pid);
                  const found = plots.find((p) => p.id === pid);
                  if (found?.resident?.headOfFamily) {
                    setNewAdminName(found.resident.headOfFamily);
                  }
                }}
                className="md:col-span-3 px-3 py-2 text-xs text-slate-100 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
              >
                {plots
                  .filter((p) => p.status !== 'FASILITAS')
                  .map((p) => (
                    <option key={p.id} value={p.id} className="bg-[#06241b] text-slate-100">
                      {p.label} {p.resident?.headOfFamily ? `— ${p.resident.headOfFamily}` : ''}
                    </option>
                  ))}
              </select>
              <input
                type="text"
                value={newAdminName}
                onChange={(e) => setNewAdminName(e.target.value)}
                placeholder="Nama penghuni"
                className="md:col-span-3 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-400 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
              />
              <input
                type="email"
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                placeholder="Email Google (contoh: arif@gmail.com)"
                className="md:col-span-4 px-3 py-2 text-xs font-mono text-slate-100 placeholder:text-slate-400 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
              />
              <button
                type="submit"
                disabled={adminBusy}
                className="md:col-span-2 px-3 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
              >
                {adminBusy ? 'Menyimpan...' : 'Aktifkan Admin'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-[#06241b]/65 backdrop-blur-md border border-emerald-400/15 rounded-xl overflow-hidden shadow-lg shadow-black/25">
        <div className="px-4 md:px-6 py-4 border-b border-emerald-400/15 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">Daftar Warga &amp; Kavling</h2>
            <p className="text-xs text-slate-300 mt-0.5 tabular-nums">
              Menampilkan {filtered.length} dari {plots.length} entri
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAdminPanelOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-200 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 rounded-lg transition-colors whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Kelola Admin
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-100 bg-white/10 hover:bg-white/15 border border-white/10 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Unduh CSV
            </button>
            <button
              type="button"
              onClick={onAddPlot}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Kavling
            </button>
          </div>
        </div>

        <div className="px-4 md:px-6 py-3 border-b border-emerald-400/15 bg-[#041610]/45 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama KK, nomor rumah, no. HP..."
              className="w-full pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
            />
          </div>
          <select
            value={block}
            onChange={(e) => setBlock(e.target.value as 'ALL' | BlockId)}
            className="px-3 py-2 text-sm text-slate-100 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
          >
            <option value="ALL" className="bg-[#06241b] text-slate-100">Semua Blok</option>
            <option value="M8" className="bg-[#06241b] text-slate-100">Blok M8</option>
            <option value="M7" className="bg-[#06241b] text-slate-100">Blok M7</option>
          </select>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as 'ALL' | PlotStatus)}
            className="px-3 py-2 text-sm text-slate-100 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
          >
            <option value="ALL" className="bg-[#06241b] text-slate-100">Semua Status</option>
            <option value="TERISI" className="bg-[#06241b] text-slate-100">Terisi</option>
            <option value="KOSONG" className="bg-[#06241b] text-slate-100">Kosong</option>
            <option value="FASILITAS" className="bg-[#06241b] text-slate-100">Fasilitas</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-emerald-400/15 text-xs font-semibold text-emerald-200/80 bg-[#041610]/45">
                <th className="px-4 md:px-6 py-3">Kavling</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Kepala Keluarga</th>
                <th className="px-4 py-3 text-right">Penghuni</th>
                <th className="px-4 py-3">No. WhatsApp</th>
                <th className="px-4 md:px-6 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-400/10">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-slate-400">
                    Tidak ada kavling yang sesuai dengan pencarian.
                  </td>
                </tr>
              ) : (
                filtered.map((plot) => {
                  const waUrl = plot.resident?.phone
                    ? buildWhatsAppUrl(plot.resident.phone, plot.label)
                    : null;
                  const isDesignated = isDesignatedAdminPlot(plot.id);
                  return (
                    <tr key={plot.id} className="hover:bg-white/5 transition-colors">
                      <td className="px-4 md:px-6 py-3 font-mono text-xs font-semibold text-white whitespace-nowrap tabular-nums">
                        {plot.label}
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap">
                        <span
                          className={
                            plot.status === 'TERISI'
                              ? 'text-emerald-300 font-medium'
                              : plot.status === 'FASILITAS'
                                ? 'text-sky-300 font-medium'
                                : 'text-slate-400'
                          }
                        >
                          {plot.status === 'TERISI'
                            ? 'Terisi'
                            : plot.status === 'FASILITAS'
                              ? 'Fasilitas'
                              : 'Kosong'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-100 max-w-[260px]">
                        <div className="inline-flex items-center gap-1.5 min-w-0">
                          <span className="truncate">
                            {plot.status === 'FASILITAS'
                              ? plot.label
                              : plot.resident?.headOfFamily || (
                                  <span className="text-slate-400">Belum terdata</span>
                                )}
                          </span>
                          {isDesignated && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 shrink-0">
                              <ShieldCheck className="w-3.5 h-3.5" />
                              Admin
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-slate-300 tabular-nums">
                        {plot.status === 'TERISI' ? plot.occupantCount : '—'}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-300 whitespace-nowrap tabular-nums">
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
                              className="p-1.5 text-emerald-300 hover:bg-emerald-500/20 rounded-md transition-colors"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => onEditPlot(plot)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-100 bg-white/10 hover:bg-white/15 border border-white/10 rounded-md transition-colors"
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
    </div>
  );
}
