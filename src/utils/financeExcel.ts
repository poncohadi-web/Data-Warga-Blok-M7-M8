import * as XLSX from 'xlsx';
import {
  EVENT_DATE_PATTERN,
  FIELD_LIMITS,
  PERIOD_PATTERN,
  type FinanceEntryDoc,
  type FinanceEntryType,
} from '../types';

export interface ParsedFinanceRow {
  tempKey: string;
  period: string;
  entryType: FinanceEntryType;
  title: string;
  category: string;
  amount: number;
  entryDate: string;
  notes: string;
}

export interface ExcelParseResult {
  rows: ParsedFinanceRow[];
  skippedRows: { rowNumber: number; reason: string }[];
  sheetName: string;
}

function normalizeHeader(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[._-]+/g, ' ')
    .replace(/\s+/g, ' ');
}

function parseAmount(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.round(Math.abs(raw));
  }
  const str = String(raw ?? '').trim();
  if (!str) return 0;
  // Strip currency prefix & spaces
  const cleaned = str.replace(/rp\.?/gi, '').replace(/\s+/g, '');
  // Handle Indonesian formatting like 150.000 or 150.000,00 vs US 150,000.00
  let normalized = cleaned;
  if (/^\-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (/^\-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(cleaned)) {
    normalized = cleaned.replace(/,/g, '');
  } else {
    normalized = cleaned.replace(/[^0-9.,-]/g, '').replace(/,/g, '.');
  }
  const num = Number(normalized);
  if (!Number.isFinite(num)) return 0;
  return Math.round(Math.abs(num));
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function parseExcelDate(raw: unknown): string {
  if (raw === null || raw === undefined || raw === '') return '';
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return `${raw.getFullYear()}-${pad2(raw.getMonth() + 1)}-${pad2(raw.getDate())}`;
  }
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (parsed && parsed.y >= 1990 && parsed.y <= 2100) {
      return `${parsed.y}-${pad2(parsed.m)}-${pad2(parsed.d)}`;
    }
    return '';
  }
  const str = String(raw).trim();
  if (!str) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const slashMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (slashMatch) {
    const d = Number(slashMatch[1]);
    const m = Number(slashMatch[2]);
    const y = Number(slashMatch[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${pad2(m)}-${pad2(d)}`;
    }
  }
  const isoMatch = str.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${pad2(m)}-${pad2(d)}`;
    }
  }
  return '';
}

function detectEntryType(raw: string): FinanceEntryType | null {
  const s = raw.trim().toLowerCase();
  if (!s) return null;
  if (
    s.includes('pendapatan') ||
    s.includes('pemasukan') ||
    s.includes('masuk') ||
    s.includes('income') ||
    s.includes('kredit') ||
    s.includes('terima') ||
    s === 'in'
  ) {
    return 'INCOME';
  }
  if (
    s.includes('pengeluaran') ||
    s.includes('keluar') ||
    s.includes('expense') ||
    s.includes('biaya') ||
    s.includes('belanja') ||
    s.includes('bayar') ||
    s.includes('debit') ||
    s === 'out'
  ) {
    return 'EXPENSE';
  }
  return null;
}

function isSummaryLabel(title: string): boolean {
  const clean = title.trim().toLowerCase();
  return (
    clean === 'total' ||
    clean === 'jumlah' ||
    clean === 'saldo' ||
    clean === 'saldo akhir' ||
    clean === 'grand total' ||
    clean.startsWith('total ') ||
    clean.startsWith('saldo akhir')
  );
}

function findColumnIndex(headers: string[], candidates: string[]): number {
  for (const cand of candidates) {
    const idx = headers.findIndex((h) => h === cand);
    if (idx !== -1) return idx;
  }
  for (const cand of candidates) {
    const idx = headers.findIndex((h) => h.includes(cand));
    if (idx !== -1) return idx;
  }
  return -1;
}

export async function parseFinanceExcelFile(
  file: File,
  defaultPeriod: string,
): Promise<ExcelParseResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error('File Excel tidak memiliki sheet yang dapat dibaca.');
  }
  const sheet = workbook.Sheets[sheetName];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });

  if (matrix.length < 2) {
    throw new Error('File Excel kosong atau belum berisi data transaksi.');
  }

  // Locate header row within the first 10 rows
  let headerRowIdx = -1;
  let headers: string[] = [];
  for (let i = 0; i < Math.min(matrix.length, 10); i++) {
    const candidate = (matrix[i] ?? []).map(normalizeHeader);
    const hasTitle = findColumnIndex(candidate, [
      'item',
      'nama item',
      'uraian',
      'keterangan',
      'deskripsi',
      'transaksi',
      'title',
      'nama',
    ]) !== -1;
    const hasMoney =
      findColumnIndex(candidate, [
        'jumlah',
        'nominal',
        'nilai',
        'amount',
        'total',
        'pemasukan',
        'pendapatan',
        'masuk',
        'pengeluaran',
        'keluar',
        'debet',
        'debit',
        'kredit',
      ]) !== -1;
    if (hasTitle && hasMoney) {
      headerRowIdx = i;
      headers = candidate;
      break;
    }
  }

  if (headerRowIdx === -1) {
    throw new Error(
      'Header kolom tidak dikenali. Gunakan kolom seperti: Tanggal, Jenis, Item/Uraian, Kategori, Jumlah (atau kolom Pemasukan & Pengeluaran terpisah).',
    );
  }

  const colDate = findColumnIndex(headers, ['tanggal', 'tgl', 'date']);
  const colPeriod = findColumnIndex(headers, ['periode', 'period', 'bulan']);
  const colType = findColumnIndex(headers, ['jenis', 'tipe', 'type', 'arus']);
  const colTitle = findColumnIndex(headers, [
    'item',
    'nama item',
    'uraian',
    'keterangan',
    'deskripsi',
    'transaksi',
    'title',
    'nama',
    'description',
  ]);
  const colCategory = findColumnIndex(headers, ['kategori', 'category', 'pos']);
  const colAmount = findColumnIndex(headers, ['jumlah', 'nominal', 'nilai', 'amount', 'rp', 'harga', 'total']);
  const colIncome = findColumnIndex(headers, ['pendapatan', 'pemasukan', 'masuk', 'income', 'kredit']);
  const colExpense = findColumnIndex(headers, ['pengeluaran', 'keluar', 'expense', 'biaya', 'debit', 'debet']);
  const colNotes = findColumnIndex(headers, ['catatan', 'notes', 'note', 'memo']);

  const hasSplitColumns = colIncome !== -1 || colExpense !== -1;

  const rows: ParsedFinanceRow[] = [];
  const skippedRows: { rowNumber: number; reason: string }[] = [];

  const maxRows = 200;
  for (let r = headerRowIdx + 1; r < matrix.length; r++) {
    const rawRow = matrix[r] ?? [];
    const nonEmpty = rawRow.some((cell) => String(cell ?? '').trim() !== '');
    if (!nonEmpty) continue;

    const excelRowNum = r + 1;
    const rawTitle = colTitle !== -1 ? String(rawRow[colTitle] ?? '').trim() : '';
    if (!rawTitle) {
      skippedRows.push({ rowNumber: excelRowNum, reason: 'Nama item/uraian kosong' });
      continue;
    }
    if (isSummaryLabel(rawTitle)) {
      continue;
    }

    const entryDate = colDate !== -1 ? parseExcelDate(rawRow[colDate]) : '';
    const rawPeriod = colPeriod !== -1 ? String(rawRow[colPeriod] ?? '').trim() : '';
    let period = defaultPeriod;
    if (PERIOD_PATTERN.test(rawPeriod)) {
      period = rawPeriod;
    } else if (entryDate && EVENT_DATE_PATTERN.test(entryDate)) {
      period = entryDate.slice(0, 7);
    }

    const category =
      colCategory !== -1
        ? String(rawRow[colCategory] ?? '').trim().slice(0, FIELD_LIMITS.financeCategoryMax)
        : '';
    const notes =
      colNotes !== -1
        ? String(rawRow[colNotes] ?? '').trim().slice(0, FIELD_LIMITS.financeNotesMax)
        : '';
    const title = rawTitle.slice(0, FIELD_LIMITS.financeTitleMax);

    let entryType: FinanceEntryType | null = null;
    let amount = 0;

    if (hasSplitColumns) {
      const inc = colIncome !== -1 ? parseAmount(rawRow[colIncome]) : 0;
      const exp = colExpense !== -1 ? parseAmount(rawRow[colExpense]) : 0;
      if (inc > 0 && exp === 0) {
        entryType = 'INCOME';
        amount = inc;
      } else if (exp > 0 && inc === 0) {
        entryType = 'EXPENSE';
        amount = exp;
      } else if (inc > 0 && exp > 0) {
        // Push both income and expense items if a row has both populated
        rows.push({
          tempKey: `row-${excelRowNum}-in`,
          period,
          entryType: 'INCOME',
          title,
          category,
          amount: Math.min(inc, FIELD_LIMITS.financeMaxAmount),
          entryDate,
          notes,
        });
        rows.push({
          tempKey: `row-${excelRowNum}-out`,
          period,
          entryType: 'EXPENSE',
          title,
          category,
          amount: Math.min(exp, FIELD_LIMITS.financeMaxAmount),
          entryDate,
          notes,
        });
        continue;
      }
    }

    if (entryType === null && colAmount !== -1) {
      amount = parseAmount(rawRow[colAmount]);
      const detected = colType !== -1 ? detectEntryType(String(rawRow[colType] ?? '')) : null;
      entryType = detected ?? detectEntryType(category) ?? detectEntryType(title) ?? 'EXPENSE';
    }

    if (!entryType || amount <= 0) {
      skippedRows.push({ rowNumber: excelRowNum, reason: 'Nominal Rp kosong atau 0' });
      continue;
    }

    if (rows.length >= maxRows) {
      skippedRows.push({ rowNumber: excelRowNum, reason: `Melebihi batas ${maxRows} baris per upload` });
      continue;
    }

    rows.push({
      tempKey: `row-${excelRowNum}`,
      period,
      entryType,
      title,
      category,
      amount: Math.min(amount, FIELD_LIMITS.financeMaxAmount),
      entryDate,
      notes,
    });
  }

  return { rows, skippedRows, sheetName };
}

export function downloadFinanceTemplate(period: string): void {
  const sampleDate = `${period}-05`;
  const data = [
    ['Tanggal', 'Jenis', 'Item', 'Kategori', 'Jumlah', 'Catatan'],
    [sampleDate, 'Pendapatan', 'Contoh: Iuran Kas Warga Bulan Ini', 'Iuran', 0, 'Ganti dengan nominal sebenarnya'],
    [sampleDate, 'Pengeluaran', 'Contoh: Pembelian Lampu Jalan', 'Listrik/PJU', 0, 'Ganti dengan item & nominal sebenarnya'],
  ];
  const ws = XLSX.utils.aoa_to_sheet(data);
  ws['!cols'] = [
    { wch: 14 },
    { wch: 14 },
    { wch: 36 },
    { wch: 16 },
    { wch: 16 },
    { wch: 34 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Laporan Keuangan');
  XLSX.writeFile(wb, `Template_Laporan_Keuangan_${period}.xlsx`);
}

export function exportFinanceRecapExcel(period: string, entries: FinanceEntryDoc[]): void {
  const totalIncome = entries
    .filter((e) => e.entryType === 'INCOME')
    .reduce((sum, e) => sum + e.amount, 0);
  const totalExpense = entries
    .filter((e) => e.entryType === 'EXPENSE')
    .reduce((sum, e) => sum + e.amount, 0);

  const rows: (string | number)[][] = [
    ['Tanggal', 'Jenis', 'Item', 'Kategori', 'Pendapatan (Rp)', 'Pengeluaran (Rp)', 'Catatan'],
    ...entries.map((e) => [
      e.entryDate || e.period,
      e.entryType === 'INCOME' ? 'Pendapatan' : 'Pengeluaran',
      e.title,
      e.category,
      e.entryType === 'INCOME' ? e.amount : 0,
      e.entryType === 'EXPENSE' ? e.amount : 0,
      e.notes,
    ]),
    [],
    ['', 'RINGKASAN', 'Total Pendapatan / Pengeluaran', '', totalIncome, totalExpense, ''],
    ['', 'RINGKASAN', 'Saldo Bersih', '', totalIncome - totalExpense, '', ''],
  ];

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 14 },
    { wch: 14 },
    { wch: 36 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 30 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, `Rekap_${period}`);
  XLSX.writeFile(wb, `Rekap_Laporan_Keuangan_${period}.xlsx`);
}
