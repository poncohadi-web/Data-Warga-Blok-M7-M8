import { useMemo, useState, type FormEvent } from 'react';
import {
  Calendar,
  Edit3,
  ExternalLink,
  Image as ImageIcon,
  Play,
  Plus,
  Search,
  Trash2,
  Video,
  X,
  Youtube,
} from 'lucide-react';
import {
  EVENT_DATE_PATTERN,
  FIELD_LIMITS,
  HTTPS_URL_PATTERN,
  extractYouTubeVideoId,
  formatEventDateLabel,
  isDirectVideoFileUrl,
  resolvePhotoPreviewUrl,
  type DocumentationDoc,
  type DocumentationMediaType,
} from '../types';
import type { SaveDocumentationInput } from '../services/firestoreService';

interface DocumentationViewProps {
  items: DocumentationDoc[];
  isAdmin: boolean;
  saving: boolean;
  onSaveItem: (input: SaveDocumentationInput) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
}

type MediaFilter = 'ALL' | 'PHOTO' | 'VIDEO_ALL';

const MEDIA_LABEL: Record<DocumentationMediaType, string> = {
  PHOTO: 'Foto',
  YOUTUBE: 'YouTube',
  VIDEO: 'Video',
};

function makeDocSlugId(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
  return `dok-${base || 'media'}-${Date.now().toString(36)}`;
}

function MediaCardPreview({
  item,
  playing,
  onPlay,
  onOpenLightbox,
}: {
  item: DocumentationDoc;
  playing: boolean;
  onPlay: () => void;
  onOpenLightbox: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  if (item.mediaType === 'YOUTUBE') {
    const videoId = extractYouTubeVideoId(item.mediaUrl);
    if (!videoId) {
      return (
        <a
          href={item.mediaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="relative aspect-video w-full bg-[#041610]/80 flex flex-col items-center justify-center gap-2 text-red-300 hover:text-red-200 transition-colors"
        >
          <Youtube className="w-9 h-9" />
          <span className="text-xs font-medium inline-flex items-center gap-1">
            Buka Video YouTube <ExternalLink className="w-3.5 h-3.5" />
          </span>
        </a>
      );
    }

    if (playing) {
      return (
        <div className="relative aspect-video w-full bg-black">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
            title={item.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
            className="w-full h-full border-0"
          />
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={onPlay}
        aria-label={`Putar video ${item.title}`}
        className="group relative aspect-video w-full bg-[#041610] overflow-hidden block text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
      >
        <img
          src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}
          alt={item.title}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <span className="absolute inset-0 bg-black/30 group-hover:bg-black/20 transition-colors flex items-center justify-center">
          <span className="w-12 h-12 rounded-full bg-red-600/95 group-hover:bg-red-500 flex items-center justify-center shadow-lg transition-transform group-hover:scale-105">
            <Play className="w-5 h-5 text-white fill-white ml-0.5" />
          </span>
        </span>
      </button>
    );
  }

  if (item.mediaType === 'VIDEO') {
    if (isDirectVideoFileUrl(item.mediaUrl)) {
      return (
        <div className="relative aspect-video w-full bg-black">
          <video
            src={item.mediaUrl}
            controls
            preload="metadata"
            className="w-full h-full object-contain bg-black"
          />
        </div>
      );
    }
    return (
      <a
        href={item.mediaUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="group relative aspect-video w-full bg-[#041610]/80 flex flex-col items-center justify-center gap-2 text-emerald-200 hover:bg-[#041610]/60 transition-colors"
      >
        <span className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center group-hover:scale-105 transition-transform">
          <Play className="w-5 h-5 text-emerald-300 fill-emerald-300/80 ml-0.5" />
        </span>
        <span className="text-xs font-medium inline-flex items-center gap-1">
          Tonton Video <ExternalLink className="w-3.5 h-3.5" />
        </span>
      </a>
    );
  }

  // PHOTO
  const previewUrl = resolvePhotoPreviewUrl(item.mediaUrl);
  if (!previewUrl || imgFailed) {
    return (
      <a
        href={item.mediaUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="relative aspect-video w-full bg-[#041610]/80 flex flex-col items-center justify-center gap-2 text-slate-300 hover:text-white transition-colors px-4 text-center"
      >
        <ImageIcon className="w-8 h-8 text-emerald-300/60" />
        <span className="text-xs font-medium inline-flex items-center gap-1">
          Pratinjau tidak tersedia · Buka tautan <ExternalLink className="w-3 h-3" />
        </span>
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={onOpenLightbox}
      aria-label={`Perbesar foto ${item.title}`}
      className="group relative aspect-video w-full bg-[#041610] overflow-hidden block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
    >
      <img
        src={previewUrl}
        alt={item.title}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
      />
      <span className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors" />
    </button>
  );
}

export function DocumentationView({
  items,
  isAdmin,
  saving,
  onSaveItem,
  onDeleteItem,
}: DocumentationViewProps) {
  const [filter, setFilter] = useState<MediaFilter>('ALL');
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<DocumentationDoc | null>(null);

  const [title, setTitle] = useState('');
  const [mediaType, setMediaType] = useState<DocumentationMediaType>('PHOTO');
  const [mediaUrl, setMediaUrl] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [playingIds, setPlayingIds] = useState<Record<string, boolean>>({});
  const [lightboxItem, setLightboxItem] = useState<DocumentationDoc | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === 'PHOTO' && item.mediaType !== 'PHOTO') return false;
      if (filter === 'VIDEO_ALL' && item.mediaType === 'PHOTO') return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.eventDate.toLowerCase().includes(q)
      );
    });
  }, [items, filter, search]);

  const photoCount = items.filter((i) => i.mediaType === 'PHOTO').length;
  const videoCount = items.filter((i) => i.mediaType !== 'PHOTO').length;

  const openCreate = (defaultType: DocumentationMediaType = 'PHOTO') => {
    setEditing(null);
    setTitle('');
    setMediaType(defaultType);
    setMediaUrl('');
    setEventDate('');
    setDescription('');
    setError('');
    setFormOpen(true);
  };

  const openEdit = (item: DocumentationDoc) => {
    setEditing(item);
    setTitle(item.title);
    setMediaType(item.mediaType);
    setMediaUrl(item.mediaUrl);
    setEventDate(item.eventDate);
    setDescription(item.description);
    setError('');
    setFormOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanTitle = title.trim();
    const cleanUrl = mediaUrl.trim();
    const cleanDate = eventDate.trim();

    if (!cleanTitle) {
      setError('Judul dokumentasi wajib diisi.');
      return;
    }
    if (!HTTPS_URL_PATTERN.test(cleanUrl) || cleanUrl.length < 8) {
      setError('Tautan wajib diawali https:// tanpa spasi.');
      return;
    }
    if (mediaType === 'YOUTUBE' && !extractYouTubeVideoId(cleanUrl)) {
      setError('Link YouTube tidak valid. Contoh: https://www.youtube.com/watch?v=... atau https://youtu.be/...');
      return;
    }
    if (!EVENT_DATE_PATTERN.test(cleanDate)) {
      setError('Format tanggal kegiatan tidak valid.');
      return;
    }

    try {
      await onSaveItem({
        id: editing ? editing.id : makeDocSlugId(cleanTitle),
        title: cleanTitle,
        mediaType,
        mediaUrl: cleanUrl,
        description: description.trim(),
        eventDate: cleanDate,
        isPersisted: Boolean(editing?.isPersisted),
      });
      setFormOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan dokumentasi.');
    }
  };

  const liveYoutubeId =
    mediaType === 'YOUTUBE' ? extractYouTubeVideoId(mediaUrl) : null;
  const livePhotoPreview =
    mediaType === 'PHOTO' && HTTPS_URL_PATTERN.test(mediaUrl.trim())
      ? resolvePhotoPreviewUrl(mediaUrl)
      : '';

  return (
    <div className="space-y-4">
      {/* Header Card */}
      <div className="bg-[#06241b]/65 backdrop-blur-md border border-emerald-400/15 rounded-xl p-5 md:p-6 flex flex-wrap items-center justify-between gap-4 shadow-lg shadow-black/25">
        <div>
          <h2 className="text-base font-semibold text-white">
            Dokumentasi Kegiatan Warga
          </h2>
          <p className="text-xs text-slate-300 mt-0.5 tabular-nums">
            {photoCount} foto <span aria-hidden="true">·</span> {videoCount} video &amp; YouTube lingkungan Blok M7 &amp; M8
          </p>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openCreate('PHOTO')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-100 bg-white/10 hover:bg-white/15 border border-white/10 rounded-lg transition-colors whitespace-nowrap"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              Tambah Foto
            </button>
            <button
              type="button"
              onClick={() => openCreate('YOUTUBE')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Video / YouTube
            </button>
          </div>
        )}
      </div>

      {/* Add / Edit Form (Admin only) */}
      {formOpen && isAdmin && (
        <form
          onSubmit={handleSubmit}
          className="bg-[#06241b]/70 backdrop-blur-md border border-emerald-400/20 rounded-xl p-5 md:p-6 space-y-4 shadow-lg shadow-black/25"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              {editing ? 'Edit Dokumentasi' : 'Tambah Dokumentasi Baru'}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Tutup form dokumentasi"
              className="text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {error && (
            <p className="text-xs text-red-200 bg-red-500/15 border border-red-400/30 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-emerald-100/80 mb-1">
                Jenis Media
              </label>
              <select
                value={mediaType}
                onChange={(e) => setMediaType(e.target.value as DocumentationMediaType)}
                className="w-full px-3 py-2 text-sm text-slate-100 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
              >
                <option value="PHOTO" className="bg-[#06241b] text-slate-100">Foto</option>
                <option value="YOUTUBE" className="bg-[#06241b] text-slate-100">Link YouTube</option>
                <option value="VIDEO" className="bg-[#06241b] text-slate-100">Video (URL Langsung)</option>
              </select>
            </div>

            <div className="md:col-span-6">
              <label className="block text-xs font-medium text-emerald-100/80 mb-1">
                Judul Dokumentasi
              </label>
              <input
                type="text"
                value={title}
                maxLength={FIELD_LIMITS.docTitleMax}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Kerja Bhakti Mingguan Blok M7–M8"
                className="w-full px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-emerald-100/80 mb-1">
                Tanggal (opsional)
              </label>
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono text-slate-100 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70 [color-scheme:dark]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-emerald-100/80 mb-1">
                {mediaType === 'PHOTO'
                  ? 'URL Foto (HTTPS / Google Drive)'
                  : mediaType === 'YOUTUBE'
                    ? 'Link Video YouTube'
                    : 'URL Video (HTTPS / .mp4 / .webm)'}
              </label>
              <input
                type="url"
                value={mediaUrl}
                maxLength={FIELD_LIMITS.docUrlMax}
                onChange={(e) => setMediaUrl(e.target.value)}
                placeholder={
                  mediaType === 'PHOTO'
                    ? 'https://drive.google.com/file/d/.../view'
                    : mediaType === 'YOUTUBE'
                      ? 'https://www.youtube.com/watch?v=...'
                      : 'https://contoh.com/video-kegiatan.mp4'
                }
                className="w-full px-3 py-2 text-sm font-mono text-slate-100 placeholder:text-slate-400 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                {mediaType === 'PHOTO'
                  ? 'Gunakan tautan gambar https:// langsung atau tautan berbagi publik Google Drive.'
                  : mediaType === 'YOUTUBE'
                    ? 'Mendukung tautan youtube.com/watch?v=..., youtu.be/..., dan YouTube Shorts.'
                    : 'Gunakan tautan https:// file video (.mp4 / .webm) atau tautan halaman video publik.'}
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-emerald-100/80 mb-1">
                Keterangan (opsional)
              </label>
              <input
                type="text"
                value={description}
                maxLength={FIELD_LIMITS.docDescriptionMax}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Catatan singkat mengenai kegiatan"
                className="w-full px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
              />
            </div>
          </div>

          {(liveYoutubeId || livePhotoPreview) && (
            <div className="pt-1">
              <p className="text-[11px] text-emerald-200/80 mb-1.5">Pratinjau cepat:</p>
              <div className="w-56 aspect-video rounded-lg overflow-hidden border border-emerald-400/20 bg-[#041610]">
                <img
                  src={
                    liveYoutubeId
                      ? `https://i.ytimg.com/vi/${liveYoutubeId}/hqdefault.jpg`
                      : livePhotoPreview
                  }
                  alt="Pratinjau dokumentasi"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-emerald-100 bg-white/10 hover:bg-white/15 border border-white/10 rounded-lg"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg disabled:opacity-50"
            >
              {saving ? 'Menyimpan...' : 'Simpan Dokumentasi'}
            </button>
          </div>
        </form>
      )}

      {/* Filter & Search Bar */}
      <div className="bg-[#06241b]/65 backdrop-blur-md border border-emerald-400/15 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-lg shadow-black/25">
        <div className="flex items-center gap-1 p-1 bg-[#041610]/65 border border-emerald-400/15 rounded-lg">
          {(
            [
              { id: 'ALL', label: `Semua (${items.length})` },
              { id: 'PHOTO', label: `Foto (${photoCount})` },
              { id: 'VIDEO_ALL', label: `Video & YouTube (${videoCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-emerald-500/25 text-emerald-100 border border-emerald-400/40 shadow-xs'
                  : 'text-slate-300 hover:text-white border border-transparent'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul atau keterangan..."
            className="w-full pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
          />
        </div>
      </div>

      {/* Gallery Grid */}
      {filtered.length === 0 ? (
        <div className="bg-[#06241b]/65 backdrop-blur-md border border-emerald-400/15 rounded-xl p-10 text-center space-y-2 shadow-lg shadow-black/25">
          <ImageIcon className="w-8 h-8 text-emerald-300/60 mx-auto" />
          <p className="text-sm font-medium text-white">
            {items.length === 0
              ? 'Belum ada dokumentasi foto atau video.'
              : 'Tidak ada dokumentasi yang cocok dengan filter.'}
          </p>
          <p className="text-xs text-slate-300 max-w-md mx-auto">
            {items.length === 0
              ? isAdmin
                ? 'Klik tombol "Tambah Foto" atau "Tambah Video / YouTube" di atas untuk mengarsipkan kegiatan warga Blok M7 & M8.'
                : 'Dokumentasi foto dan video kegiatan warga akan tampil di sini setelah ditambahkan oleh Admin.'
              : 'Coba ubah filter jenis media atau kata kunci pencarian.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const isVideo = item.mediaType === 'VIDEO';
            const isYoutube = item.mediaType === 'YOUTUBE';
            const dateLabel = formatEventDateLabel(item.eventDate);
            return (
              <article
                key={item.id}
                className="bg-[#06241b]/65 backdrop-blur-md border border-emerald-400/15 rounded-xl overflow-hidden flex flex-col shadow-lg shadow-black/25"
              >
                <MediaCardPreview
                  item={item}
                  playing={Boolean(playingIds[item.id])}
                  onPlay={() =>
                    setPlayingIds((prev) => ({ ...prev, [item.id]: true }))
                  }
                  onOpenLightbox={() => setLightboxItem(item)}
                />

                <div className="p-4 flex-1 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        isYoutube
                          ? 'text-red-300'
                          : isVideo
                            ? 'text-sky-300'
                            : 'text-emerald-300'
                      }`}
                    >
                      {isYoutube ? (
                        <Youtube className="w-3.5 h-3.5" />
                      ) : isVideo ? (
                        <Video className="w-3.5 h-3.5" />
                      ) : (
                        <ImageIcon className="w-3.5 h-3.5" />
                      )}
                      {MEDIA_LABEL[item.mediaType]}
                    </span>
                    {dateLabel && (
                      <span className="inline-flex items-center gap-1 text-slate-400">
                        <Calendar className="w-3 h-3" />
                        {dateLabel}
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm font-semibold text-white leading-snug">
                    {item.title}
                  </h3>

                  {item.description && (
                    <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">
                      {item.description}
                    </p>
                  )}

                  <div className="mt-auto pt-3 border-t border-emerald-400/10 flex items-center justify-between gap-2">
                    <a
                      href={item.mediaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-emerald-300 hover:text-emerald-200"
                    >
                      <span>{isYoutube ? 'Buka di YouTube' : 'Buka Tautan'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>

                    {isAdmin && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          aria-label={`Edit ${item.title}`}
                          className="p-1.5 text-emerald-100 bg-white/10 hover:bg-white/15 border border-white/10 rounded-md transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {item.isPersisted &&
                          (confirmDeleteId === item.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={async () => {
                                  await onDeleteItem(item.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2 py-1 text-[11px] font-semibold text-white bg-red-600 hover:bg-red-500 rounded-md"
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
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              aria-label={`Hapus ${item.title}`}
                              className="p-1.5 text-red-300 hover:bg-red-500/20 rounded-md transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ))}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Photo Lightbox Modal */}
      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          onClick={() => setLightboxItem(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#06241b]/95 border border-emerald-400/20 rounded-xl max-w-4xl w-full overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-3.5 border-b border-emerald-400/15 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-white truncate">
                  {lightboxItem.title}
                </h3>
                {lightboxItem.eventDate && (
                  <p className="text-xs text-slate-300 mt-0.5">
                    {formatEventDateLabel(lightboxItem.eventDate)}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                aria-label="Tutup pratinjau foto"
                className="text-slate-300 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-black flex items-center justify-center max-h-[72vh] overflow-hidden">
              <img
                src={resolvePhotoPreviewUrl(lightboxItem.mediaUrl)}
                alt={lightboxItem.title}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[72vh] object-contain"
              />
            </div>
            {lightboxItem.description && (
              <p className="px-5 py-3 text-xs text-slate-200 leading-relaxed border-t border-emerald-400/15">
                {lightboxItem.description}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
