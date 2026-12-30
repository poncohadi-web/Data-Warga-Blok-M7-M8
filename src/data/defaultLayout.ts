import type {
  ActivityDoc,
  BlockId,
  CommunityConfig,
  DocumentationDoc,
  PlotDoc,
  ResidentDoc,
} from '../types';

export const DEFAULT_CONFIG: CommunityConfig = {
  id: 'community',
  name: 'Wilayah Blok M7 & Blok M8',
  kasMonthlyAmount: 5000,
  sosialMonthlyAmount: 5000,
  visibility: 'public',
  ownerId: '',
};

interface SeedHouse {
  block: BlockId;
  plotNumber: string;
  label?: string;
  headOfFamily?: string;
  phone?: string;
  isFacility?: boolean;
}

// Blok M8 (Sisi Kiri) — sesuai urutan denah & tabel warga (1 s/d 19, ada 12A, tanpa 13)
const M8_SEEDS: SeedHouse[] = [
  { block: 'M8', plotNumber: '1' },
  { block: 'M8', plotNumber: '2' },
  { block: 'M8', plotNumber: '3' },
  { block: 'M8', plotNumber: '4', headOfFamily: 'Irfan Hermawan', phone: '085811558538' },
  { block: 'M8', plotNumber: '5', headOfFamily: 'Endi', phone: '0811871905' },
  { block: 'M8', plotNumber: '6', headOfFamily: 'Rizky', phone: '' },
  { block: 'M8', plotNumber: '7' },
  { block: 'M8', plotNumber: '8', headOfFamily: 'Ahmad Saupyan', phone: '08176626417' },
  { block: 'M8', plotNumber: '9', headOfFamily: 'Ramdoni', phone: '089541188883' },
  { block: 'M8', plotNumber: '10' },
  { block: 'M8', plotNumber: '11', headOfFamily: 'Yudhi Kurniawan', phone: '' },
  { block: 'M8', plotNumber: '12' },
  { block: 'M8', plotNumber: '12A' },
  { block: 'M8', plotNumber: '14', headOfFamily: 'Arif Pratama P.', phone: '089518189491' },
  { block: 'M8', plotNumber: '15', headOfFamily: 'Pakpahan', phone: '081213258848' },
  { block: 'M8', plotNumber: '16', headOfFamily: 'Ubaydillah', phone: '085717414999' },
  { block: 'M8', plotNumber: '17', headOfFamily: 'Agung', phone: '082216812543' },
  { block: 'M8', plotNumber: '18' },
  { block: 'M8', plotNumber: '19' },
  {
    block: 'M8',
    plotNumber: 'POMPA',
    label: 'Tanah Kosong / Pusat Pompa Air',
    isFacility: true,
  },
];

// Blok M7 (Sisi Kanan) — berseberangan langsung dari 44 turun ke 25
const M7_SEEDS: SeedHouse[] = [
  { block: 'M7', plotNumber: '44' },
  { block: 'M7', plotNumber: '43' },
  { block: 'M7', plotNumber: '42', headOfFamily: 'Stefanus', phone: '081520491881' },
  { block: 'M7', plotNumber: '41', headOfFamily: 'Bude Ridho', phone: '' },
  { block: 'M7', plotNumber: '40' },
  { block: 'M7', plotNumber: '39' },
  { block: 'M7', plotNumber: '38' },
  { block: 'M7', plotNumber: '37', headOfFamily: 'Castoni', phone: '088299412625' },
  { block: 'M7', plotNumber: '36', headOfFamily: 'Irham', phone: '081219745278' },
  { block: 'M7', plotNumber: '35', headOfFamily: 'Bahrudin', phone: '082125600451' },
  { block: 'M7', plotNumber: '34', headOfFamily: 'Budi Utama', phone: '081373788476' },
  { block: 'M7', plotNumber: '33', headOfFamily: 'Ponco Hadi M.', phone: '081218954746' },
  { block: 'M7', plotNumber: '32' },
  { block: 'M7', plotNumber: '31', headOfFamily: 'Eko', phone: '089655897679' },
  { block: 'M7', plotNumber: '30', headOfFamily: 'Gani Indarto', phone: '085227538000' },
  { block: 'M7', plotNumber: '29' },
  { block: 'M7', plotNumber: '28' },
  { block: 'M7', plotNumber: '27', headOfFamily: 'Karyono', phone: '081295083287' },
  { block: 'M7', plotNumber: '26', headOfFamily: 'Budi Hermanto', phone: '085885369445' },
  { block: 'M7', plotNumber: '25' },
];

function buildPlots(seeds: SeedHouse[], startOrder: number): PlotDoc[] {
  return seeds.map((s, idx) => {
    const id = `${s.block}-${s.plotNumber}`;
    const isOccupied = Boolean(s.headOfFamily);
    return {
      id,
      block: s.block,
      plotNumber: s.plotNumber,
      label: s.label ?? `${s.block}-${s.plotNumber}`,
      headOfFamily: s.isFacility ? '' : (s.headOfFamily ?? ''),
      status: s.isFacility ? 'FASILITAS' : isOccupied ? 'TERISI' : 'KOSONG',
      occupantCount: isOccupied ? 1 : 0,
      sortOrder: s.isFacility ? startOrder + 99 : startOrder + idx + 1,
      visibility: 'public',
      isPersisted: false,
    };
  });
}

export const DEFAULT_PLOTS: PlotDoc[] = [
  ...buildPlots(M8_SEEDS, 100),
  ...buildPlots(M7_SEEDS, 200),
];

export const DEFAULT_RESIDENTS: Record<string, ResidentDoc> = (() => {
  const map: Record<string, ResidentDoc> = {};
  for (const s of [...M8_SEEDS, ...M7_SEEDS]) {
    if (!s.headOfFamily) continue;
    const plotId = `${s.block}-${s.plotNumber}`;
    map[plotId] = {
      plotId,
      block: s.block,
      plotNumber: s.plotNumber,
      headOfFamily: s.headOfFamily,
      phone: s.phone ?? '',
      notes: '',
    };
  }
  return map;
})();

export const DEFAULT_ACTIVITIES: ActivityDoc[] = [
  {
    id: 'arisan-warga',
    title: 'Arisan Warga',
    schedule: 'Setiap Awal Bulan (Minggu ke-1)',
    eventDate: '',
    eventTime: '',
    location: 'Bergilir di Rumah Warga Blok M7 & M8',
    description: 'Pertemuan silaturahmi bulanan warga serta pengundian arisan dan laporan kas.',
    category: 'ARISAN',
    visibility: 'public',
    isPersisted: false,
  },
  {
    id: 'kerja-bhakti',
    title: 'Kerja Bhakti',
    schedule: 'Rutin Setiap Bulan',
    eventDate: '',
    eventTime: '',
    location: 'Lingkungan Blok M7, M8 & Pusat Pompa Air',
    description: 'Pembersihan saluran air, jalan pertigaan utama, dan perawatan fasilitas bersama.',
    category: 'KERJA_BHAKTI',
    visibility: 'public',
    isPersisted: false,
  },
];

export const DEFAULT_DOCUMENTATIONS: DocumentationDoc[] = [
  {
    id: 'dok-video-dokumenter-gpr-m7-m8',
    title: 'Video Dokumenter Grand Permata Residence (GPR) Blok M7 & M8',
    mediaType: 'YOUTUBE',
    mediaUrl: 'https://youtu.be/NFjqTRYUSy0?si=HZHf_d6L2YuGk1cT',
    description: 'Kumpulan kejadian di lingkungan Blok M7 & M8',
    eventDate: '',
    visibility: 'public',
    isPersisted: false,
  },
  {
    id: 'dok-perayaan-hut-ri-m7-m8-gpr',
    title: 'Perayaan HUT RI Blok M7 & M8 GPR',
    mediaType: 'YOUTUBE',
    mediaUrl: 'https://youtu.be/32-JenDvtvw?si=O-V2y03qE-j4fgLP',
    description: 'Dokumentasi perayaan HUT RI ke-79 dan lomba Agustusan warga Blok M7 & M8 Grand Permata Residence.',
    eventDate: '',
    visibility: 'public',
    isPersisted: false,
  },
];
