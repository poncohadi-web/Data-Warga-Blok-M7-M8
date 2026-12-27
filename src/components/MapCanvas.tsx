import { Compass, Droplets, Home, Plus, ShieldCheck, Square } from 'lucide-react';
import { isDesignatedAdminPlot, type BlockId, type PlotView } from '../types';

interface MapCanvasProps {
  plots: PlotView[];
  selectedPlotId: string | null;
  matchedIds: Set<string>;
  hasActiveFilter: boolean;
  isAdmin: boolean;
  hasPersistedData: boolean;
  initializingLayout: boolean;
  onSelectPlot: (plot: PlotView) => void;
  onOpenAddPlot: (defaultBlock: BlockId) => void;
  onInitializeLayout: () => void;
}

interface PlotTileProps {
  plot: PlotView;
  selected: boolean;
  dimmed: boolean;
  isAdmin: boolean;
  compact?: boolean;
  onClick: () => void;
}

function PlotTile({
  plot,
  selected,
  dimmed,
  isAdmin,
  compact = false,
  onClick,
}: PlotTileProps) {
  const isFacility = plot.status === 'FASILITAS';
  const isOccupied = plot.status === 'TERISI';
  const residentName = isAdmin ? plot.resident?.headOfFamily?.trim() : '';

  const baseTone = isFacility
    ? 'bg-sky-500/15 border-sky-400/40 text-sky-100 hover:border-sky-300 hover:bg-sky-500/25'
    : isOccupied
      ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-50 hover:border-emerald-300 hover:bg-emerald-500/25'
      : 'bg-white/5 border-white/15 text-slate-300 hover:border-emerald-300/40 hover:bg-white/10';

  const selectedStyle = selected
    ? 'ring-2 ring-emerald-400 ring-offset-1 ring-offset-[#06241b] border-emerald-300 z-10'
    : '';

  if (compact) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`Kavling ${plot.label}, status ${plot.status === 'TERISI' ? 'Terisi' : plot.status === 'FASILITAS' ? 'Fasilitas' : 'Kosong'}`}
        className={`group relative w-full text-left border rounded-lg transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 p-2 min-h-[62px] flex flex-col justify-between ${baseTone} ${selectedStyle} ${
          dimmed ? 'opacity-25 hover:opacity-75' : 'opacity-100'
        }`}
      >
        <div className="flex items-center justify-between gap-1 w-full">
          <span className="font-mono text-xs font-semibold tabular-nums tracking-tight truncate">
            {isFacility ? 'POMPA' : plot.plotNumber}
          </span>
          {isFacility ? (
            <Droplets className="w-3.5 h-3.5 text-sky-300 shrink-0" />
          ) : isOccupied ? (
            <Home className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
          ) : (
            <Square className="w-3 h-3 text-slate-400 shrink-0" />
          )}
        </div>
        <span
          className={`mt-1 block text-[11px] truncate ${
            isOccupied ? 'font-medium text-emerald-100' : 'text-slate-400'
          }`}
        >
          {residentName || (isOccupied ? 'Terisi' : 'Kosong')}
        </span>
      </button>
    );
  }

  // Horizontal street-facing row tile for Blok M8 & Blok M7
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Kavling ${plot.label}, status ${plot.status === 'TERISI' ? 'Terisi' : plot.status === 'FASILITAS' ? 'Fasilitas' : 'Kosong'}`}
      className={`group relative w-full text-left border rounded-lg transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 px-3 py-2 min-h-[42px] flex items-center justify-between gap-2 ${baseTone} ${selectedStyle} ${
        dimmed ? 'opacity-25 hover:opacity-75' : 'opacity-100'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="font-mono text-xs font-semibold tabular-nums w-8 shrink-0">
          {isFacility ? 'PMP' : plot.plotNumber}
        </span>
        <span
          className={`text-xs truncate inline-flex items-center gap-1.5 ${
            isFacility
              ? 'font-semibold text-sky-200'
              : residentName
                ? 'font-medium text-white'
                : isOccupied
                  ? 'font-medium text-emerald-200'
                  : 'text-slate-400'
          }`}
        >
          <span className="truncate">
            {isFacility
              ? plot.label
              : residentName || (isOccupied ? 'Terisi' : 'Kosong')}
          </span>
          {isAdmin && isDesignatedAdminPlot(plot.id) && (
            <ShieldCheck
              aria-label="Admin"
              className="w-3.5 h-3.5 text-amber-300 shrink-0"
            />
          )}
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {isAdmin && plot.resident?.phone && (
          <span className="hidden sm:inline font-mono text-[10px] text-emerald-200/70 tabular-nums">
            {plot.resident.phone}
          </span>
        )}
        {isFacility ? (
          <Droplets className="w-3.5 h-3.5 text-sky-300 shrink-0" />
        ) : isOccupied ? (
          <Home className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
        ) : (
          <Square className="w-3 h-3 text-slate-500 shrink-0" />
        )}
      </div>
    </button>
  );
}

export function MapCanvas({
  plots,
  selectedPlotId,
  matchedIds,
  hasActiveFilter,
  isAdmin,
  hasPersistedData,
  initializingLayout,
  onSelectPlot,
  onOpenAddPlot,
  onInitializeLayout,
}: MapCanvasProps) {
  const m8Plots = plots.filter((p) => p.block === 'M8' && p.status !== 'FASILITAS');
  const m8Facilities = plots.filter((p) => p.block === 'M8' && p.status === 'FASILITAS');
  const m7Plots = plots.filter((p) => p.block === 'M7' && p.status !== 'FASILITAS');
  const m7Facilities = plots.filter((p) => p.block === 'M7' && p.status === 'FASILITAS');

  const totalResidential = plots.filter((p) => p.status !== 'FASILITAS').length;
  const totalOccupied = plots.filter((p) => p.status === 'TERISI').length;
  const totalEmpty = plots.filter((p) => p.status === 'KOSONG').length;

  return (
    <div className="bg-[#06241b]/65 backdrop-blur-md border border-emerald-400/15 rounded-xl overflow-hidden shadow-lg shadow-black/25">
      {/* Canvas header bar */}
      <div className="px-4 md:px-6 py-4 border-b border-emerald-400/15 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">
            Denah Kawasan Blok M7 &amp; M8
          </h2>
          <p className="text-xs text-slate-300 mt-0.5 tabular-nums">
            Total {totalResidential} kavling <span aria-hidden="true">·</span>{' '}
            <span className="text-emerald-300 font-medium">{totalOccupied} terisi</span>{' '}
            <span aria-hidden="true">·</span>{' '}
            <span className="text-slate-300">{totalEmpty} kosong</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-emerald-100/75">
            <Compass className="w-4 h-4 text-emerald-300/80" />
            <span>Utara ↑</span>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => onOpenAddPlot('M7')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-100 bg-white/10 hover:bg-white/15 border border-white/10 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Kavling
            </button>
          )}
        </div>
      </div>

      {/* Optional one-time import prompt for Admin when database is not yet saved */}
      {isAdmin && !hasPersistedData && (
        <div className="px-4 md:px-6 py-3 bg-emerald-500/15 border-b border-emerald-400/25 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-emerald-100">
            Data tabel Blok M8 (1–19 + Pusat Pompa Air) dan Blok M7 (44–25) beserta 21 kepala keluarga siap disimpan ke database Firestore.
          </p>
          <button
            type="button"
            onClick={onInitializeLayout}
            disabled={initializingLayout}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {initializingLayout ? 'Menyimpan...' : 'Simpan Database ke Cloud'}
          </button>
        </div>
      )}

      {/* Architectural map drafting board */}
      <div className="p-4 md:p-6 blueprint-grid overflow-x-auto">
        <div className="min-w-[640px] space-y-2">
          {/* PERTIGAAN UTAMA (Top Horizontal Asphalt Road) */}
          <div className="relative h-12 bg-slate-800/85 border border-slate-700/70 rounded-lg flex items-center justify-center road-stripe-horizontal">
            <span className="bg-slate-950/90 text-slate-100 text-[11px] font-semibold tracking-wider px-4 py-1 rounded border border-slate-700/60">
              Pertigaan Utama
            </span>
          </div>

          {/* MIDDLE SECTION: BLOK M8 (1-19 + Pompa Air) | JALAN TENGAH | BLOK M7 (44-25) */}
          <div className="grid grid-cols-12 items-stretch">
            {/* SISI KIRI: BLOK M8 */}
            <div className="col-span-5 pr-2.5 flex flex-col gap-1.5">
              <div className="flex items-center justify-between bg-amber-500/15 border border-amber-400/35 text-amber-200 px-3 py-1.5 rounded-lg mb-0.5">
                <span className="text-xs font-semibold">Blok M8 (Sisi Kiri)</span>
                <span className="text-xs font-mono tabular-nums">
                  No. 1–19
                </span>
              </div>

              {m8Plots.map((plot) => (
                <PlotTile
                  key={plot.id}
                  plot={plot}
                  selected={selectedPlotId === plot.id}
                  dimmed={hasActiveFilter && !matchedIds.has(plot.id)}
                  isAdmin={isAdmin}
                  onClick={() => onSelectPlot(plot)}
                />
              ))}

              {/* Fasilitas Tanah Kosong / Pusat Pompa Air */}
              {m8Facilities.map((facility) => {
                const selected = selectedPlotId === facility.id;
                const dimmed = hasActiveFilter && !matchedIds.has(facility.id);
                return (
                  <button
                    key={facility.id}
                    type="button"
                    onClick={() => onSelectPlot(facility)}
                    className={`w-full bg-sky-500/15 border border-sky-400/40 rounded-lg px-3 py-2 min-h-[42px] flex items-center justify-center gap-2 transition-all hover:border-sky-300 hover:bg-sky-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                      selected ? 'ring-2 ring-sky-400 ring-offset-1 ring-offset-[#06241b] border-sky-300' : ''
                    } ${dimmed ? 'opacity-25 hover:opacity-75' : 'opacity-100'}`}
                  >
                    <Droplets className="w-4 h-4 text-sky-300 shrink-0" />
                    <span className="text-xs font-semibold text-sky-100 truncate">
                      {facility.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* JALAN TENGAH (Vertical Asphalt Road) */}
            <div className="col-span-2 flex flex-col items-stretch -mt-2">
              <div className="flex-1 bg-slate-800/85 border-x border-slate-700/70 road-stripe-vertical flex flex-col items-center justify-center px-1">
                <span className="bg-slate-950/90 text-slate-100 text-[11px] font-semibold tracking-wider px-2 py-2.5 rounded border border-slate-700/60 [writing-mode:vertical-rl] rotate-180">
                  Jalan Tengah
                </span>
              </div>
            </div>

            {/* SISI KANAN: BLOK M7 (44 turun ke 25) */}
            <div className="col-span-5 pl-2.5 flex flex-col gap-1.5">
              <div className="flex items-center justify-between bg-emerald-500/20 border border-emerald-400/40 text-emerald-100 px-3 py-1.5 rounded-lg mb-0.5">
                <span className="text-xs font-semibold">Blok M7 (Sisi Kanan)</span>
                <span className="text-xs font-mono tabular-nums">
                  No. 44–25
                </span>
              </div>

              {m7Plots.map((plot) => (
                <PlotTile
                  key={plot.id}
                  plot={plot}
                  selected={selectedPlotId === plot.id}
                  dimmed={hasActiveFilter && !matchedIds.has(plot.id)}
                  isAdmin={isAdmin}
                  onClick={() => onSelectPlot(plot)}
                />
              ))}

              {m7Facilities.map((facility) => (
                <PlotTile
                  key={facility.id}
                  plot={facility}
                  selected={selectedPlotId === facility.id}
                  dimmed={hasActiveFilter && !matchedIds.has(facility.id)}
                  isAdmin={isAdmin}
                  onClick={() => onSelectPlot(facility)}
                />
              ))}
            </div>
          </div>

          {/* JALAN BUNTU (Dead End Footer across bottom of street) */}
          <div className="h-9 bg-slate-800/60 border border-slate-600/60 rounded-lg flex items-center justify-center">
            <span className="text-[11px] font-semibold tracking-[0.2em] text-slate-200 uppercase">
              Jalan Buntu
            </span>
          </div>
        </div>
      </div>

      {/* Clean unboxed legend footer */}
      <div className="px-4 md:px-6 py-3 border-t border-emerald-400/15 bg-[#041610]/45 flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-100/75">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded bg-emerald-500/20 border border-emerald-400/50 inline-block" />
            <span>Terisi</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded bg-white/10 border border-white/25 inline-block" />
            <span>Kosong</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded bg-sky-500/20 border border-sky-400/50 inline-block" />
            <span>Fasilitas / Pompa Air</span>
          </div>
        </div>
        <span>Klik kavling untuk melihat rincian hunian</span>
      </div>
    </div>
  );
}
