import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Plus,
  RotateCcw,
  Shuffle,
  Trash2,
  Trophy,
  Undo2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { ArisanStateDoc, ArisanWinner } from '../types';

interface ArisanSpinWheelProps {
  arisanState: ArisanStateDoc;
  residentNames: string[];
  isAdmin: boolean;
  saving: boolean;
  onSaveArisanState: (participants: string[], winners: ArisanWinner[]) => Promise<void>;
}

const WHEEL_COLORS = [
  '#059669', // emerald-600
  '#d97706', // amber-600
  '#0f766e', // teal-700
  '#0284c7', // sky-600
  '#15803d', // green-700
  '#b45309', // amber-700
  '#0e7490', // cyan-700
  '#4d7c0f', // lime-700
];

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vr: number;
  alpha: number;
}

function getSecureRandom(): number {
  const arr = new Uint32Array(1);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(arr);
    return arr[0] / (0xffffffff + 1);
  }
  return Math.random();
}

function formatWonTimestamp(): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());
}

function truncateLabel(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, Math.max(3, maxChars - 1))}…`;
}

function parseBulkNames(raw: string): string[] {
  return raw
    .split(/[\n,;]+/)
    .map((line) => line.replace(/^\s*\d+[\.\)\-]\s*/, '').trim())
    .filter((name) => name.length > 0)
    .map((name) => name.slice(0, 100));
}

export function ArisanSpinWheel({
  arisanState,
  residentNames,
  isAdmin,
  saving,
  onSaveArisanState,
}: ArisanSpinWheelProps) {
  const [participants, setParticipants] = useState<string[]>(arisanState.participants);
  const [winners, setWinners] = useState<ArisanWinner[]>(arisanState.winners);
  const [singleName, setSingleName] = useState('');
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [listError, setListError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const [isSpinning, setIsSpinning] = useState(false);
  const [winnerCandidate, setWinnerCandidate] = useState<{
    name: string;
    index: number;
  } | null>(null);
  const [activePointerName, setActivePointerName] = useState<string>('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rotationRef = useRef<number>(0);
  const animFrameRef = useRef<number | null>(null);
  const confettiRef = useRef<ConfettiParticle[]>([]);
  const confettiFrameRef = useRef<number | null>(null);

  // Always display cloud state (read-only for visitors, editable for Admin)
  useEffect(() => {
    setParticipants(arisanState.participants);
    setWinners(arisanState.winners);
    if (!isAdmin) {
      setBulkOpen(false);
      setConfirmReset(false);
      setWinnerCandidate(null);
      setListError('');
    }
  }, [arisanState, isAdmin]);

  const persist = useCallback(
    async (nextParticipants: string[], nextWinners: ArisanWinner[]) => {
      if (!isAdmin) return;
      const cleanParticipants = nextParticipants.slice(0, 100);
      const cleanWinners = nextWinners.slice(0, 100);
      setParticipants(cleanParticipants);
      setWinners(cleanWinners);

      try {
        await onSaveArisanState(cleanParticipants, cleanWinners);
      } catch (err) {
        setListError(err instanceof Error ? err.message : 'Gagal menyimpan daftar arisan ke cloud.');
      }
    },
    [isAdmin, onSaveArisanState],
  );

  const getIndexAtTopPointer = useCallback((angle: number, count: number): number => {
    if (count <= 0) return -1;
    const slice = (Math.PI * 2) / count;
    // Top pointer sits at -PI/2 (12 o'clock)
    const normalized = ((-Math.PI / 2 - angle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    return Math.floor(normalized / slice) % count;
  }, []);

  const drawWheel = useCallback(
    (angle: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const displaySize = canvas.clientWidth || 340;
      const targetSize = Math.round(displaySize * dpr);
      if (canvas.width !== targetSize || canvas.height !== targetSize) {
        canvas.width = targetSize;
        canvas.height = targetSize;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, displaySize, displaySize);

      const cx = displaySize / 2;
      const cy = displaySize / 2;
      const outerRadius = displaySize / 2 - 10;

      // Outer metallic emerald/gold ring shadow
      ctx.beginPath();
      ctx.arc(cx, cy, outerRadius + 5, 0, Math.PI * 2);
      ctx.fillStyle = '#041610';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.stroke();

      const count = participants.length;
      if (count === 0) {
        ctx.beginPath();
        ctx.arc(cx, cy, outerRadius, 0, Math.PI * 2);
        ctx.fillStyle = '#062c20';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.25)';
        ctx.stroke();

        ctx.fillStyle = 'rgba(209, 250, 229, 0.72)';
        ctx.font = '600 14px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isAdmin ? 'Tambahkan nama peserta' : 'Belum ada daftar peserta', cx, cy - 10);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.75)';
        ctx.font = '400 12px system-ui, -apple-system, sans-serif';
        ctx.fillText(
          isAdmin ? 'untuk mulai mengocok arisan' : 'menunggu diperbarui oleh Admin',
          cx,
          cy + 12,
        );
        ctx.restore();
        return;
      }

      const slice = (Math.PI * 2) / count;

      for (let i = 0; i < count; i++) {
        const start = angle + i * slice;
        const end = start + slice;

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, outerRadius, start, end);
        ctx.closePath();
        ctx.fillStyle = WHEEL_COLORS[i % WHEEL_COLORS.length];
        ctx.fill();
        ctx.lineWidth = count > 30 ? 0.8 : 1.6;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.stroke();

        // Draw participant label radially
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(start + slice / 2);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fefce8';

        const fontSize =
          count <= 8 ? 14 : count <= 14 ? 12.5 : count <= 22 ? 11 : count <= 32 ? 9.5 : 8.2;
        ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
        ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
        ctx.shadowBlur = 3;

        const maxChars = count <= 10 ? 18 : count <= 20 ? 15 : 12;
        ctx.fillText(truncateLabel(participants[i], maxChars), outerRadius - 14, 0);
        ctx.restore();
      }

      // Decorative rim rivets
      const rivetCount = Math.min(Math.max(count, 12), 36);
      for (let r = 0; r < rivetCount; r++) {
        const ra = angle + (r / rivetCount) * Math.PI * 2;
        const rx = cx + Math.cos(ra) * (outerRadius + 1);
        const ry = cy + Math.sin(ra) * (outerRadius + 1);
        ctx.beginPath();
        ctx.arc(rx, ry, 2, 0, Math.PI * 2);
        ctx.fillStyle = r % 2 === 0 ? '#fde68a' : '#fef3c7';
        ctx.fill();
      }

      // Draw subtle confetti particles on top of wheel canvas
      if (confettiRef.current.length > 0) {
        for (const p of confettiRef.current) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
          ctx.restore();
        }
      }

      ctx.restore();
    },
    [participants, isAdmin],
  );

  // Redraw when participants or viewport resizes
  useEffect(() => {
    drawWheel(rotationRef.current);
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      drawWheel(rotationRef.current);
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [drawWheel]);

  // Cleanup animation frames on unmount
  useEffect(() => {
    return () => {
      if (animFrameRef.current !== null) cancelAnimationFrame(animFrameRef.current);
      if (confettiFrameRef.current !== null) cancelAnimationFrame(confettiFrameRef.current);
    };
  }, []);

  const triggerConfetti = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const size = canvas.clientWidth || 340;
    const cx = size / 2;
    const cy = size / 2;
    const colors = ['#fbbf24', '#34d399', '#fef08a', '#10b981', '#38bdf8', '#f59e0b'];

    confettiRef.current = Array.from({ length: 42 }, () => {
      const a = getSecureRandom() * Math.PI * 2;
      const speed = 2.2 + getSecureRandom() * 4.5;
      return {
        x: cx,
        y: cy,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 2.2,
        size: 5 + getSecureRandom() * 5,
        color: colors[Math.floor(getSecureRandom() * colors.length)],
        rotation: getSecureRandom() * Math.PI * 2,
        vr: (getSecureRandom() - 0.5) * 0.25,
        alpha: 1,
      };
    });

    const step = () => {
      const alive: ConfettiParticle[] = [];
      for (const p of confettiRef.current) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.14;
        p.rotation += p.vr;
        p.alpha -= 0.015;
        if (p.alpha > 0.02) alive.push(p);
      }
      confettiRef.current = alive;
      drawWheel(rotationRef.current);
      if (alive.length > 0) {
        confettiFrameRef.current = requestAnimationFrame(step);
      } else {
        confettiFrameRef.current = null;
      }
    };

    if (confettiFrameRef.current !== null) cancelAnimationFrame(confettiFrameRef.current);
    confettiFrameRef.current = requestAnimationFrame(step);
  }, [drawWheel]);

  const handleSpin = () => {
    if (!isAdmin || isSpinning || participants.length === 0) return;
    setListError('');
    setWinnerCandidate(null);
    setConfirmReset(false);

    if (participants.length === 1) {
      setWinnerCandidate({ name: participants[0], index: 0 });
      triggerConfetti();
      return;
    }

    setIsSpinning(true);
    const count = participants.length;
    const slice = (Math.PI * 2) / count;

    // Pick a truly unbiased winner index using Web Crypto API
    const winnerIndex = Math.floor(getSecureRandom() * count);
    // Land safely inside the middle 72% of the winning wedge
    const innerOffset = (0.14 + getSecureRandom() * 0.72) * slice;
    const targetMod = ((-Math.PI / 2 - (winnerIndex * slice + innerOffset)) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);

    const startAngle = rotationRef.current;
    const startMod = ((startAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const extraTurns = (6 + Math.floor(getSecureRandom() * 3)) * Math.PI * 2;
    const delta = extraTurns + ((targetMod - startMod + Math.PI * 2) % (Math.PI * 2));
    const endAngle = startAngle + delta;

    const duration = 4800;
    const startTime = performance.now();

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // easeOutQuint deceleration curve
      const eased = 1 - Math.pow(1 - t, 5);
      const currentAngle = startAngle + delta * eased;
      rotationRef.current = currentAngle;

      const idx = getIndexAtTopPointer(currentAngle, count);
      if (idx >= 0 && idx < count) {
        setActivePointerName(participants[idx]);
      }

      drawWheel(currentAngle);

      if (t < 1) {
        animFrameRef.current = requestAnimationFrame(animate);
      } else {
        rotationRef.current = endAngle;
        const landedIdx = getIndexAtTopPointer(endAngle, count);
        const finalIndex = landedIdx >= 0 ? landedIdx : winnerIndex;
        setActivePointerName(participants[finalIndex] ?? '');
        setWinnerCandidate({ name: participants[finalIndex], index: finalIndex });
        setIsSpinning(false);
        animFrameRef.current = null;
        triggerConfetti();
      }
    };

    animFrameRef.current = requestAnimationFrame(animate);
  };

  const handleAddSingle = (e: FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setListError('');
    const clean = singleName.trim().slice(0, 100);
    if (!clean) return;
    if (participants.length >= 100) {
      setListError('Maksimal 100 nama peserta dalam satu putaran arisan.');
      return;
    }
    const exists = participants.some((p) => p.toLowerCase() === clean.toLowerCase());
    if (exists) {
      setListError(`Nama "${clean}" sudah ada di dalam daftar.`);
      return;
    }
    setSingleName('');
    setWinnerCandidate(null);
    void persist([...participants, clean], winners);
  };

  const handleAddBulk = () => {
    if (!isAdmin) return;
    setListError('');
    const parsed = parseBulkNames(bulkText);
    if (parsed.length === 0) {
      setListError('Masukkan minimal satu nama peserta (pisahkan dengan baris baru atau koma).');
      return;
    }
    const existingLower = new Set(participants.map((p) => p.toLowerCase()));
    const toAdd: string[] = [];
    for (const name of parsed) {
      const key = name.toLowerCase();
      if (!existingLower.has(key)) {
        existingLower.add(key);
        toAdd.push(name);
      }
    }
    if (toAdd.length === 0) {
      setListError('Semua nama yang dimasukkan sudah ada di dalam daftar.');
      return;
    }
    const merged = [...participants, ...toAdd].slice(0, 100);
    setBulkText('');
    setBulkOpen(false);
    setWinnerCandidate(null);
    void persist(merged, winners);
  };

  const handleImportResidents = () => {
    if (!isAdmin) return;
    setListError('');
    if (residentNames.length === 0) return;
    const existingLower = new Set(participants.map((p) => p.toLowerCase()));
    const winnerLower = new Set(winners.map((w) => w.name.toLowerCase()));
    const toAdd: string[] = [];
    for (const rawName of residentNames) {
      const name = rawName.trim().slice(0, 100);
      if (!name) continue;
      const key = name.toLowerCase();
      if (!existingLower.has(key) && !winnerLower.has(key)) {
        existingLower.add(key);
        toAdd.push(name);
      }
    }
    if (toAdd.length === 0) {
      setListError('Semua nama warga terisi sudah ada di daftar peserta atau pemenang.');
      return;
    }
    setWinnerCandidate(null);
    void persist([...participants, ...toAdd].slice(0, 100), winners);
  };

  const handleShuffle = () => {
    if (!isAdmin || participants.length < 2 || isSpinning) return;
    const copy = [...participants];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(getSecureRandom() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setWinnerCandidate(null);
    void persist(copy, winners);
  };

  const handleRemoveParticipant = (index: number) => {
    if (!isAdmin || isSpinning) return;
    const next = participants.filter((_, i) => i !== index);
    setWinnerCandidate(null);
    void persist(next, winners);
  };

  const handleConfirmWinner = () => {
    if (!isAdmin || !winnerCandidate) return;
    const nextParticipants = participants.filter((_, i) => i !== winnerCandidate.index);
    const nextWinners: ArisanWinner[] = [
      ...winners,
      { name: winnerCandidate.name, wonAt: formatWonTimestamp() },
    ].slice(0, 100);
    setWinnerCandidate(null);
    void persist(nextParticipants, nextWinners);
  };

  const handleRestoreWinner = (index: number) => {
    if (!isAdmin || isSpinning) return;
    const target = winners[index];
    if (!target) return;
    const nextWinners = winners.filter((_, i) => i !== index);
    const alreadyIn = participants.some((p) => p.toLowerCase() === target.name.toLowerCase());
    const nextParticipants = alreadyIn
      ? participants
      : [...participants, target.name].slice(0, 100);
    void persist(nextParticipants, nextWinners);
  };

  const handleDeleteWinner = (index: number) => {
    if (!isAdmin || isSpinning) return;
    const nextWinners = winners.filter((_, i) => i !== index);
    void persist(participants, nextWinners);
  };

  const handleResetAll = () => {
    if (!isAdmin) return;
    setConfirmReset(false);
    setWinnerCandidate(null);
    setActivePointerName('');
    void persist([], []);
  };

  return (
    <section className="bg-[#06241b]/65 backdrop-blur-md border border-emerald-400/15 rounded-xl p-5 md:p-6 shadow-lg shadow-black/25 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-emerald-400/10 pb-4">
        <div>
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-300 shrink-0" />
            <span>Spin Arisan Warga</span>
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            {isAdmin
              ? 'Masukkan nama peserta secara manual, putar roda untuk mengocok pemenang secara acak & adil, lalu hapus nama yang sudah dapat dari daftar.'
              : 'Daftar peserta aktif dan riwayat pemenang arisan warga Blok M7 & M8.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#041610]/70 border border-emerald-400/20 text-emerald-200 tabular-nums">
            <Users className="w-3.5 h-3.5 text-emerald-300" />
            {participants.length} Tersisa
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-400/25 text-amber-200 tabular-nums">
            <CheckCircle2 className="w-3.5 h-3.5 text-amber-300" />
            {winners.length} Sudah Dapat
          </span>
        </div>
      </div>

      {/* Mode note for non-admin vs cloud sync */}
      <div className="text-[11px] text-emerald-100/75 bg-[#041610]/50 border border-emerald-400/15 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <span>
          {isAdmin
            ? 'Mode Admin aktif — perubahan daftar peserta & pemenang otomatis tersimpan ke cloud untuk dilihat seluruh warga.'
            : 'Mode lihat saja — hanya Admin yang dapat mengatur daftar nama dan memutar undian arisan.'}
        </span>
        {saving && <span className="text-amber-300 font-medium">Menyimpan ke cloud…</span>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Spin Wheel */}
        <div className="lg:col-span-6 flex flex-col items-center gap-4">
          <div className="relative w-full max-w-[360px] aspect-square flex items-center justify-center">
            {/* Top gold pointer needle */}
            <div
              aria-hidden="true"
              className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 drop-shadow-[0_4px_8px_rgba(0,0,0,0.65)]"
            >
              <svg width="34" height="36" viewBox="0 0 34 36" fill="none">
                <path
                  d="M17 34L4 7C4 4.2 6.2 2 9 2H25C27.8 2 30 4.2 30 7L17 34Z"
                  fill="#fbbf24"
                  stroke="#fef3c7"
                  strokeWidth="2.5"
                />
                <circle cx="17" cy="11" r="3.5" fill="#06241b" />
              </svg>
            </div>

            <canvas
              ref={canvasRef}
              className="w-full h-full block rounded-full shadow-[0_12px_40px_rgba(0,0,0,0.45)]"
            />

            {/* Center hub */}
            {isAdmin ? (
              <button
                type="button"
                onClick={handleSpin}
                disabled={isSpinning || participants.length === 0}
                aria-label="Putar roda arisan"
                className={`absolute z-10 w-[76px] h-[76px] rounded-full font-extrabold text-xs tracking-wider uppercase border-[3px] shadow-xl transition-transform flex flex-col items-center justify-center ${
                  isSpinning || participants.length === 0
                    ? 'bg-[#0b3326] border-amber-300/40 text-amber-100/50 cursor-not-allowed'
                    : 'bg-gradient-to-b from-amber-300 to-amber-500 border-[#fef9c3] text-[#052319] hover:scale-105 active:scale-95 cursor-pointer'
                }`}
              >
                <span>{isSpinning ? 'PUTAR' : 'SPIN'}</span>
              </button>
            ) : (
              <div
                aria-hidden="true"
                className="absolute z-10 w-[72px] h-[72px] rounded-full font-bold text-[10px] tracking-wider uppercase border-[3px] bg-[#0b3326] border-amber-300/40 text-amber-100/75 shadow-xl flex items-center justify-center select-none"
              >
                ARISAN
              </div>
            )}
          </div>

          {/* Live pointer readout during spin (Admin only) */}
          {isAdmin && (
            <div className="min-h-[24px] text-center">
              {isSpinning && activePointerName ? (
                <p className="text-xs font-semibold text-amber-200 tracking-wide">
                  Mengocok: <span className="text-white">{activePointerName}</span>
                </p>
              ) : !winnerCandidate && participants.length > 0 ? (
                <button
                  type="button"
                  onClick={handleSpin}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-[#052319] bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-400 hover:brightness-105 rounded-lg shadow-lg shadow-amber-950/30 transition-all cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Putar Arisan Sekarang
                </button>
              ) : null}
            </div>
          )}

          {/* Winner Result Banner (Admin only) */}
          {isAdmin && winnerCandidate && (
            <div className="w-full rounded-xl bg-gradient-to-br from-amber-500/20 via-emerald-900/60 to-[#041610]/85 border border-amber-300/45 p-4 md:p-5 text-center space-y-3 shadow-lg shadow-black/30">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-amber-400/20 border border-amber-300/40 mx-auto">
                <Trophy className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-amber-200/90">
                  Pemenang Putaran Ini
                </p>
                <p className="text-2xl font-bold text-white mt-1 break-words">
                  {winnerCandidate.name}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleConfirmWinner}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors disabled:opacity-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Hapus dari Daftar &amp; Catat Pemenang
                </button>
                <button
                  type="button"
                  onClick={handleSpin}
                  disabled={isSpinning || participants.length < 2}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-100 bg-white/10 hover:bg-white/15 border border-white/15 rounded-lg transition-colors disabled:opacity-40"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Putar Lagi
                </button>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: Manual List Manager (Admin only) + Winners History */}
        <div className="lg:col-span-6 space-y-4">
          {isAdmin && (
            <>
              {/* Add single name form */}
              <form onSubmit={handleAddSingle} className="space-y-2.5">
                <label className="block text-xs font-medium text-emerald-100/85">
                  Tambah Nama Peserta Manual
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={singleName}
                    maxLength={100}
                    onChange={(e) => {
                      setSingleName(e.target.value);
                      if (listError) setListError('');
                    }}
                    placeholder="Contoh: Bpk. Budi (M7-33)"
                    disabled={isSpinning}
                    className="flex-1 min-w-0 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70 disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={isSpinning || !singleName.trim()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors disabled:opacity-50 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah
                  </button>
                </div>

                {listError && (
                  <p className="text-xs text-red-200 bg-red-500/15 border border-red-400/30 rounded-lg px-3 py-2">
                    {listError}
                  </p>
                )}

                {/* Utility actions row */}
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setBulkOpen((prev) => !prev);
                      setListError('');
                    }}
                    disabled={isSpinning}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-100 bg-white/10 hover:bg-white/15 border border-white/10 rounded-lg transition-colors disabled:opacity-50"
                  >
                    <ClipboardList className="w-3.5 h-3.5" />
                    {bulkOpen ? 'Tutup Input Massal' : 'Input Banyak Nama'}
                  </button>

                  {residentNames.length > 0 && (
                    <button
                      type="button"
                      onClick={handleImportResidents}
                      disabled={isSpinning}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-100 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 rounded-lg transition-colors disabled:opacity-50"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      Isi Nama Warga ({residentNames.length})
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleShuffle}
                    disabled={isSpinning || participants.length < 2}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-100 bg-white/10 hover:bg-white/15 border border-white/10 rounded-lg transition-colors disabled:opacity-40"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    Acak Urutan
                  </button>

                  {(participants.length > 0 || winners.length > 0) &&
                    (confirmReset ? (
                      <div className="inline-flex items-center gap-1.5 ml-auto">
                        <button
                          type="button"
                          onClick={handleResetAll}
                          className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-500 rounded-lg"
                        >
                          Ya, Reset Semua
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmReset(false)}
                          className="px-2 py-1.5 text-xs text-slate-300 hover:text-white"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmReset(true)}
                        disabled={isSpinning}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-200 hover:bg-red-500/20 border border-red-400/20 rounded-lg transition-colors ml-auto disabled:opacity-40"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reset
                      </button>
                    ))}
                </div>
              </form>

              {/* Bulk paste panel */}
              {bulkOpen && (
                <div className="rounded-xl bg-[#041610]/70 border border-emerald-400/20 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-emerald-100">
                      Tempel banyak nama (1 baris per nama atau pisah koma)
                    </p>
                    <button
                      type="button"
                      onClick={() => setBulkOpen(false)}
                      className="text-slate-400 hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    placeholder={'Contoh:\nBpk. Andi\nBpk. Budi\nIbu Siti\nIbu Dewi'}
                    className="w-full px-3 py-2 text-xs text-slate-100 placeholder:text-slate-400 bg-[#06241b]/80 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setBulkOpen(false)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={handleAddBulk}
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg"
                    >
                      Tambahkan ke Daftar
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Active Participant List */}
          <div className="rounded-xl bg-[#041610]/55 border border-emerald-400/15 overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-emerald-400/10 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-emerald-100">
                Daftar Peserta Aktif ({participants.length})
              </h3>
              {isAdmin && (
                <span className="text-[11px] text-slate-400">
                  Maks. 100 nama
                </span>
              )}
            </div>
            {participants.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs text-slate-400">
                {isAdmin
                  ? 'Belum ada nama peserta. Tambahkan nama secara manual di atas.'
                  : 'Belum ada daftar peserta arisan yang ditampilkan.'}
              </div>
            ) : (
              <ul className="max-h-56 overflow-y-auto divide-y divide-emerald-400/10">
                {participants.map((name, idx) => (
                  <li
                    key={`${name}-${idx}`}
                    className={`px-3.5 py-2 flex items-center justify-between gap-2 text-xs ${
                      isAdmin && winnerCandidate?.index === idx
                        ? 'bg-amber-500/20 text-amber-100'
                        : 'hover:bg-white/5 text-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: WHEEL_COLORS[idx % WHEEL_COLORS.length] }}
                      />
                      <span className="truncate font-medium">{name}</span>
                    </div>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleRemoveParticipant(idx)}
                        disabled={isSpinning}
                        aria-label={`Hapus ${name}`}
                        title={`Hapus ${name}`}
                        className="p-1 text-red-300/80 hover:text-red-200 hover:bg-red-500/20 rounded-md transition-colors disabled:opacity-40 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Winners / Sudah Dapat List */}
          <div className="rounded-xl bg-[#041610]/55 border border-amber-400/20 overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-amber-400/15 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-amber-200 flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-amber-300" />
                <span>Sudah Dapat / Pemenang ({winners.length})</span>
              </h3>
            </div>
            {winners.length === 0 ? (
              <div className="px-4 py-5 text-center text-xs text-slate-400">
                Belum ada pemenang yang tercatat.
              </div>
            ) : (
              <ul className="max-h-48 overflow-y-auto divide-y divide-amber-400/10">
                {winners.map((w, idx) => (
                  <li
                    key={`${w.name}-${idx}`}
                    className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs hover:bg-white/5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-5 h-5 rounded-full bg-amber-500/20 border border-amber-400/35 text-amber-200 text-[10px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="font-medium text-slate-100 truncate">{w.name}</p>
                        {w.wonAt && (
                          <p className="text-[10px] text-slate-400">{w.wonAt}</p>
                        )}
                      </div>
                    </div>
                    {isAdmin && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleRestoreWinner(idx)}
                          disabled={isSpinning}
                          title="Kembalikan ke daftar roda"
                          aria-label={`Kembalikan ${w.name} ke daftar`}
                          className="p-1 text-emerald-300/85 hover:text-emerald-200 hover:bg-emerald-500/20 rounded-md transition-colors disabled:opacity-40"
                        >
                          <Undo2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteWinner(idx)}
                          disabled={isSpinning}
                          title="Hapus dari riwayat pemenang"
                          aria-label={`Hapus ${w.name} dari pemenang`}
                          className="p-1 text-red-300/80 hover:text-red-200 hover:bg-red-500/20 rounded-md transition-colors disabled:opacity-40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
