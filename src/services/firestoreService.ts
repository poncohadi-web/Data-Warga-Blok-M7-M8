import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_ACTIVITIES,
  DEFAULT_CONFIG,
  DEFAULT_DOCUMENTATIONS,
  DEFAULT_PLOTS,
  DEFAULT_RESIDENTS,
} from '../data/defaultLayout';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  EMAIL_ID_PATTERN,
  EVENT_DATE_PATTERN,
  FIELD_LIMITS,
  HTTPS_URL_PATTERN,
  ID_PATTERN,
  PERIOD_PATTERN,
  PLOT_NUMBER_PATTERN,
  extractYouTubeVideoId,
  type ActivityCategory,
  type ActivityDoc,
  type AdminEmailDoc,
  type ArisanStateDoc,
  type ArisanWinner,
  type BlockId,
  type CommunityConfig,
  type DocumentationDoc,
  type DocumentationMediaType,
  type DueDoc,
  type FinanceEntryDoc,
  type FinanceEntryType,
  type PlotDoc,
  type PlotStatus,
  type ResidentDoc,
} from '../types';

const QUERY_LIMIT = 100;

function sanitizeStr(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function isValidId(id: string): boolean {
  return id.length >= 1 && id.length <= FIELD_LIMITS.idMax && ID_PATTERN.test(id);
}

export async function fetchCommunityConfig(): Promise<CommunityConfig> {
  const path = 'config/community';
  try {
    const snap = await getDoc(doc(db, 'config', 'community'));
    if (!snap.exists()) return DEFAULT_CONFIG;
    const data = snap.data();
    return {
      id: 'community',
      name: typeof data.name === 'string' ? data.name : DEFAULT_CONFIG.name,
      kasMonthlyAmount:
        typeof data.kasMonthlyAmount === 'number'
          ? data.kasMonthlyAmount
          : DEFAULT_CONFIG.kasMonthlyAmount,
      sosialMonthlyAmount:
        typeof data.sosialMonthlyAmount === 'number'
          ? data.sosialMonthlyAmount
          : DEFAULT_CONFIG.sosialMonthlyAmount,
      visibility: 'public',
      ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCommunityConfig(
  uid: string,
  payload: { name: string; kasMonthlyAmount: number; sosialMonthlyAmount: number },
  existsInDb: boolean,
): Promise<CommunityConfig> {
  const path = 'config/community';
  const cleanName = sanitizeStr(payload.name, FIELD_LIMITS.configNameMax) || DEFAULT_CONFIG.name;
  const kasMonthlyAmount = clampNumber(payload.kasMonthlyAmount, 0, FIELD_LIMITS.maxAmount);
  const sosialMonthlyAmount = clampNumber(payload.sosialMonthlyAmount, 0, FIELD_LIMITS.maxAmount);

  try {
    const ref = doc(db, 'config', 'community');
    if (existsInDb) {
      await updateDoc(ref, {
        name: cleanName,
        kasMonthlyAmount,
        sosialMonthlyAmount,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        name: cleanName,
        kasMonthlyAmount,
        sosialMonthlyAmount,
        visibility: 'public',
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return {
      id: 'community',
      name: cleanName,
      kasMonthlyAmount,
      sosialMonthlyAmount,
      visibility: 'public',
      ownerId: uid,
    };
  } catch (error) {
    handleFirestoreError(error, existsInDb ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function fetchPlots(): Promise<PlotDoc[]> {
  const path = 'plots';
  try {
    const q = query(
      collection(db, path),
      where('visibility', '==', 'public'),
      limit(QUERY_LIMIT),
    );
    const snap = await getDocs(q);
    if (snap.empty) return [];
    const items: PlotDoc[] = snap.docs
      .filter((d) => d.data().block === 'M8' || d.data().block === 'M7')
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          block: (data.block as BlockId) || 'M8',
          plotNumber: String(data.plotNumber ?? ''),
          label: String(data.label ?? d.id),
          headOfFamily: typeof data.headOfFamily === 'string' ? data.headOfFamily : '',
          status: (data.status as PlotStatus) || 'KOSONG',
          occupantCount: typeof data.occupantCount === 'number' ? data.occupantCount : 0,
          sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
          visibility: 'public',
          ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
          isPersisted: true,
        };
      });
    return items.sort((a, b) => a.sortOrder - b.sortOrder || a.plotNumber.localeCompare(b.plotNumber));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchResidentsForAdmin(): Promise<Record<string, ResidentDoc>> {
  const path = 'residents';
  try {
    const q = query(collection(db, path), limit(QUERY_LIMIT));
    const snap = await getDocs(q);
    const map: Record<string, ResidentDoc> = {};
    for (const d of snap.docs) {
      const data = d.data();
      if (data.block !== 'M8' && data.block !== 'M7') continue;
      map[d.id] = {
        plotId: d.id,
        block: (data.block as BlockId) || 'M8',
        plotNumber: String(data.plotNumber ?? ''),
        headOfFamily: String(data.headOfFamily ?? ''),
        phone: String(data.phone ?? ''),
        notes: String(data.notes ?? ''),
        ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    }
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchDuesForPeriod(period: string): Promise<Record<string, DueDoc>> {
  const path = 'dues';
  if (!PERIOD_PATTERN.test(period)) return {};
  try {
    const q = query(
      collection(db, path),
      where('period', '==', period),
      limit(QUERY_LIMIT),
    );
    const snap = await getDocs(q);
    const map: Record<string, DueDoc> = {};
    for (const d of snap.docs) {
      const data = d.data();
      if (data.block !== 'M8' && data.block !== 'M7') continue;
      const plotId = String(data.plotId ?? '');
      map[plotId] = {
        id: d.id,
        plotId,
        block: (data.block as BlockId) || 'M8',
        plotNumber: String(data.plotNumber ?? ''),
        period: String(data.period ?? period),
        kasPaid: Boolean(data.kasPaid),
        kasAmount: typeof data.kasAmount === 'number' ? data.kasAmount : 0,
        sosialPaid: Boolean(data.sosialPaid),
        sosialAmount: typeof data.sosialAmount === 'number' ? data.sosialAmount : 0,
        notes: String(data.notes ?? ''),
        ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    }
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchActivities(): Promise<ActivityDoc[]> {
  const path = 'activities';
  try {
    const q = query(
      collection(db, path),
      where('visibility', '==', 'public'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title ?? ''),
        schedule: String(data.schedule ?? ''),
        eventDate: typeof data.eventDate === 'string' ? data.eventDate : '',
        eventTime: typeof data.eventTime === 'string' ? data.eventTime : '',
        location: String(data.location ?? ''),
        description: String(data.description ?? ''),
        category: (data.category as ActivityCategory) || 'LAINNYA',
        visibility: 'public',
        ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
        isPersisted: true,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface SavePlotResidentInput {
  id: string;
  block: BlockId;
  plotNumber: string;
  label: string;
  status: PlotStatus;
  occupantCount: number;
  sortOrder: number;
  headOfFamily: string;
  phone: string;
  notes: string;
  plotExists: boolean;
  residentExists: boolean;
}

export async function savePlotAndResident(
  uid: string,
  input: SavePlotResidentInput,
): Promise<{ plot: PlotDoc; resident: ResidentDoc | null }> {
  const plotId = sanitizeStr(input.id, FIELD_LIMITS.plotIdMax);
  const plotNumber = sanitizeStr(input.plotNumber, FIELD_LIMITS.plotNumberMax).toUpperCase();
  if (!isValidId(plotId)) {
    throw new Error('ID kavling hanya boleh berisi huruf, angka, garis bawah, atau tanda hubung.');
  }
  if (!PLOT_NUMBER_PATTERN.test(plotNumber)) {
    throw new Error('Nomor rumah hanya boleh berisi huruf, angka, atau tanda hubung.');
  }

  const label = sanitizeStr(input.label, FIELD_LIMITS.labelMax) || `${input.block}-${plotNumber}`;
  const occupantCount =
    input.status === 'TERISI'
      ? clampNumber(input.occupantCount, 0, FIELD_LIMITS.maxOccupants)
      : 0;
  const sortOrder = clampNumber(input.sortOrder, 0, FIELD_LIMITS.maxSortOrder);

  const headOfFamily = sanitizeStr(input.headOfFamily, FIELD_LIMITS.headOfFamilyMax);
  const phone = sanitizeStr(input.phone, FIELD_LIMITS.phoneMax);
  const notes = sanitizeStr(input.notes, FIELD_LIMITS.notesMax);

  const batch = writeBatch(db);
  const plotRef = doc(db, 'plots', plotId);

  const plotHeadOfFamily = input.status === 'FASILITAS' ? '' : headOfFamily;
  if (input.plotExists) {
    batch.update(plotRef, {
      block: input.block,
      plotNumber,
      label,
      headOfFamily: plotHeadOfFamily,
      status: input.status,
      occupantCount,
      sortOrder,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(plotRef, {
      block: input.block,
      plotNumber,
      label,
      headOfFamily: plotHeadOfFamily,
      status: input.status,
      occupantCount,
      sortOrder,
      visibility: 'public',
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const shouldSaveResident =
    input.status !== 'FASILITAS' && (headOfFamily.length > 0 || phone.length > 0 || notes.length > 0 || input.residentExists);

  let savedResident: ResidentDoc | null = null;
  if (shouldSaveResident) {
    const resRef = doc(db, 'residents', plotId);
    if (input.residentExists) {
      batch.update(resRef, {
        block: input.block,
        plotNumber,
        headOfFamily,
        phone,
        notes,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(resRef, {
        plotId,
        block: input.block,
        plotNumber,
        headOfFamily,
        phone,
        notes,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    savedResident = {
      plotId,
      block: input.block,
      plotNumber,
      headOfFamily,
      phone,
      notes,
      ownerId: uid,
    };
  }

  try {
    await batch.commit();
    return {
      plot: {
        id: plotId,
        block: input.block,
        plotNumber,
        label,
        headOfFamily: plotHeadOfFamily,
        status: input.status,
        occupantCount,
        sortOrder,
        visibility: 'public',
        ownerId: uid,
        isPersisted: true,
      },
      resident: savedResident,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `plots/${plotId}`);
  }
}

export async function deletePlotAndResident(plotId: string, hasResident: boolean): Promise<void> {
  if (!isValidId(plotId)) return;
  const batch = writeBatch(db);
  batch.delete(doc(db, 'plots', plotId));
  if (hasResident) {
    batch.delete(doc(db, 'residents', plotId));
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `plots/${plotId}`);
  }
}

export async function saveDueToggle(
  uid: string,
  plot: PlotDoc,
  period: string,
  config: CommunityConfig,
  existingDue: DueDoc | undefined,
  updates: { kasPaid?: boolean; sosialPaid?: boolean; notes?: string },
): Promise<DueDoc> {
  if (!PERIOD_PATTERN.test(period)) {
    throw new Error('Format periode tidak valid.');
  }
  const dueId = `${plot.id}_${period}`;
  const dueRef = doc(db, 'dues', dueId);
  const kasPaid = updates.kasPaid ?? existingDue?.kasPaid ?? false;
  const sosialPaid = updates.sosialPaid ?? existingDue?.sosialPaid ?? false;
  const kasAmount = clampNumber(
    existingDue ? existingDue.kasAmount : config.kasMonthlyAmount,
    0,
    FIELD_LIMITS.maxAmount,
  );
  const sosialAmount = clampNumber(
    existingDue ? existingDue.sosialAmount : config.sosialMonthlyAmount,
    0,
    FIELD_LIMITS.maxAmount,
  );
  const notes = sanitizeStr(updates.notes ?? existingDue?.notes ?? '', FIELD_LIMITS.dueNotesMax);

  try {
    if (!plot.isPersisted) {
      const batch = writeBatch(db);
      batch.set(doc(db, 'plots', plot.id), {
        block: plot.block,
        plotNumber: plot.plotNumber,
        label: plot.label,
        headOfFamily: plot.status === 'FASILITAS' ? '' : (plot.headOfFamily ?? ''),
        status: plot.status,
        occupantCount: plot.occupantCount,
        sortOrder: plot.sortOrder,
        visibility: 'public',
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(dueRef, {
        plotId: plot.id,
        block: plot.block,
        plotNumber: plot.plotNumber,
        period,
        kasPaid,
        kasAmount,
        sosialPaid,
        sosialAmount,
        notes,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } else if (existingDue) {
      await updateDoc(dueRef, {
        block: plot.block,
        plotNumber: plot.plotNumber,
        kasPaid,
        kasAmount,
        sosialPaid,
        sosialAmount,
        notes,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(dueRef, {
        plotId: plot.id,
        block: plot.block,
        plotNumber: plot.plotNumber,
        period,
        kasPaid,
        kasAmount,
        sosialPaid,
        sosialAmount,
        notes,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    return {
      id: dueId,
      plotId: plot.id,
      block: plot.block,
      plotNumber: plot.plotNumber,
      period,
      kasPaid,
      kasAmount,
      sosialPaid,
      sosialAmount,
      notes,
      ownerId: uid,
    };
  } catch (error) {
    handleFirestoreError(error, existingDue ? OperationType.UPDATE : OperationType.CREATE, `dues/${dueId}`);
  }
}

export async function saveActivity(
  uid: string,
  input: {
    id: string;
    title: string;
    schedule: string;
    eventDate: string;
    eventTime: string;
    location: string;
    description: string;
    category: ActivityCategory;
    isPersisted: boolean;
  },
): Promise<ActivityDoc> {
  const id = sanitizeStr(input.id, FIELD_LIMITS.idMax);
  const title = sanitizeStr(input.title, FIELD_LIMITS.activityTitleMax);
  const schedule = sanitizeStr(input.schedule, FIELD_LIMITS.activityScheduleMax);
  const eventDate = sanitizeStr(input.eventDate, FIELD_LIMITS.activityEventDateMax);
  const eventTime = sanitizeStr(input.eventTime, FIELD_LIMITS.activityEventTimeMax);
  const location = sanitizeStr(input.location, FIELD_LIMITS.activityLocationMax);
  const description = sanitizeStr(input.description, FIELD_LIMITS.activityDescriptionMax);

  if (!isValidId(id)) {
    throw new Error('ID kegiatan tidak valid.');
  }
  if (!title || !schedule) {
    throw new Error('Nama dan jadwal kegiatan wajib diisi.');
  }
  if (!EVENT_DATE_PATTERN.test(eventDate)) {
    throw new Error('Format tanggal kegiatan tidak valid.');
  }

  const ref = doc(db, 'activities', id);
  try {
    if (input.isPersisted) {
      await updateDoc(ref, {
        title,
        schedule,
        eventDate,
        eventTime,
        location,
        description,
        category: input.category,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        title,
        schedule,
        eventDate,
        eventTime,
        location,
        description,
        category: input.category,
        visibility: 'public',
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return {
      id,
      title,
      schedule,
      eventDate,
      eventTime,
      location,
      description,
      category: input.category,
      visibility: 'public',
      ownerId: uid,
      isPersisted: true,
    };
  } catch (error) {
    handleFirestoreError(error, input.isPersisted ? OperationType.UPDATE : OperationType.CREATE, `activities/${id}`);
  }
}

export async function deleteActivity(id: string): Promise<void> {
  if (!isValidId(id)) return;
  try {
    await deleteDoc(doc(db, 'activities', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `activities/${id}`);
  }
}

export async function fetchAdminEmails(): Promise<AdminEmailDoc[]> {
  const path = 'adminEmails';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        email: d.id,
        displayName: String(data.displayName ?? ''),
        plotId: String(data.plotId ?? ''),
        ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
        createdAt: data.createdAt,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAdminEmail(
  uid: string,
  payload: { email: string; displayName: string; plotId: string },
): Promise<AdminEmailDoc> {
  const email = payload.email.trim().toLowerCase();
  const displayName = sanitizeStr(payload.displayName, FIELD_LIMITS.headOfFamilyMax);
  const plotId = sanitizeStr(payload.plotId, FIELD_LIMITS.plotIdMax);

  if (!EMAIL_ID_PATTERN.test(email) || email.length > FIELD_LIMITS.idMax) {
    throw new Error('Format email Google tidak valid.');
  }
  if (!displayName) {
    throw new Error('Nama admin wajib diisi.');
  }
  if (!isValidId(plotId)) {
    throw new Error('ID kavling tidak valid.');
  }

  try {
    await setDoc(doc(db, 'adminEmails', email), {
      email,
      displayName,
      plotId,
      ownerId: uid,
      createdAt: serverTimestamp(),
    });
    return {
      email,
      displayName,
      plotId,
      ownerId: uid,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `adminEmails/${email}`);
  }
}

export async function deleteAdminEmail(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  if (!EMAIL_ID_PATTERN.test(cleanEmail)) return;
  try {
    await deleteDoc(doc(db, 'adminEmails', cleanEmail));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `adminEmails/${cleanEmail}`);
  }
}

// Explicit admin action to import the spreadsheet database (plots + split PII residents + config + activities).
export async function initializeStructuralLayout(
  uid: string,
): Promise<{ plots: PlotDoc[]; residents: Record<string, ResidentDoc> }> {
  const batch = writeBatch(db);
  for (const p of DEFAULT_PLOTS) {
    batch.set(doc(db, 'plots', p.id), {
      block: p.block,
      plotNumber: p.plotNumber,
      label: p.label,
      headOfFamily: p.status === 'FASILITAS' ? '' : (p.headOfFamily ?? ''),
      status: p.status,
      occupantCount: p.occupantCount,
      sortOrder: p.sortOrder,
      visibility: 'public',
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  const savedResidents: Record<string, ResidentDoc> = {};
  for (const res of Object.values(DEFAULT_RESIDENTS)) {
    batch.set(doc(db, 'residents', res.plotId), {
      plotId: res.plotId,
      block: res.block,
      plotNumber: res.plotNumber,
      headOfFamily: res.headOfFamily,
      phone: res.phone,
      notes: res.notes,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    savedResidents[res.plotId] = { ...res, ownerId: uid };
  }
  batch.set(doc(db, 'config', 'community'), {
    name: DEFAULT_CONFIG.name,
    kasMonthlyAmount: DEFAULT_CONFIG.kasMonthlyAmount,
    sosialMonthlyAmount: DEFAULT_CONFIG.sosialMonthlyAmount,
    visibility: 'public',
    ownerId: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  for (const act of DEFAULT_ACTIVITIES) {
    batch.set(doc(db, 'activities', act.id), {
      title: act.title,
      schedule: act.schedule,
      eventDate: act.eventDate,
      eventTime: act.eventTime,
      location: act.location,
      description: act.description,
      category: act.category,
      visibility: 'public',
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  for (const item of DEFAULT_DOCUMENTATIONS) {
    batch.set(doc(db, 'documentations', item.id), {
      title: item.title,
      mediaType: item.mediaType,
      mediaUrl: item.mediaUrl,
      description: item.description,
      eventDate: item.eventDate,
      visibility: 'public',
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
    return {
      plots: DEFAULT_PLOTS.map((p) => ({ ...p, ownerId: uid, isPersisted: true })),
      residents: savedResidents,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'plots');
  }
}

export async function fetchDocumentations(): Promise<DocumentationDoc[]> {
  const path = 'documentations';
  try {
    const q = query(
      collection(db, path),
      where('visibility', '==', 'public'),
      limit(QUERY_LIMIT),
    );
    const snap = await getDocs(q);
    const items: DocumentationDoc[] = snap.docs.map((d) => {
      const data = d.data();
      const mediaType: DocumentationMediaType =
        data.mediaType === 'PHOTO' ||
        data.mediaType === 'YOUTUBE' ||
        data.mediaType === 'VIDEO'
          ? data.mediaType
          : 'PHOTO';
      return {
        id: d.id,
        title: typeof data.title === 'string' ? data.title : '',
        mediaType,
        mediaUrl: typeof data.mediaUrl === 'string' ? data.mediaUrl : '',
        description: typeof data.description === 'string' ? data.description : '',
        eventDate: typeof data.eventDate === 'string' ? data.eventDate : '',
        visibility: 'public',
        ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
        isPersisted: true,
      };
    });
    return items.sort((a, b) => {
      if (a.eventDate && b.eventDate && a.eventDate !== b.eventDate) {
        return b.eventDate.localeCompare(a.eventDate);
      }
      if (a.eventDate && !b.eventDate) return -1;
      if (!a.eventDate && b.eventDate) return 1;
      return b.id.localeCompare(a.id);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface SaveDocumentationInput {
  id: string;
  title: string;
  mediaType: DocumentationMediaType;
  mediaUrl: string;
  description: string;
  eventDate: string;
  isPersisted: boolean;
}

export async function saveDocumentation(
  uid: string,
  input: SaveDocumentationInput,
): Promise<DocumentationDoc> {
  if (!isValidId(input.id)) {
    throw new Error('ID dokumentasi tidak valid.');
  }
  const title = sanitizeStr(input.title, FIELD_LIMITS.docTitleMax);
  const mediaUrl = sanitizeStr(input.mediaUrl, FIELD_LIMITS.docUrlMax);
  const description = sanitizeStr(input.description, FIELD_LIMITS.docDescriptionMax);
  const eventDate = input.eventDate.trim();

  if (!title) {
    throw new Error('Judul dokumentasi wajib diisi.');
  }
  if (!HTTPS_URL_PATTERN.test(mediaUrl) || mediaUrl.length < 8) {
    throw new Error('URL media wajib diawali https:// dan valid tanpa spasi.');
  }
  if (input.mediaType === 'YOUTUBE' && !extractYouTubeVideoId(mediaUrl)) {
    throw new Error('Link YouTube tidak dikenali. Gunakan tautan youtube.com/watch?v=... atau youtu.be/...');
  }
  if (!EVENT_DATE_PATTERN.test(eventDate)) {
    throw new Error('Format tanggal kegiatan tidak valid.');
  }

  const path = `documentations/${input.id}`;
  try {
    const ref = doc(db, 'documentations', input.id);
    if (input.isPersisted) {
      await updateDoc(ref, {
        title,
        mediaType: input.mediaType,
        mediaUrl,
        description,
        eventDate,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        title,
        mediaType: input.mediaType,
        mediaUrl,
        description,
        eventDate,
        visibility: 'public',
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return {
      id: input.id,
      title,
      mediaType: input.mediaType,
      mediaUrl,
      description,
      eventDate,
      visibility: 'public',
      ownerId: uid,
      isPersisted: true,
    };
  } catch (error) {
    handleFirestoreError(error, input.isPersisted ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteDocumentation(id: string): Promise<void> {
  if (!isValidId(id)) return;
  try {
    await deleteDoc(doc(db, 'documentations', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `documentations/${id}`);
  }
}

export async function fetchFinanceEntries(): Promise<FinanceEntryDoc[]> {
  const path = 'financeEntries';
  try {
    const q = query(
      collection(db, path),
      where('visibility', '==', 'public'),
      limit(250),
    );
    const snap = await getDocs(q);
    const items: FinanceEntryDoc[] = snap.docs.map((d) => {
      const data = d.data();
      const entryType: FinanceEntryType =
        data.entryType === 'INCOME' ? 'INCOME' : 'EXPENSE';
      return {
        id: d.id,
        period: typeof data.period === 'string' ? data.period : '',
        entryType,
        title: typeof data.title === 'string' ? data.title : '',
        category: typeof data.category === 'string' ? data.category : '',
        amount: typeof data.amount === 'number' ? data.amount : 0,
        entryDate: typeof data.entryDate === 'string' ? data.entryDate : '',
        notes: typeof data.notes === 'string' ? data.notes : '',
        visibility: 'public',
        ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    });
    return items.sort((a, b) => {
      if (a.entryDate && b.entryDate && a.entryDate !== b.entryDate) {
        return b.entryDate.localeCompare(a.entryDate);
      }
      if (a.entryDate && !b.entryDate) return -1;
      if (!a.entryDate && b.entryDate) return 1;
      return b.id.localeCompare(a.id);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface SaveFinanceEntryInput {
  id?: string;
  period: string;
  entryType: FinanceEntryType;
  title: string;
  category: string;
  amount: number;
  entryDate: string;
  notes: string;
  isPersisted: boolean;
}

function makeFinanceId(title: string, suffix?: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 28);
  const rand = Math.random().toString(36).slice(2, 6);
  return `fin-${slug || 'item'}-${Date.now().toString(36)}-${suffix ?? rand}`.slice(0, 120);
}

export async function saveFinanceEntry(
  uid: string,
  input: SaveFinanceEntryInput,
): Promise<FinanceEntryDoc> {
  const id = input.id && isValidId(input.id) ? input.id : makeFinanceId(input.title);
  const period = sanitizeStr(input.period, 7);
  const title = sanitizeStr(input.title, FIELD_LIMITS.financeTitleMax);
  const category = sanitizeStr(input.category, FIELD_LIMITS.financeCategoryMax);
  const entryDate = sanitizeStr(input.entryDate, 10);
  const notes = sanitizeStr(input.notes, FIELD_LIMITS.financeNotesMax);
  const amount = clampNumber(input.amount, 0, FIELD_LIMITS.financeMaxAmount);

  if (!PERIOD_PATTERN.test(period)) {
    throw new Error('Format periode bulan tidak valid (YYYY-MM).');
  }
  if (!title) {
    throw new Error('Nama item pendapatan/pengeluaran wajib diisi.');
  }
  if (!EVENT_DATE_PATTERN.test(entryDate)) {
    throw new Error('Format tanggal transaksi tidak valid.');
  }

  const path = `financeEntries/${id}`;
  try {
    const ref = doc(db, 'financeEntries', id);
    if (input.isPersisted) {
      await updateDoc(ref, {
        period,
        entryType: input.entryType,
        title,
        category,
        amount,
        entryDate,
        notes,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        period,
        entryType: input.entryType,
        title,
        category,
        amount,
        entryDate,
        notes,
        visibility: 'public',
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return {
      id,
      period,
      entryType: input.entryType,
      title,
      category,
      amount,
      entryDate,
      notes,
      visibility: 'public',
      ownerId: uid,
    };
  } catch (error) {
    handleFirestoreError(error, input.isPersisted ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function batchSaveFinanceEntries(
  uid: string,
  entries: Omit<SaveFinanceEntryInput, 'id' | 'isPersisted'>[],
): Promise<FinanceEntryDoc[]> {
  if (entries.length === 0) return [];
  const created: FinanceEntryDoc[] = [];
  const chunkSize = 100;
  try {
    for (let i = 0; i < entries.length; i += chunkSize) {
      const slice = entries.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      for (let j = 0; j < slice.length; j++) {
        const raw = slice[j];
        const period = sanitizeStr(raw.period, 7);
        const title = sanitizeStr(raw.title, FIELD_LIMITS.financeTitleMax);
        const category = sanitizeStr(raw.category, FIELD_LIMITS.financeCategoryMax);
        const entryDate = sanitizeStr(raw.entryDate, 10);
        const notes = sanitizeStr(raw.notes, FIELD_LIMITS.financeNotesMax);
        const amount = clampNumber(raw.amount, 0, FIELD_LIMITS.financeMaxAmount);

        if (!PERIOD_PATTERN.test(period) || !title || !EVENT_DATE_PATTERN.test(entryDate)) {
          continue;
        }
        const id = makeFinanceId(title, `${i + j}`);
        batch.set(doc(db, 'financeEntries', id), {
          period,
          entryType: raw.entryType,
          title,
          category,
          amount,
          entryDate,
          notes,
          visibility: 'public',
          ownerId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        created.push({
          id,
          period,
          entryType: raw.entryType,
          title,
          category,
          amount,
          entryDate,
          notes,
          visibility: 'public',
          ownerId: uid,
        });
      }
      await batch.commit();
    }
    return created;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'financeEntries');
  }
}

export async function deleteFinanceEntry(id: string): Promise<void> {
  if (!isValidId(id)) return;
  try {
    await deleteDoc(doc(db, 'financeEntries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `financeEntries/${id}`);
  }
}

export async function fetchArisanState(): Promise<ArisanStateDoc> {
  const path = 'arisanState/default';
  try {
    const snap = await getDoc(doc(db, 'arisanState', 'default'));
    if (!snap.exists()) {
      return {
        participants: [],
        winners: [],
        visibility: 'public',
        isPersisted: false,
      };
    }
    const data = snap.data();
    const participants = Array.isArray(data.participants)
      ? data.participants
          .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          .map((item) => item.trim().slice(0, 100))
          .slice(0, 100)
      : [];
    const winners: ArisanWinner[] = Array.isArray(data.winners)
      ? data.winners
          .filter(
            (item): item is { name: string; wonAt?: string } =>
              typeof item === 'object' &&
              item !== null &&
              typeof (item as { name?: unknown }).name === 'string' &&
              (item as { name: string }).name.trim().length > 0,
          )
          .map((item) => ({
            name: item.name.trim().slice(0, 100),
            wonAt: typeof item.wonAt === 'string' ? item.wonAt.trim().slice(0, 40) : '',
          }))
          .slice(0, 100)
      : [];
    return {
      participants,
      winners,
      visibility: 'public',
      ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
      isPersisted: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveArisanState(
  uid: string,
  participants: string[],
  winners: ArisanWinner[],
  isPersisted: boolean,
): Promise<ArisanStateDoc> {
  const path = 'arisanState/default';
  const cleanParticipants = participants
    .map((p) => sanitizeStr(p, 100))
    .filter((p) => p.length > 0)
    .slice(0, 100);
  const cleanWinners: ArisanWinner[] = winners
    .map((w) => ({
      name: sanitizeStr(w.name, 100),
      wonAt: sanitizeStr(w.wonAt, 40),
    }))
    .filter((w) => w.name.length > 0)
    .slice(0, 100);

  const ref = doc(db, 'arisanState', 'default');
  try {
    if (isPersisted) {
      await updateDoc(ref, {
        participants: cleanParticipants,
        winners: cleanWinners,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        participants: cleanParticipants,
        winners: cleanWinners,
        visibility: 'public',
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return {
      participants: cleanParticipants,
      winners: cleanWinners,
      visibility: 'public',
      ownerId: uid,
      isPersisted: true,
    };
  } catch (error) {
    handleFirestoreError(error, isPersisted ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function syncPlotHeadOfFamilies(
  updates: Array<{ id: string; headOfFamily: string }>,
): Promise<void> {
  if (updates.length === 0) return;
  const batch = writeBatch(db);
  for (const item of updates) {
    if (!isValidId(item.id)) continue;
    batch.update(doc(db, 'plots', item.id), {
      headOfFamily: sanitizeStr(item.headOfFamily, FIELD_LIMITS.headOfFamilyMax),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'plots');
  }
}


