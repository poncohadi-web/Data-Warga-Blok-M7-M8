import { Compass, Droplets, Home, Plus, Square } from 'lucide-react';
import type { BlockId, PlotView } from '../types';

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
    ? 'bg-sky-50 border-sky-300 text-sky-900 hover:border-sky-500'
    : isOccupied
      ? 'bg-emerald-50 border-emerald-400 text-emerald-950 hover:border-emerald-600'
      : 'bg-slate-50 border-slate-300 text-slate-700 hover:border-slate-500';

  const selectedStyle = selected
    ? 'ring-2 ring-emerald-600 ring-offset-1 border-emerald-600 z-10'
    : '';

  if (compact) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`Kavling ${plot.label}, status ${plot.status === 'TERISI' ? 'Terisi' : plot.status === 'FASILITAS' ? 'Fasilitas' : 'Kosong'}`}
        className={`group relative w-full text-left border rounded-lg transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 p-2 min-h-[62px] flex flex-col justify-between ${baseTone} ${selectedStyle} ${
          dimmed ? 'opacity-25 hover:opacity-75' : 'opacity-100'
        }`}
      >
        <div className="flex items-center justify-between gap-1 w-full">
          <span className="font-mono text-xs font-semibold tabular-nums tracking-tight truncate">
            {isFacility ? 'POMPA' : plot.plotNumber}
          </span>
          {isFacility ? (
            <Droplets className="w-3.5 h-3.5 text-sky-600 shrink-0" />
          ) : isOccupied ? (
            <Home className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          ) : (
            <Square className="w-3 h-3 text-slate-400 shrink-0" />
          )}
        </div>
        <span
          className={`mt-1 block text-[11px] truncate ${
            isOccupied ? 'font-medium text-emerald-900' : 'text-slate-500'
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
      className={`group relative w-full text-left border rounded-lg transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 px-3 py-2 min-h-[42px] flex items-center justify-between gap-2 ${baseTone} ${selectedStyle} ${
        dimmed ? 'opacity-25 hover:opacity-75' : 'opacity-100'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="font-mono text-xs font-semibold tabular-nums w-8 shrink-0">
          {isFacility ? 'PMP' : plot.plotNumber}
        </span>
        <span
          className={`text-xs truncate ${
            isFacility
              ? 'font-semibold text-sky-800'
              : residentName
                ? 'font-medium text-slate-900'
                : isOccupied
                  ? 'font-medium text-emerald-800'
                  : 'text-slate-500'
          }`}
        >
          {isFacility
            ? plot.label
            : residentName || (isOccupied ? 'Terisi' : 'Kosong')}
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {isAdmin && plot.resident?.phone && (
          <span className="hidden sm:inline font-mono text-[10px] text-slate-500 tabular-nums">
            {plot.resident.phone}
          </span>
        )}
        {isFacility ? (
          <Droplets className="w-3.5 h-3.5 text-sky-600 shrink-0" />
        ) : isOccupied ? (
          <Home className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        ) : (
          <Square className="w-3 h-3 text-slate-400 shrink-0" />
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
    <div className="bg-white/55 backdrop-blur-md border border-white/70 rounded-xl overflow-hidden shadow-xs">
      {/* Canvas header bar */}
      <div className="px-4 md:px-6 py-4 border-b border-emerald-900/10 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Denah Kawasan Blok M7 &amp; M8
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            Total {totalResidential} kavling <span aria-hidden="true">·</span>{' '}
            <span className="text-emerald-700 font-medium">{totalOccupied} terisi</span>{' '}
            <span aria-hidden="true">·</span>{' '}
            <span className="text-slate-600">{totalEmpty} kosong</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Compass className="w-4 h-4 text-slate-400" />
            <span>Utara ↑</span>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => onOpenAddPlot('M7')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Kavling
            </button>
          )}
        </div>
      </div>

      {/* Optional one-time import prompt for Admin when database is not yet saved */}
      {isAdmin && !hasPersistedData && (
        <div className="px-4 md:px-6 py-3 bg-emerald-50/80 border-b border-emerald-200/70 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-emerald-950">
            Data tabel Blok M8 (1–19 + Pusat Pompa Air) dan Blok M7 (44–25) beserta 21 kepala keluarga siap disimpan ke database Firestore.
          </p>
          <button
            type="button"
            onClick={onInitializeLayout}
            disabled={initializingLayout}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {initializingLayout ? 'Menyimpan...' : 'Simpan Database ke Cloud'}
          </button>
        </div>
      )}

      {/* Architectural map drafting board */}
      <div className="p-4 md:p-6 blueprint-grid overflow-x-auto">
        <div className="min-w-[640px] space-y-2">
          {/* PERTIGAAN UTAMA (Top Horizontal Asphalt Road) */}
          <div className="relative h-12 bg-slate-600 rounded-lg flex items-center justify-center road-stripe-horizontal">
            <span className="bg-slate-800 text-slate-100 text-[11px] font-semibold tracking-wider px-4 py-1 rounded">
              Pertigaan Utama
            </span>
          </div>

          {/* MIDDLE SECTION: BLOK M8 (1-19 + Pompa Air) | JALAN TENGAH | BLOK M7 (44-25) */}
          <div className="grid grid-cols-12 items-stretch">
            {/* SISI KIRI: BLOK M8 */}
            <div className="col-span-5 pr-2.5 flex flex-col gap-1.5">
              <div className="flex items-center justify-between bg-amber-100 border border-amber-300 text-amber-950 px-3 py-1.5 rounded-lg mb-0.5">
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
                    className={`w-full bg-sky-50 border border-sky-300 rounded-lg px-3 py-2 min-h-[42px] flex items-center justify-center gap-2 transition-all hover:border-sky-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
                      selected ? 'ring-2 ring-sky-600 ring-offset-1 border-sky-600' : ''
                    } ${dimmed ? 'opacity-25 hover:opacity-75' : 'opacity-100'}`}
                  >
                    <Droplets className="w-4 h-4 text-sky-600 shrink-0" />
                    <span className="text-xs font-semibold text-sky-900 truncate">
                      {facility.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* JALAN TENGAH (Vertical Asphalt Road) */}
            <div className="col-span-2 flex flex-col items-stretch -mt-2">
              <div className="flex-1 bg-slate-600 road-stripe-vertical flex flex-col items-center justify-center px-1">
                <span className="bg-slate-800 text-slate-100 text-[11px] font-semibold tracking-wider px-2 py-2.5 rounded [writing-mode:vertical-rl] rotate-180">
                  Jalan Tengah
                </span>
              </div>
            </div>

            {/* SISI KANAN: BLOK M7 (44 turun ke 25) */}
            <div className="col-span-5 pl-2.5 flex flex-col gap-1.5">
              <div className="flex items-center justify-between bg-emerald-100 border border-emerald-300 text-emerald-950 px-3 py-1.5 rounded-lg mb-0.5">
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
          <div className="h-9 bg-slate-200 border border-slate-300 rounded-lg flex items-center justify-center">
            <span className="text-[11px] font-semibold tracking-[0.2em] text-slate-700 uppercase">
              Jalan Buntu
            </span>
          </div>
        </div>
      </div>

      {/* Clean unboxed legend footer */}
      <div className="px-4 md:px-6 py-3 border-t border-emerald-900/10 bg-white/35 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-700">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded bg-emerald-50 border border-emerald-400 inline-block" />
            <span>Terisi</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded bg-slate-50 border border-slate-300 inline-block" />
            <span>Kosong</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded bg-sky-50 border border-sky-300 inline-block" />
            <span>Fasilitas / Pompa Air</span>
          </div>
        </div>
        <span>Klik kavling untuk melihat rincian hunian</span>
      </div>
    </div>
  );
}
