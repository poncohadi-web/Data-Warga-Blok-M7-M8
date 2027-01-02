import {
  CalendarCheck,
  Clock,
  Edit3,
  Lock,
  MapPin,
  MessageCircle,
  Search,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import {
  buildWhatsAppUrl,
  formatEventDateLabel,
  formatPeriodLabel,
  formatRupiah,
  isDesignatedAdminPlot,
  type ActivityDoc,
  type BlockId,
  type CommunityConfig,
  type DueDoc,
  type FinanceEntryDoc,
  type PlotStatus,
  type PlotView,
} from '../types';

interface DetailPanelProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  blockFilter: 'ALL' | BlockId;
  onBlockFilterChange: (val: 'ALL' | BlockId) => void;
  statusFilter: 'ALL' | PlotStatus;
  onStatusFilterChange: (val: 'ALL' | PlotStatus) => void;
  selectedPlot: PlotView | null;
  selectedDue: DueDoc | undefined;
  currentPeriod: string;
  config: CommunityConfig;
  financeEntries: FinanceEntryDoc[];
  activities: ActivityDoc[];
  isAdmin: boolean;
  onSignIn: () => void;
  onEditPlot: (plot: PlotView) => void;
  onOpenTab: (tab: 'dues' | 'activities') => void;
}

const BLOCK_OPTIONS: { value: 'ALL' | BlockId; label: string }[] = [
  { value: 'ALL', label: 'Semua' },
  { value: 'M8', label: 'M8' },
  { value: 'M7', label: 'M7' },
];

export function DetailPanel({
  searchQuery,
  onSearchChange,
  blockFilter,
  onBlockFilterChange,
  statusFilter,
  onStatusFilterChange,
  selectedPlot,
  selectedDue,
  currentPeriod,
  config,
  financeEntries,
  activities,
  isAdmin,
  onSignIn,
  onEditPlot,
  onOpenTab,
}: DetailPanelProps) {
  const waUrl =
    isAdmin && selectedPlot?.resident?.phone
      ? buildWhatsAppUrl(selectedPlot.resident.phone, selectedPlot.label)
      : null;

  const isSocialEntry = (entry: FinanceEntryDoc) =>
    `${entry.category} ${entry.title}`.toLowerCase().includes('sosial');

  const totalDanaSosial = financeEntries
    .filter(isSocialEntry)
    .reduce((sum, e) => sum + (e.entryType === 'INCOME' ? e.amount : -e.amount), 0);

  const totalDanaKas = financeEntries
    .filter((e) => !isSocialEntry(e))
    .reduce((sum, e) => sum + (e.entryType === 'INCOME' ? e.amount : -e.amount), 0);

  const hasFinanceEntries = financeEntries.length > 0;

  const statusText = selectedPlot
    ? selectedPlot.status === 'TERISI'
      ? 'Terisi'
      : selectedPlot.status === 'FASILITAS'
        ? 'Fasilitas Umum'
        : 'Kosong'
    : '';

  return (
    <aside className="space-y-4">
      {/* Search & Filter */}
      <div className="bg-[#06241b]/65 backdrop-blur-md border border-emerald-400/15 rounded-xl p-5 space-y-4 shadow-lg shadow-black/25">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Cari &amp; Filter Denah</h2>
          {(searchQuery || blockFilter !== 'ALL' || statusFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onBlockFilterChange('ALL');
                onStatusFilterChange('ALL');
              }}
              className="text-xs font-medium text-emerald-300/80 hover:text-emerald-200"
            >
              Reset
            </button>
          )}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={
              isAdmin
                ? 'Cari nama KK, nomor rumah, no. HP...'
                : 'Cari nama KK, blok, atau nomor rumah (contoh: M7, 14)...'
            }
            className="w-full pl-9 pr-8 py-2 text-sm text-slate-100 placeholder:text-slate-400 bg-[#041610]/65 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70 focus:border-emerald-400/60 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="space-y-2.5">
          <div>
            <span className="block text-xs font-medium text-emerald-100/70 mb-1.5">Blok</span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#041610]/65 border border-emerald-400/15 rounded-lg">
              {BLOCK_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onBlockFilterChange(opt.value)}
                  className={`py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    blockFilter === opt.value
                      ? 'bg-emerald-500/25 text-emerald-100 border border-emerald-400/40 shadow-xs'
                      : 'text-slate-300 hover:text-white border border-transparent'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-emerald-100/70 mb-1.5">Status Hunian</span>
            <select
              value={statusFilter}
              onChange={(e) => onStatusFilterChange(e.target.value as 'ALL' | PlotStatus)}
              className="w-full px-3 py-2 text-sm text-slate-100 bg-[#041610]/65 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
            >
              <option value="ALL" className="bg-[#06241b] text-slate-100">Semua Status</option>
              <option value="TERISI" className="bg-[#06241b] text-slate-100">Terisi</option>
              <option value="KOSONG" className="bg-[#06241b] text-slate-100">Kosong</option>
              <option value="FASILITAS" className="bg-[#06241b] text-slate-100">Fasilitas / Pompa Air</option>
            </select>
          </div>
        </div>
      </div>

      {/* Selected House Detail */}
      <div className="bg-[#06241b]/65 backdrop-blur-md border border-emerald-400/15 rounded-xl p-5 shadow-lg shadow-black/25">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-emerald-400/15">
          <h2 className="text-sm font-semibold text-white">Detail Hunian</h2>
          {selectedPlot && (
            <span className="text-xs font-mono font-medium text-emerald-300 tabular-nums">
              {selectedPlot.label}
            </span>
          )}
        </div>

        {!selectedPlot ? (
          <div className="pt-4 space-y-1.5">
            <p className="text-base font-semibold text-white leading-snug">
              Grand Permata Residence
            </p>
            <p className="text-sm font-medium text-emerald-300">
              Blok M7 &amp; M8
            </p>
            <div className="text-xs text-slate-300 leading-relaxed pt-0.5">
              <p>Sriamur, Tambun Utara, Kab. Bekasi</p>
              <p>Jawa Barat</p>
            </div>
          </div>
        ) : (
          <div className="pt-4 space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <p className="text-xs text-slate-300 flex items-center gap-1.5">
                  <span>
                    Blok {selectedPlot.block} <span aria-hidden="true">·</span> {statusText}
                  </span>
                  {isAdmin && isDesignatedAdminPlot(selectedPlot.id) && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Admin
                      </span>
                    </>
                  )}
                </p>
                <p className="text-lg font-semibold text-white mt-0.5">
                  {selectedPlot.status === 'FASILITAS'
                    ? selectedPlot.label
                    : selectedPlot.headOfFamily?.trim() ||
                      (isAdmin ? selectedPlot.resident?.headOfFamily?.trim() : '') ||
                      (selectedPlot.status === 'TERISI' ? 'Belum Ada Nama KK' : 'Kavling Kosong')}
                </p>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onEditPlot(selectedPlot)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-100 bg-white/10 hover:bg-white/15 border border-white/10 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit
                </button>
              )}
            </div>

            {selectedPlot.status !== 'FASILITAS' && (
              <dl className="divide-y divide-emerald-400/10 text-sm">
                {isAdmin ? (
                  <>
                    <div className="py-2 flex items-center justify-between">
                      <dt className="text-slate-300">Jumlah Penghuni</dt>
                      <dd className="font-mono font-medium text-white tabular-nums">
                        {selectedPlot.status === 'TERISI' ? `${selectedPlot.occupantCount} orang` : '0'}
                      </dd>
                    </div>
                    <div className="py-2 flex items-center justify-between gap-2">
                      <dt className="text-slate-300">No. WhatsApp</dt>
                      <dd className="font-mono text-white tabular-nums truncate">
                        {selectedPlot.resident?.phone || '—'}
                      </dd>
                    </div>
                    <div className="py-2 flex items-center justify-between gap-2">
                      <dt className="text-slate-300">Iuran {formatPeriodLabel(currentPeriod)}</dt>
                      <dd className="text-xs font-medium text-emerald-200">
                        KAS {selectedDue?.kasPaid ? 'Lunas' : 'Belum'} <span aria-hidden="true">·</span> Sosial{' '}
                        {selectedDue?.sosialPaid ? 'Lunas' : 'Belum'}
                      </dd>
                    </div>
                    {selectedPlot.resident?.notes && (
                      <div className="py-2">
                        <dt className="text-slate-400 text-xs mb-1">Catatan</dt>
                        <dd className="text-slate-200 text-xs leading-relaxed">
                          {selectedPlot.resident.notes}
                        </dd>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="pt-2 flex items-start gap-2.5 text-xs text-slate-300">
                    <Lock className="w-4 h-4 text-emerald-300/70 shrink-0 mt-0.5" />
                    <div className="space-y-2">
                      <p className="leading-relaxed">
                        Pengunjung hanya dapat melihat nama kepala keluarga. Nomor WhatsApp, jumlah penghuni, catatan, dan status iuran hanya dapat diakses oleh Admin.
                      </p>
                      <button
                        type="button"
                        onClick={onSignIn}
                        className="font-semibold text-emerald-300 hover:text-emerald-200 underline underline-offset-2"
                      >
                        Masuk sebagai Admin
                      </button>
                    </div>
                  </div>
                )}
              </dl>
            )}

            {selectedPlot.status === 'FASILITAS' && (
              <p className="text-xs text-slate-300 leading-relaxed">
                Lahan fasilitas umum perumahan sebagai pusat pompa dan distribusi air bersih wilayah Blok M7 dan M8.
              </p>
            )}

            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Hubungi via WhatsApp
              </a>
            )}
          </div>
        )}
      </div>

      {/* Iuran Bulanan & Kegiatan Rutin Summary */}
      <div className="bg-[#06241b]/65 backdrop-blur-md border border-emerald-400/15 rounded-xl p-5 space-y-5 shadow-lg shadow-black/25">
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Wallet className="w-4 h-4 text-amber-300" />
              Iuran &amp; Saldo Dana Warga
            </h2>
            <button
              type="button"
              onClick={() => onOpenTab('dues')}
              className="text-xs font-medium text-emerald-300 hover:text-emerald-200"
            >
              {isAdmin ? 'Kelola' : 'Lihat'}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="rounded-lg bg-[#041610]/55 border border-emerald-400/20 px-3 py-2.5">
              <p className="text-[11px] font-medium text-emerald-200/80">Total Dana Kas</p>
              <p
                className={`text-base font-semibold font-mono tabular-nums mt-0.5 ${
                  totalDanaKas < 0 ? 'text-amber-300' : 'text-emerald-300'
                }`}
              >
                {formatRupiah(totalDanaKas)}
              </p>
              <p className="text-[10px] text-slate-400 mt-1 tabular-nums">
                Iuran {formatRupiah(config.kasMonthlyAmount)}/bln
              </p>
            </div>
            <div className="rounded-lg bg-[#041610]/55 border border-sky-400/20 px-3 py-2.5">
              <p className="text-[11px] font-medium text-sky-200/80">Total Dana Sosial</p>
              <p
                className={`text-base font-semibold font-mono tabular-nums mt-0.5 ${
                  totalDanaSosial < 0 ? 'text-amber-300' : 'text-sky-300'
                }`}
              >
                {formatRupiah(totalDanaSosial)}
              </p>
              <p className="text-[10px] text-slate-400 mt-1 tabular-nums">
                Iuran {formatRupiah(config.sosialMonthlyAmount)}/bln
              </p>
            </div>
          </div>
          {!hasFinanceEntries && (
            <p className="text-[11px] text-slate-400 mt-2">
              Total saldo dihitung otomatis dari laporan keuangan yang tercatat.
            </p>
          )}
        </div>

        <div className="pt-4 border-t border-emerald-400/15">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <CalendarCheck className="w-4 h-4 text-emerald-300" />
              Kegiatan Rutin
            </h2>
            <button
              type="button"
              onClick={() => onOpenTab('activities')}
              className="text-xs font-medium text-emerald-300 hover:text-emerald-200"
            >
              Lihat semua
            </button>
          </div>

          <ul className="divide-y divide-emerald-400/10">
            {activities.length === 0 ? (
              <li className="py-2 text-xs text-slate-400">
                Belum ada kegiatan rutin tercatat.
              </li>
            ) : (
              activities.slice(0, 4).map((act) => {
                const rawSchedule = act.schedule.trim();
                const scheduleText =
                  rawSchedule && rawSchedule !== '-' ? rawSchedule : '';
                const dateLabel = act.eventDate ? formatEventDateLabel(act.eventDate) : '';
                const timeLabel = act.eventTime?.trim() ?? '';
                const locationText =
                  act.location.trim() && act.location.trim() !== '-'
                    ? act.location.trim()
                    : '';
                const dateTimeText = [dateLabel, timeLabel].filter(Boolean).join(' · ');

                return (
                  <li key={act.id} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                    <p className="text-sm font-medium text-slate-100">{act.title}</p>
                    <p className="flex items-start gap-1.5 text-xs text-emerald-200/85">
                      <Clock className="w-3.5 h-3.5 text-emerald-300/80 shrink-0 mt-0.5" />
                      <span className={scheduleText || dateTimeText ? '' : 'text-slate-400 italic'}>
                        {dateTimeText && scheduleText
                          ? `${scheduleText} (${dateTimeText})`
                          : dateTimeText || scheduleText || 'Jadwal belum ditentukan'}
                      </span>
                    </p>
                    <p className="flex items-start gap-1.5 text-xs text-slate-300">
                      <MapPin className="w-3.5 h-3.5 text-amber-300/80 shrink-0 mt-0.5" />
                      <span className={locationText ? '' : 'text-slate-400 italic'}>
                        {locationText || 'Lokasi belum ditentukan'}
                      </span>
                    </p>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      </div>

      {/* Poster Lingkungan Grand Permata Residence */}
      <div className="rounded-xl overflow-hidden border border-amber-400/25 bg-[#06241b]/65 shadow-lg shadow-black/30">
        <img
          src="/assets/aistudio/image_4fd4d514_6b448442.jpg"
          alt="Poster Grand Permata Residence Blok M7 & M8 — Ciptakan Lingkungan Yang Bersih, Aman Dan Sehat"
          referrerPolicy="no-referrer"
          className="w-full h-auto block object-contain"
        />
      </div>
    </aside>
  );
}
