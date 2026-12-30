export type BlockId = 'M8' | 'M7';

export type PlotStatus = 'TERISI' | 'KOSONG' | 'FASILITAS';

export type ActivityCategory = 'ARISAN' | 'KERJA_BHAKTI' | 'RAPAT' | 'LAINNYA';

export type DocumentationMediaType = 'PHOTO' | 'YOUTUBE' | 'VIDEO';

export type FinanceEntryType = 'INCOME' | 'EXPENSE';

export type TabId = 'map' | 'directory' | 'dues' | 'activities' | 'documentation';

export const ADMIN_EMAIL = 'ponco.hadi@gmail.com';
export const SECONDARY_ADMIN_EMAIL = 'ggngopi78@gmail.com';
export const ADMIN_EMAILS: readonly string[] = [ADMIN_EMAIL, SECONDARY_ADMIN_EMAIL];

// Penghuni yang ditunjuk sebagai Admin: Ponco Hadi M. (M7-33) & Arif Pratama P. (M8-14)
export const DESIGNATED_ADMIN_PLOT_IDS = new Set<string>(['M7-33', 'M8-14']);

export function isDesignatedAdminPlot(plotId: string): boolean {
  return DESIGNATED_ADMIN_PLOT_IDS.has(plotId);
}

export const EMAIL_ID_PATTERN = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;

// Synced verbatim with firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  idMax: 128,
  plotIdMax: 64,
  plotNumberMax: 10,
  labelMax: 60,
  configNameMax: 120,
  headOfFamilyMax: 100,
  phoneMax: 24,
  notesMax: 300,
  dueNotesMax: 200,
  activityTitleMax: 100,
  activityScheduleMax: 100,
  activityEventDateMax: 10,
  activityEventTimeMax: 30,
  activityLocationMax: 120,
  activityDescriptionMax: 300,
  docTitleMax: 120,
  docUrlMax: 500,
  docDescriptionMax: 400,
  financeTitleMax: 120,
  financeCategoryMax: 60,
  financeNotesMax: 240,
  financeMaxAmount: 100_000_000,
  maxAmount: 10_000_000,
  maxOccupants: 50,
  maxSortOrder: 1000,
} as const;

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const PLOT_NUMBER_PATTERN = /^[a-zA-Z0-9-]+$/;
export const PERIOD_PATTERN = /^\d{4}-\d{2}$/;

export interface CommunityConfig {
  id: 'community';
  name: string;
  kasMonthlyAmount: number;
  sosialMonthlyAmount: number;
  visibility: 'public';
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PlotDoc {
  id: string;
  block: BlockId;
  plotNumber: string;
  label: string;
  headOfFamily?: string;
  status: PlotStatus;
  occupantCount: number;
  sortOrder: number;
  visibility: 'public';
  ownerId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isPersisted: boolean;
}

export interface ResidentDoc {
  plotId: string;
  block: BlockId;
  plotNumber: string;
  headOfFamily: string;
  phone: string;
  notes: string;
  ownerId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DueDoc {
  id: string;
  plotId: string;
  block: BlockId;
  plotNumber: string;
  period: string; // YYYY-MM
  kasPaid: boolean;
  kasAmount: number;
  sosialPaid: boolean;
  sosialAmount: number;
  notes: string;
  ownerId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ActivityDoc {
  id: string;
  title: string;
  schedule: string;
  eventDate: string; // YYYY-MM-DD or ''
  eventTime: string; // e.g. '08:00 - 11:00 WIB' or ''
  location: string;
  description: string;
  category: ActivityCategory;
  visibility: 'public';
  ownerId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isPersisted: boolean;
}

export interface AdminEmailDoc {
  email: string;
  displayName: string;
  plotId: string;
  ownerId?: string;
  createdAt?: unknown;
}

export interface DocumentationDoc {
  id: string;
  title: string;
  mediaType: DocumentationMediaType;
  mediaUrl: string;
  description: string;
  eventDate: string; // YYYY-MM-DD or ''
  visibility: 'public';
  ownerId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isPersisted?: boolean;
}

export interface FinanceEntryDoc {
  id: string;
  period: string; // YYYY-MM
  entryType: FinanceEntryType;
  title: string;
  category: string;
  amount: number;
  entryDate: string; // YYYY-MM-DD or ''
  notes: string;
  visibility: 'public';
  ownerId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ArisanWinner {
  name: string;
  wonAt: string;
}

export interface ArisanStateDoc {
  participants: string[];
  winners: ArisanWinner[];
  visibility: 'public';
  ownerId?: string;
  isPersisted: boolean;
}

export interface PlotView extends PlotDoc {
  resident?: ResidentDoc;
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function buildWhatsAppUrl(phone: string, houseLabel: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (!digits || digits.length < 8) return null;
  let normalized = digits;
  if (normalized.startsWith('0')) {
    normalized = `62${normalized.slice(1)}`;
  } else if (!normalized.startsWith('62') && normalized.startsWith('8')) {
    normalized = `62${normalized}`;
  }
  const message = encodeURIComponent(`Halo Bapak/Ibu warga Kavling ${houseLabel}, `);
  return `https://wa.me/${normalized}?text=${message}`;
}

export function getCurrentPeriod(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function formatPeriodLabel(period: string): string {
  if (!PERIOD_PATTERN.test(period)) return period;
  const [year, month] = period.split('-').map(Number);
  const date = new Date(year, month - 1, 1);
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export const HTTPS_URL_PATTERN = /^https:\/\/[^\s]+$/;
export const EVENT_DATE_PATTERN = /^(\d{4}-\d{2}-\d{2})?$/;

export function extractYouTubeVideoId(url: string): string | null {
  const trimmed = url.trim();
  if (!HTTPS_URL_PATTERN.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    let candidate = '';
    if (host === 'youtu.be') {
      candidate = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
    } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (parsed.pathname === '/watch') {
        candidate = parsed.searchParams.get('v') ?? '';
      } else {
        const parts = parsed.pathname.split('/').filter(Boolean);
        if (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live') {
          candidate = parts[1] ?? '';
        }
      }
    }
    return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
  } catch {
    return null;
  }
}

export function resolvePhotoPreviewUrl(url: string): string {
  const trimmed = url.trim();
  if (!HTTPS_URL_PATTERN.test(trimmed)) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.hostname.toLowerCase() === 'drive.google.com') {
      const fileMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      const id = fileMatch?.[1] ?? parsed.searchParams.get('id') ?? '';
      if (/^[a-zA-Z0-9_-]{10,}$/.test(id)) {
        return `https://drive.google.com/thumbnail?id=${id}&sz=w1200`;
      }
    }
  } catch {
    return '';
  }
  return trimmed;
}

export function isDirectVideoFileUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!HTTPS_URL_PATTERN.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return /\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(parsed.pathname);
  } catch {
    return false;
  }
}

export function formatEventDateLabel(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}
