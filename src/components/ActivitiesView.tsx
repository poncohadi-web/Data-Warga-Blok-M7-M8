import { useState, type FormEvent } from 'react';
import { CalendarCheck, Edit3, MapPin, Plus, Trash2, X } from 'lucide-react';
import {
  FIELD_LIMITS,
  type ActivityCategory,
  type ActivityDoc,
} from '../types';

interface ActivitiesViewProps {
  activities: ActivityDoc[];
  isAdmin: boolean;
  saving: boolean;
  onSaveActivity: (input: {
    id: string;
    title: string;
    schedule: string;
    location: string;
    description: string;
    category: ActivityCategory;
    isPersisted: boolean;
  }) => Promise<void>;
  onDeleteActivity: (id: string) => Promise<void>;
}

const CATEGORY_LABEL: Record<ActivityCategory, string> = {
  ARISAN: 'Arisan Warga',
  KERJA_BHAKTI: 'Kerja Bhakti',
  RAPAT: 'Rapat RT',
  LAINNYA: 'Kegiatan Lain',
};

function makeSlugId(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
  return `${base || 'kegiatan'}-${Date.now().toString(36)}`;
}

export function ActivitiesView({
  activities,
  isAdmin,
  saving,
  onSaveActivity,
  onDeleteActivity,
}: ActivitiesViewProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ActivityDoc | null>(null);
  const [title, setTitle] = useState('');
  const [schedule, setSchedule] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ActivityCategory>('ARISAN');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setSchedule('');
    setLocation('');
    setDescription('');
    setCategory('ARISAN');
    setError('');
    setFormOpen(true);
  };

  const openEdit = (act: ActivityDoc) => {
    setEditing(act);
    setTitle(act.title);
    setSchedule(act.schedule);
    setLocation(act.location);
    setDescription(act.description);
    setCategory(act.category);
    setError('');
    setFormOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!title.trim() || !schedule.trim()) {
      setError('Nama kegiatan dan jadwal wajib diisi.');
      return;
    }
    try {
      await onSaveActivity({
        id: editing ? editing.id : makeSlugId(title),
        title: title.trim(),
        schedule: schedule.trim(),
        location: location.trim(),
        description: description.trim(),
        category,
        isPersisted: Boolean(editing?.isPersisted),
      });
      setFormOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan kegiatan.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white/60 backdrop-blur-md border border-white/70 rounded-xl p-5 md:p-6 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Kegiatan Rutin Warga
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Jadwal arisan bulanan, kerja bhakti lingkungan, dan pertemuan warga Blok M7 &amp; M8
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Kegiatan
          </button>
        )}
      </div>

      {formOpen && isAdmin && (
        <form
          onSubmit={handleSubmit}
          className="bg-white/65 backdrop-blur-md border border-white/70 rounded-xl p-5 md:p-6 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              {editing ? 'Edit Kegiatan' : 'Tambah Kegiatan Baru'}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {error && (
            <p className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Nama Kegiatan
              </label>
              <input
                type="text"
                value={title}
                maxLength={FIELD_LIMITS.activityTitleMax}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Arisan Warga"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ActivityCategory)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="ARISAN">Arisan Warga</option>
                <option value="KERJA_BHAKTI">Kerja Bhakti</option>
                <option value="RAPAT">Rapat RT</option>
                <option value="LAINNYA">Kegiatan Lain</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Jadwal Rutin
              </label>
              <input
                type="text"
                value={schedule}
                maxLength={FIELD_LIMITS.activityScheduleMax}
                onChange={(e) => setSchedule(e.target.value)}
                placeholder="Setiap Minggu ke-1"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Lokasi
              </label>
              <input
                type="text"
                value={location}
                maxLength={FIELD_LIMITS.activityLocationMax}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Blok M7–M9 / Pusat Pompa Air"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Keterangan
              </label>
              <input
                type="text"
                value={description}
                maxLength={FIELD_LIMITS.activityDescriptionMax}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Catatan singkat untuk warga"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg disabled:opacity-50"
            >
              {saving ? 'Menyimpan...' : 'Simpan Kegiatan'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white/60 backdrop-blur-md border border-white/70 rounded-xl divide-y divide-emerald-900/10 shadow-xs">
        {activities.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada jadwal kegiatan tercatat.
          </div>
        ) : (
          activities.map((act) => (
            <div
              key={act.id}
              className="p-5 md:p-6 flex flex-col md:flex-row md:items-start md:justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <p className="text-xs text-slate-500">
                  {CATEGORY_LABEL[act.category]}
                </p>
                <h3 className="text-base font-semibold text-slate-900">
                  {act.title}
                </h3>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 pt-0.5">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    {act.schedule}
                  </span>
                  {act.location && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {act.location}
                    </span>
                  )}
                </div>
                {act.description && (
                  <p className="text-sm text-slate-600 pt-1 leading-relaxed max-w-2xl">
                    {act.description}
                  </p>
                )}
              </div>

              {isAdmin && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(act)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  {act.isPersisted &&
                    (confirmDeleteId === act.id ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteActivity(act.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg"
                        >
                          Hapus
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 text-xs text-slate-600 hover:text-slate-900"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(act.id)}
                        aria-label={`Hapus ${act.title}`}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
