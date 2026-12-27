export type BlockId = 'M8' | 'M7';

export type PlotStatus = 'TERISI' | 'KOSONG' | 'FASILITAS';

export type ActivityCategory = 'ARISAN' | 'KERJA_BHAKTI' | 'RAPAT' | 'LAINNYA';

export type TabId = 'map' | 'directory' | 'dues' | 'activities';

export const ADMIN_EMAIL = 'ponco.hadi@gmail.com';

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
  activityLocationMax: 120,
  activityDescriptionMax: 300,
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
