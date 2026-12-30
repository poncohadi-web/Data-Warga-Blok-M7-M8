import { useState, type FormEvent } from 'react';
import { Calendar, CalendarCheck, Clock, Edit3, MapPin, Plus, Trash2, X } from 'lucide-react';
import {
  FIELD_LIMITS,
  formatEventDateLabel,
  type ActivityCategory,
  type ActivityDoc,
  type ArisanStateDoc,
  type ArisanWinner,
} from '../types';
import { ArisanSpinWheel } from './ArisanSpinWheel';

interface ActivitiesViewProps {
  activities: ActivityDoc[];
  arisanState: ArisanStateDoc;
  residentNames: string[];
  isAdmin: boolean;
  saving: boolean;
  savingArisan: boolean;
  onSaveActivity: (input: {
    id: string;
    title: string;
    schedule: string;
    eventDate: string;
    eventTime: string;
    location: string;
    description: string;
    category: ActivityCategory;
    isPersisted: boolean;
  }) => Promise<void>;
  onDeleteActivity: (id: string) => Promise<void>;
  onSaveArisanState: (participants: string[], winners: ArisanWinner[]) => Promise<void>;
}

const CATEGORY_LABEL: Record<ActivityCategory, string> = {
  ARISAN: 'Arisan Warga',
  KERJA_BHAKTI: 'Kerja Bhakti',
  RAPAT: 'Rapat Warga',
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
  arisanState,
  residentNames,
  isAdmin,
  saving,
  savingArisan,
  onSaveActivity,
  onDeleteActivity,
  onSaveArisanState,
}: ActivitiesViewProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ActivityDoc | null>(null);
  const [title, setTitle] = useState('');
  const [schedule, setSchedule] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ActivityCategory>('ARISAN');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setSchedule('');
    setEventDate('');
    setEventTime('');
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
    setEventDate(act.eventDate ?? '');
    setEventTime(act.eventTime ?? '');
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
        eventDate: eventDate.trim(),
        eventTime: eventTime.trim(),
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
      <div className="bg-[#06241b]/65 backdrop-blur-md border border-emerald-400/15 rounded-xl p-5 md:p-6 flex flex-wrap items-center justify-between gap-4 shadow-lg shadow-black/25">
        <div>
          <h2 className="text-base font-semibold text-white">
            Kegiatan Rutin Warga
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Jadwal arisan bulanan, kerja bhakti lingkungan, dan pertemuan warga Blok M7 &amp; M8
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Kegiatan
          </button>
        )}
      </div>

      {formOpen && isAdmin && (
        <form
          onSubmit={handleSubmit}
          className="bg-[#06241b]/70 backdrop-blur-md border border-emerald-400/20 rounded-xl p-5 md:p-6 space-y-4 shadow-lg shadow-black/25"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              {editing ? 'Edit Kegiatan' : 'Tambah Kegiatan Baru'}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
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

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-emerald-100/80 mb-1">
                Nama Kegiatan
              </label>
              <input
                type="text"
                value={title}
                maxLength={FIELD_LIMITS.activityTitleMax}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Arisan Warga"
                className="w-full px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-emerald-100/80 mb-1">
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ActivityCategory)}
                className="w-full px-3 py-2 text-sm text-slate-100 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
              >
                <option value="ARISAN" className="bg-[#06241b] text-slate-100">Arisan Warga</option>
                <option value="KERJA_BHAKTI" className="bg-[#06241b] text-slate-100">Kerja Bhakti</option>
                <option value="RAPAT" className="bg-[#06241b] text-slate-100">Rapat Warga</option>
                <option value="LAINNYA" className="bg-[#06241b] text-slate-100">Kegiatan Lain</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-emerald-100/80 mb-1">
                Jadwal Rutin
              </label>
              <input
                type="text"
                value={schedule}
                maxLength={FIELD_LIMITS.activityScheduleMax}
                onChange={(e) => setSchedule(e.target.value)}
                placeholder="Setiap Minggu ke-1"
                className="w-full px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-emerald-100/80 mb-1">
                Tanggal
              </label>
              <input
                type="date"
                value={eventDate}
                maxLength={FIELD_LIMITS.activityEventDateMax}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full px-3 py-2 text-sm text-slate-100 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70 [color-scheme:dark]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-emerald-100/80 mb-1">
                Waktu
              </label>
              <input
                type="text"
                value={eventTime}
                maxLength={FIELD_LIMITS.activityEventTimeMax}
                onChange={(e) => setEventTime(e.target.value)}
                placeholder="Contoh: 08:00 - 11:00 WIB"
                className="w-full px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-emerald-100/80 mb-1">
                Lokasi
              </label>
              <input
                type="text"
                value={location}
                maxLength={FIELD_LIMITS.activityLocationMax}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Blok M7–M8 / Pusat Pompa Air"
                className="w-full px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-emerald-100/80 mb-1">
              Keterangan
            </label>
            <input
              type="text"
              value={description}
              maxLength={FIELD_LIMITS.activityDescriptionMax}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Catatan singkat untuk warga"
              className="w-full px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 bg-[#041610]/70 border border-emerald-400/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
            />
          </div>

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
              {saving ? 'Menyimpan...' : 'Simpan Kegiatan'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-[#06241b]/65 backdrop-blur-md border border-emerald-400/15 rounded-xl divide-y divide-emerald-400/10 shadow-lg shadow-black/25">
        {activities.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            Belum ada jadwal kegiatan tercatat.
          </div>
        ) : (
          activities.map((act) => (
            <div
              key={act.id}
              className="p-5 md:p-6 flex flex-col md:flex-row md:items-start md:justify-between gap-4"
            >
              <div className="space-y-2.5 min-w-0 flex-1">
                <div>
                  <p className="text-xs text-emerald-300/80">
                    {CATEGORY_LABEL[act.category]}
                  </p>
                  <h3 className="text-base font-semibold text-white">
                    {act.title}
                  </h3>
                  <p className="inline-flex items-center gap-1.5 text-xs text-emerald-200/85 mt-1">
                    <CalendarCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                    <span>{act.schedule}</span>
                  </p>
                </div>

                {/* Structured 3-column details: Tanggal, Waktu, Lokasi */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 max-w-3xl">
                  <div className="rounded-lg bg-[#041610]/55 border border-emerald-400/15 px-3 py-2">
                    <p className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-300/80">
                      <Calendar className="w-3.5 h-3.5 shrink-0" />
                      <span>Tanggal</span>
                    </p>
                    <p className={`text-xs mt-1 ${act.eventDate ? 'text-slate-100 font-medium' : 'text-slate-400 italic'}`}>
                      {act.eventDate ? formatEventDateLabel(act.eventDate) : 'Belum ditentukan'}
                    </p>
                  </div>

                  <div className="rounded-lg bg-[#041610]/55 border border-emerald-400/15 px-3 py-2">
                    <p className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-300/80">
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span>Waktu</span>
                    </p>
                    <p className={`text-xs mt-1 ${act.eventTime ? 'text-slate-100 font-medium' : 'text-slate-400 italic'}`}>
                      {act.eventTime || 'Belum ditentukan'}
                    </p>
                  </div>

                  <div className="rounded-lg bg-[#041610]/55 border border-emerald-400/15 px-3 py-2">
                    <p className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-300/80">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>Lokasi</span>
                    </p>
                    <p className={`text-xs mt-1 ${act.location ? 'text-slate-100 font-medium' : 'text-slate-400 italic'}`}>
                      {act.location || 'Belum ditentukan'}
                    </p>
                  </div>
                </div>

                {act.description && (
                  <p className="text-sm text-slate-300 pt-0.5 leading-relaxed max-w-3xl">
                    {act.description}
                  </p>
                )}
              </div>

              {isAdmin && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(act)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-100 bg-white/10 hover:bg-white/15 border border-white/10 rounded-lg transition-colors"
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
                          className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-500 rounded-lg"
                        >
                          Hapus
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 text-xs text-slate-300 hover:text-white"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(act.id)}
                        aria-label={`Hapus ${act.title}`}
                        className="p-1.5 text-red-300 hover:bg-red-500/20 rounded-lg transition-colors"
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

      <ArisanSpinWheel
        arisanState={arisanState}
        residentNames={residentNames}
        isAdmin={isAdmin}
        saving={savingArisan}
        onSaveArisanState={onSaveArisanState}
      />
    </div>
  );
}
