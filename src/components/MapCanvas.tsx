import { useLayoutEffect, useRef, useState } from 'react';
import { Cctv, Compass, Droplets, Home, Plus, ShieldCheck, Square, X } from 'lucide-react';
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

interface CctvPointConfig {
  id: string;
  upperPlot: string;
  lowerPlot: string;
  title: string;
  locationText: string;
  forwardTarget: string;
  backwardTarget: string;
  fallbackTop: string;
}

const CCTV_POINTS: CctvPointConfig[] = [
  {
    id: 'm7-39-40',
    upperPlot: '40',
    lowerPlot: '39',
    title: 'Titik CCTV 1 · Blok M7',
    locationText: 'Di antara rumah No. 39 & 40',
    forwardTarget: 'Pertigaan Utama',
    backwardTarget: 'Jalan Tengah',
    fallbackTop: '26%',
  },
  {
    id: 'm7-33-34',
    upperPlot: '34',
    lowerPlot: '33',
    title: 'Titik CCTV 2 · Blok M7',
    locationText: 'Di antara rumah No. 33 & 34',
    forwardTarget: 'Jalan Tengah',
    backwardTarget: 'Tembok',
    fallbackTop: '56%',
  },
];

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
  const residentName =
    plot.headOfFamily?.trim() || (isAdmin ? plot.resident?.headOfFamily?.trim() : '') || '';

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

  const gridRef = useRef<HTMLDivElement>(null);
  const roadRef = useRef<HTMLDivElement>(null);
  const plotNodeRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [cctvTops, setCctvTops] = useState<Record<string, number>>({});
  const [openCctvId, setOpenCctvId] = useState<string | null>(null);

  const trackedPlotNumbers = new Set(
    CCTV_POINTS.flatMap((pt) => [pt.upperPlot, pt.lowerPlot]),
  );

  const visibleCctvPoints = CCTV_POINTS.filter(
    (pt) =>
      m7Plots.some((p) => p.plotNumber === pt.upperPlot) &&
      m7Plots.some((p) => p.plotNumber === pt.lowerPlot),
  );

  useLayoutEffect(() => {
    const updatePositions = () => {
      if (!roadRef.current) return;
      const roadRect = roadRef.current.getBoundingClientRect();
      const next: Record<string, number> = {};
      for (const pt of CCTV_POINTS) {
        const upperEl = plotNodeRefs.current[pt.upperPlot];
        const lowerEl = plotNodeRefs.current[pt.lowerPlot];
        if (!upperEl || !lowerEl) continue;
        const rUpper = upperEl.getBoundingClientRect();
        const rLower = lowerEl.getBoundingClientRect();
        const upperBottom = Math.min(rUpper.bottom, rLower.bottom);
        const lowerTop = Math.max(rUpper.top, rLower.top);
        next[pt.id] = (upperBottom + lowerTop) / 2 - roadRect.top;
      }
      setCctvTops(next);
    };

    updatePositions();
    const ro = new ResizeObserver(updatePositions);
    if (gridRef.current) ro.observe(gridRef.current);
    window.addEventListener('resize', updatePositions);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updatePositions);
    };
  }, [m7Plots.length, m8Plots.length, isAdmin]);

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
          <div ref={gridRef} className="grid grid-cols-12 items-stretch">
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
              <div
                ref={roadRef}
                className="relative flex-1 bg-slate-800/85 border-x border-slate-700/70 road-stripe-vertical flex flex-col items-center justify-end pb-12 px-1"
              >
                {/* Titik CCTV: tiang di pinggir jalan (Blok M7 No. 39 & 40 serta No. 33 & 34), palang tepat di tengah jalan */}
                {visibleCctvPoints.map((pt) => {
                  const isOpen = openCctvId === pt.id;
                  const topPx = cctvTops[pt.id];
                  const upGradId = `cctv-fov-up-${pt.id}`;
                  const downGradId = `cctv-fov-down-${pt.id}`;

                  return (
                    <div
                      key={pt.id}
                      style={{ top: topPx !== undefined ? `${topPx}px` : pt.fallbackTop }}
                      className={`absolute inset-x-0 -translate-y-1/2 pointer-events-none ${isOpen ? 'z-30' : 'z-20'}`}
                    >
                      {/* Subtle roadside connector notch pointing directly to the gap between houses */}
                      <span
                        aria-hidden="true"
                        className="absolute right-[-10px] top-1/2 -translate-y-1/2 w-[10px] h-[2px] bg-amber-400/55"
                      />

                      {/* Soft translucent FOV cones: CCTV 1 (depan/atas) & CCTV 2 (belakang/bawah) centered on the road */}
                      <svg
                        viewBox="0 0 120 140"
                        preserveAspectRatio="xMidYMid meet"
                        aria-hidden="true"
                        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[92px] h-[116px] overflow-visible"
                      >
                        <defs>
                          <linearGradient id={upGradId} x1="0" y1="1" x2="0" y2="0">
                            <stop offset="0%" stopColor="#facc15" stopOpacity="0.42" />
                            <stop offset="100%" stopColor="#facc15" stopOpacity="0" />
                          </linearGradient>
                          <linearGradient id={downGradId} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#facc15" stopOpacity="0.42" />
                            <stop offset="100%" stopColor="#facc15" stopOpacity="0" />
                          </linearGradient>
                        </defs>
                        {/* CCTV 1 FOV (depan / arah Pertigaan Utama) */}
                        <polygon points="60,64 26,8 94,8" fill={`url(#${upGradId})`} />
                        {/* CCTV 2 FOV (belakang / arah Tembok) */}
                        <polygon points="60,76 26,132 94,132" fill={`url(#${downGradId})`} />
                        {/* Direction chevron arrows */}
                        <path d="M55 24 L60 17 L65 24" fill="none" stroke="#fde047" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />
                        <path d="M55 116 L60 123 L65 116" fill="none" stroke="#fde047" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />
                        {/* Small numeric indicators */}
                        <text x="60" y="39" textAnchor="middle" fill="#fef08a" fontSize="10" fontWeight="700" fontFamily="monospace">1</text>
                        <text x="60" y="109" textAnchor="middle" fill="#fef08a" fontSize="10" fontWeight="700" fontFamily="monospace">2</text>
                      </svg>

                      {/* Horizontal overhead crossbar (palang) from right curb pole to exact road center */}
                      <div
                        aria-hidden="true"
                        className="absolute right-[-3px] left-1/2 top-1/2 -translate-y-1/2 h-[3px] bg-gradient-to-l from-slate-200 via-amber-300 to-amber-400 rounded-full shadow-[0_0_6px_rgba(250,204,21,0.55)]"
                      />

                      {/* Roadside CCTV pole (tiang di pinggir jalan kanan) */}
                      <span
                        aria-hidden="true"
                        title={`Tiang CCTV di pinggir jalan (${pt.locationText.toLowerCase()})`}
                        className="absolute right-[-6px] top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-slate-200 border-2 border-slate-900 shadow-[0_0_0_2px_rgba(250,204,21,0.85)]"
                      />

                      {/* Dual CCTV mount exactly at road center (CCTV 1 menghadap depan, CCTV 2 menghadap belakang) */}
                      <button
                        type="button"
                        onClick={() => setOpenCctvId((prev) => (prev === pt.id ? null : pt.id))}
                        aria-expanded={isOpen}
                        aria-label={`${pt.title}, ${pt.locationText.toLowerCase()}: CCTV 1 menghadap ke depan (${pt.forwardTarget}), CCTV 2 menghadap ke belakang (${pt.backwardTarget})`}
                        className="pointer-events-auto group absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center w-6 h-8 rounded-full bg-slate-950/90 border border-amber-400/90 shadow-[0_0_12px_rgba(250,204,21,0.55)] hover:bg-amber-400 hover:border-amber-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 cursor-pointer"
                      >
                        <Cctv className="w-3.5 h-3.5 text-amber-300 group-hover:text-slate-950 transition-colors" />
                      </button>

                      {/* Compact label pill on left lane so it never blocks the road center mount */}
                      <span
                        aria-hidden="true"
                        className="hidden sm:inline-flex items-center absolute left-1 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase rounded bg-amber-400/95 text-slate-950 shadow-sm"
                      >
                        CCTV
                      </span>

                      {/* Interactive info popover */}
                      {isOpen && (
                        <div
                          role="dialog"
                          aria-label={`Detail ${pt.title}`}
                          className="pointer-events-auto absolute left-1/2 -translate-x-1/2 top-9 w-64 bg-[#041b14]/95 backdrop-blur-md border border-amber-400/50 rounded-lg p-3 shadow-2xl shadow-black/60 text-left z-40"
                        >
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <div className="flex items-center gap-1.5">
                              <Cctv className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                              <span className="text-xs font-semibold text-amber-200">
                                {pt.title}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setOpenCctvId(null)}
                              aria-label="Tutup detail CCTV"
                              className="text-slate-400 hover:text-white p-0.5 rounded"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <ul className="space-y-1 text-[11px] text-slate-200 leading-snug">
                            <li>
                              <span className="text-amber-300 font-medium">Lokasi:</span> {pt.locationText}
                            </li>
                            <li>
                              <span className="text-amber-300 font-medium">Tiang &amp; Palang:</span> Tiang di pinggir jalan, palang tepat di tengah jalan
                            </li>
                            <li>
                              <span className="text-amber-300 font-medium">CCTV 1 (↑):</span> Menghadap ke depan ({pt.forwardTarget})
                            </li>
                            <li>
                              <span className="text-amber-300 font-medium">CCTV 2 (↓):</span> Menghadap ke belakang ({pt.backwardTarget})
                            </li>
                          </ul>
                        </div>
                      )}
                    </div>
                  );
                })}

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

              {m7Plots.map((plot) => {
                const isTracked = trackedPlotNumbers.has(plot.plotNumber);
                return (
                  <div
                    key={plot.id}
                    ref={
                      isTracked
                        ? (el) => {
                            plotNodeRefs.current[plot.plotNumber] = el;
                          }
                        : undefined
                    }
                  >
                    <PlotTile
                      plot={plot}
                      selected={selectedPlotId === plot.id}
                      dimmed={hasActiveFilter && !matchedIds.has(plot.id)}
                      isAdmin={isAdmin}
                      onClick={() => onSelectPlot(plot)}
                    />
                  </div>
                );
              })}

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

          {/* TEMBOK (Boundary wall across bottom of street) */}
          <div className="h-9 wall-brick-pattern border-2 border-slate-500/70 rounded-md flex items-center justify-center shadow-inner">
            <span className="bg-slate-950/85 text-[11px] font-semibold tracking-[0.25em] text-slate-100 uppercase px-4 py-0.5 rounded border border-slate-600/60">
              Tembok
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
          <div className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded-full bg-slate-950 border border-amber-400 inline-flex items-center justify-center shrink-0">
              <Cctv className="w-2.5 h-2.5 text-amber-300" />
            </span>
            <span>Titik CCTV (2 Arah · No. 39–40 &amp; 33–34)</span>
          </div>
        </div>
        <span>Klik kavling atau ikon CCTV untuk melihat rincian</span>
      </div>
    </div>
  );
}
