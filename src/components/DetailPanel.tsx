import {
  CalendarCheck,
  Edit3,
  Lock,
  MessageCircle,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import {
  buildWhatsAppUrl,
  formatPeriodLabel,
  formatRupiah,
  type ActivityDoc,
  type BlockId,
  type CommunityConfig,
  type DueDoc,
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
      <div className="bg-white/60 backdrop-blur-md border border-white/70 rounded-xl p-5 space-y-4 shadow-xs">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Cari &amp; Filter Denah</h2>
          {(searchQuery || blockFilter !== 'ALL' || statusFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onBlockFilterChange('ALL');
                onStatusFilterChange('ALL');
              }}
              className="text-xs font-medium text-slate-500 hover:text-slate-800"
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
              isAdmin ? 'Cari nama KK, nomor rumah, no. HP...' : 'Cari blok atau nomor rumah (contoh: M7, 14)...'
            }
            className="w-full pl-9 pr-8 py-2 text-sm bg-white/65 border border-emerald-900/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white/90 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="space-y-2.5">
          <div>
            <span className="block text-xs font-medium text-slate-500 mb-1.5">Blok</span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
              {BLOCK_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onBlockFilterChange(opt.value)}
                  className={`py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    blockFilter === opt.value
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-500 mb-1.5">Status Hunian</span>
            <select
              value={statusFilter}
              onChange={(e) => onStatusFilterChange(e.target.value as 'ALL' | PlotStatus)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="ALL">Semua Status</option>
              <option value="TERISI">Terisi</option>
              <option value="KOSONG">Kosong</option>
              <option value="FASILITAS">Fasilitas / Pompa Air</option>
            </select>
          </div>
        </div>
      </div>

      {/* Selected House Detail */}
      <div className="bg-white/60 backdrop-blur-md border border-white/70 rounded-xl p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-900">Detail Hunian</h2>
          {selectedPlot && (
            <span className="text-xs font-mono font-medium text-slate-600 tabular-nums">
              {selectedPlot.label}
            </span>
          )}
        </div>

        {!selectedPlot ? (
          <p className="text-sm text-slate-500 py-5 leading-relaxed">
            Klik salah satu kavling pada peta denah untuk melihat status hunian, data kepala keluarga, dan kontak WhatsApp.
          </p>
        ) : (
          <div className="pt-4 space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <p className="text-xs text-slate-500">
                  Blok {selectedPlot.block} <span aria-hidden="true">·</span> {statusText}
                </p>
                <p className="text-lg font-semibold text-slate-900 mt-0.5">
                  {selectedPlot.status === 'FASILITAS'
                    ? selectedPlot.label
                    : isAdmin
                      ? selectedPlot.resident?.headOfFamily?.trim() || 'Belum Ada Nama KK'
                      : `Kavling ${selectedPlot.label}`}
                </p>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onEditPlot(selectedPlot)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit
                </button>
              )}
            </div>

            {selectedPlot.status !== 'FASILITAS' && (
              <dl className="divide-y divide-slate-100 text-sm">
                <div className="py-2 flex items-center justify-between">
                  <dt className="text-slate-500">Jumlah Penghuni</dt>
                  <dd className="font-mono font-medium text-slate-900 tabular-nums">
                    {selectedPlot.status === 'TERISI' ? `${selectedPlot.occupantCount} orang` : '0'}
                  </dd>
                </div>

                {isAdmin ? (
                  <>
                    <div className="py-2 flex items-center justify-between gap-2">
                      <dt className="text-slate-500">No. WhatsApp</dt>
                      <dd className="font-mono text-slate-900 tabular-nums truncate">
                        {selectedPlot.resident?.phone || '—'}
                      </dd>
                    </div>
                    <div className="py-2 flex items-center justify-between gap-2">
                      <dt className="text-slate-500">Iuran {formatPeriodLabel(currentPeriod)}</dt>
                      <dd className="text-xs font-medium text-slate-800">
                        KAS {selectedDue?.kasPaid ? 'Lunas' : 'Belum'} <span aria-hidden="true">·</span> Sosial{' '}
                        {selectedDue?.sosialPaid ? 'Lunas' : 'Belum'}
                      </dd>
                    </div>
                    {selectedPlot.resident?.notes && (
                      <div className="py-2">
                        <dt className="text-slate-500 text-xs mb-1">Catatan</dt>
                        <dd className="text-slate-700 text-xs leading-relaxed">
                          {selectedPlot.resident.notes}
                        </dd>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="pt-3 flex items-start gap-2.5 text-xs text-slate-600">
                    <Lock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <div className="space-y-2">
                      <p className="leading-relaxed">
                        Nama kepala keluarga, nomor WhatsApp, dan status iuran hanya dapat diakses oleh Admin RT.
                      </p>
                      <button
                        type="button"
                        onClick={onSignIn}
                        className="font-semibold text-emerald-700 hover:text-emerald-800 underline underline-offset-2"
                      >
                        Masuk sebagai Admin RT
                      </button>
                    </div>
                  </div>
                )}
              </dl>
            )}

            {selectedPlot.status === 'FASILITAS' && (
              <p className="text-xs text-slate-600 leading-relaxed">
                Lahan fasilitas umum perumahan sebagai pusat pompa dan distribusi air bersih wilayah Blok M7 dan M8.
              </p>
            )}

            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Hubungi via WhatsApp
              </a>
            )}
          </div>
        )}
      </div>

      {/* Iuran Bulanan & Kegiatan Rutin Summary */}
      <div className="bg-white/60 backdrop-blur-md border border-white/70 rounded-xl p-5 space-y-5 shadow-xs">
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Wallet className="w-4 h-4 text-amber-600" />
              Iuran Bulanan Warga
            </h2>
            <button
              type="button"
              onClick={() => onOpenTab('dues')}
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
            >
              Kelola
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <p className="text-xs text-slate-500">KAS Wajib</p>
              <p className="text-base font-semibold font-mono text-slate-900 tabular-nums mt-0.5">
                {formatRupiah(config.kasMonthlyAmount)}
                <span className="text-xs font-sans font-normal text-slate-500"> /bln</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Dana Sosial</p>
              <p className="text-base font-semibold font-mono text-slate-900 tabular-nums mt-0.5">
                {formatRupiah(config.sosialMonthlyAmount)}
                <span className="text-xs font-sans font-normal text-slate-500"> /bln</span>
              </p>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <CalendarCheck className="w-4 h-4 text-emerald-600" />
              Kegiatan Rutin
            </h2>
            <button
              type="button"
              onClick={() => onOpenTab('activities')}
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
            >
              Lihat semua
            </button>
          </div>

          <ul className="divide-y divide-slate-100">
            {activities.slice(0, 3).map((act) => (
              <li key={act.id} className="py-2.5 first:pt-0 last:pb-0">
                <p className="text-sm font-medium text-slate-900">{act.title}</p>
                <p className="text-xs text-slate-500 mt-0.5">{act.schedule}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </aside>
  );
}
