/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { onAuthStateChanged, type User } from 'firebase/auth';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivitiesView } from './components/ActivitiesView';
import { DetailPanel } from './components/DetailPanel';
import { DirectoryView } from './components/DirectoryView';
import { DocumentationView } from './components/DocumentationView';
import { DuesView } from './components/DuesView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { LogoWithGlow } from './components/LogoWithGlow';
import { MapCanvas } from './components/MapCanvas';
import { PlotEditorModal } from './components/PlotEditorModal';
import {
  DEFAULT_ACTIVITIES,
  DEFAULT_CONFIG,
  DEFAULT_DOCUMENTATIONS,
  DEFAULT_PLOTS,
  DEFAULT_RESIDENTS,
} from './data/defaultLayout';
import { auth, checkIsAdmin, signInWithGoogle, signOutUser } from './firebase';
import {
  addAdminEmail,
  batchSaveFinanceEntries,
  deleteActivity,
  deleteAdminEmail,
  deleteDocumentation,
  deleteFinanceEntry,
  deletePlotAndResident,
  fetchActivities,
  fetchAdminEmails,
  fetchArisanState,
  fetchCommunityConfig,
  fetchDocumentations,
  fetchDuesForPeriod,
  fetchFinanceEntries,
  fetchPlots,
  fetchResidentsForAdmin,
  initializeStructuralLayout,
  saveActivity,
  saveArisanState,
  saveCommunityConfig,
  saveDocumentation,
  saveDueToggle,
  saveFinanceEntry,
  savePlotAndResident,
  syncPlotHeadOfFamilies,
  type SaveDocumentationInput,
  type SaveFinanceEntryInput,
  type SavePlotResidentInput,
} from './services/firestoreService';
import {
  getCurrentPeriod,
  type ActivityCategory,
  type ActivityDoc,
  type AdminEmailDoc,
  type ArisanStateDoc,
  type ArisanWinner,
  type BlockId,
  type CommunityConfig,
  type DocumentationDoc,
  type DueDoc,
  type FinanceEntryDoc,
  type PlotDoc,
  type PlotStatus,
  type PlotView,
  type ResidentDoc,
  type TabId,
} from './types';

function NeighborhoodApp() {
  const [activeTab, setActiveTab] = useState<TabId>('map');
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  const [config, setConfig] = useState<CommunityConfig>(DEFAULT_CONFIG);
  const [configPersisted, setConfigPersisted] = useState(false);
  const [plots, setPlots] = useState<PlotDoc[]>(DEFAULT_PLOTS);
  const [hasPersistedData, setHasPersistedData] = useState(false);
  const [residentsByPlot, setResidentsByPlot] = useState<Record<string, ResidentDoc>>({});
  const [adminEmails, setAdminEmails] = useState<AdminEmailDoc[]>([]);
  const [activities, setActivities] = useState<ActivityDoc[]>(DEFAULT_ACTIVITIES);
  const [documentations, setDocumentations] = useState<DocumentationDoc[]>(DEFAULT_DOCUMENTATIONS);
  const [financeEntries, setFinanceEntries] = useState<FinanceEntryDoc[]>([]);
  const [arisanState, setArisanState] = useState<ArisanStateDoc>({
    participants: [],
    winners: [],
    visibility: 'public',
    isPersisted: false,
  });

  const [period, setPeriod] = useState<string>(getCurrentPeriod());
  const [duesByPlot, setDuesByPlot] = useState<Record<string, DueDoc>>({});

  const [loadingPublic, setLoadingPublic] = useState(true);
  const [initializingLayout, setInitializingLayout] = useState(false);
  const [savingPlot, setSavingPlot] = useState(false);
  const [savingActivity, setSavingActivity] = useState(false);
  const [savingDoc, setSavingDoc] = useState(false);
  const [savingFinance, setSavingFinance] = useState(false);
  const [savingArisan, setSavingArisan] = useState(false);
  const [dueBusyKey, setDueBusyKey] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [blockFilter, setBlockFilter] = useState<'ALL' | BlockId>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | PlotStatus>('ALL');
  const [selectedPlotId, setSelectedPlotId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('edit');
  const [modalDefaultBlock, setModalDefaultBlock] = useState<BlockId>('M7');
  const [editingPlot, setEditingPlot] = useState<PlotView | null>(null);

  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    const duration = type === 'error' ? 9000 : 4000;
    window.setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, duration);
  }, []);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      void checkIsAdmin(currentUser).then((adminFlag) => {
        setIsAdmin(adminFlag);
        setAuthReady(true);
      });
    });
    return unsubscribe;
  }, []);

  // Load non-PII public layout, config, and activities once
  useEffect(() => {
    let active = true;
    async function loadPublic() {
      setLoadingPublic(true);
      try {
        const [
          loadedConfig,
          loadedPlots,
          loadedActivities,
          loadedDocs,
          loadedFinance,
          loadedArisan,
        ] = await Promise.all([
          fetchCommunityConfig(),
          fetchPlots(),
          fetchActivities(),
          fetchDocumentations(),
          fetchFinanceEntries(),
          fetchArisanState(),
        ]);
        if (!active) return;

        setConfig(loadedConfig);
        setConfigPersisted(Boolean(loadedConfig.ownerId));

        if (loadedPlots.length > 0) {
          setPlots(loadedPlots);
          setHasPersistedData(true);
        } else {
          setPlots(DEFAULT_PLOTS);
          setHasPersistedData(false);
        }

        if (loadedActivities.length > 0) {
          setActivities(loadedActivities);
        } else {
          setActivities(DEFAULT_ACTIVITIES);
        }

        if (loadedDocs.length > 0) {
          const loadedIds = new Set(loadedDocs.map((d) => d.id));
          const missingDefaults = DEFAULT_DOCUMENTATIONS.filter((d) => !loadedIds.has(d.id));
          setDocumentations([...loadedDocs, ...missingDefaults]);
        } else {
          setDocumentations(DEFAULT_DOCUMENTATIONS);
        }

        setFinanceEntries(loadedFinance);
        setArisanState(loadedArisan);
      } catch (err) {
        if (active) {
          console.error(err);
          showNotice('error', 'Sebagian data cloud belum dapat dimuat.');
        }
      } finally {
        if (active) setLoadingPublic(false);
      }
    }
    void loadPublic();
    return () => {
      active = false;
    };
  }, [showNotice]);

  // Load admin-only PII residents & admin email allowlist once verified
  useEffect(() => {
    if (!authReady || !isAdmin) {
      setResidentsByPlot({});
      setAdminEmails([]);
      return;
    }
    let active = true;
    void fetchResidentsForAdmin()
      .then((map) => {
        if (!active) return;
        if (Object.keys(map).length > 0) {
          setResidentsByPlot(map);
        } else {
          setResidentsByPlot(DEFAULT_RESIDENTS);
        }
      })
      .catch((err) => {
        if (active) {
          console.error(err);
          showNotice('error', 'Gagal memuat data kepala keluarga.');
        }
      });
    void fetchAdminEmails()
      .then((list) => {
        if (active) setAdminEmails(list);
      })
      .catch((err) => {
        if (active) console.error(err);
      });
    return () => {
      active = false;
    };
  }, [authReady, isAdmin, showNotice]);

  // Load admin-only dues for active period
  useEffect(() => {
    if (!authReady || !isAdmin) {
      setDuesByPlot({});
      return;
    }
    let active = true;
    void fetchDuesForPeriod(period)
      .then((map) => {
        if (active) setDuesByPlot(map);
      })
      .catch((err) => {
        if (active) {
          console.error(err);
          showNotice('error', 'Gagal memuat rekap iuran periode ini.');
        }
      });
    return () => {
      active = false;
    };
  }, [authReady, isAdmin, period, showNotice]);

  const syncedHeadNamesRef = useRef(false);

  // One-shot Admin sync: ensure existing persisted plots include public headOfFamily (no phone/notes)
  useEffect(() => {
    if (!authReady || !isAdmin || !hasPersistedData || syncedHeadNamesRef.current) return;
    if (Object.keys(residentsByPlot).length === 0) return;

    const updates: Array<{ id: string; headOfFamily: string }> = [];
    for (const plot of plots) {
      if (!plot.isPersisted || plot.status === 'FASILITAS') continue;
      const resName = residentsByPlot[plot.id]?.headOfFamily?.trim() ?? '';
      const plotName = plot.headOfFamily?.trim() ?? '';
      if (resName && !plotName) {
        updates.push({ id: plot.id, headOfFamily: resName });
      }
    }
    if (updates.length === 0) {
      syncedHeadNamesRef.current = true;
      return;
    }

    syncedHeadNamesRef.current = true;
    const updateMap = new Map(updates.map((u) => [u.id, u.headOfFamily]));
    void syncPlotHeadOfFamilies(updates)
      .then(() => {
        setPlots((prev) =>
          prev.map((p) => (updateMap.has(p.id) ? { ...p, headOfFamily: updateMap.get(p.id) } : p)),
        );
      })
      .catch((err) => {
        syncedHeadNamesRef.current = false;
        console.error('Failed to sync plot headOfFamily:', err);
      });
  }, [authReady, isAdmin, hasPersistedData, plots, residentsByPlot]);

  const plotViews: PlotView[] = useMemo(() => {
    return plots.map((plot) => ({
      ...plot,
      headOfFamily: plot.headOfFamily || (isAdmin ? residentsByPlot[plot.id]?.headOfFamily : undefined),
      resident: isAdmin ? residentsByPlot[plot.id] : undefined,
    }));
  }, [plots, residentsByPlot, isAdmin]);

  const selectedPlot = useMemo(() => {
    if (!selectedPlotId) return null;
    return plotViews.find((p) => p.id === selectedPlotId) ?? null;
  }, [plotViews, selectedPlotId]);

  const hasActiveFilter =
    searchQuery.trim().length > 0 || blockFilter !== 'ALL' || statusFilter !== 'ALL';

  const matchedIds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const set = new Set<string>();
    for (const p of plotViews) {
      if (blockFilter !== 'ALL' && p.block !== blockFilter) continue;
      if (statusFilter !== 'ALL' && p.status !== statusFilter) continue;
      if (q) {
        const hit =
          p.label.toLowerCase().includes(q) ||
          p.plotNumber.toLowerCase().includes(q) ||
          p.block.toLowerCase().includes(q) ||
          (p.headOfFamily ?? '').toLowerCase().includes(q) ||
          (isAdmin && (p.resident?.headOfFamily ?? '').toLowerCase().includes(q)) ||
          (isAdmin && (p.resident?.phone ?? '').toLowerCase().includes(q));
        if (!hit) continue;
      }
      set.add(p.id);
    }
    return set;
  }, [plotViews, searchQuery, blockFilter, statusFilter, isAdmin]);

  const getAuthErrorMessage = (err: unknown): string => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code ?? '')
        : '';
    switch (code) {
      case 'auth/popup-blocked':
        return 'Pop-up login diblokir browser. Izinkan pop-up untuk situs ini atau buka aplikasi di tab baru. (auth/popup-blocked)';
      case 'auth/popup-closed-by-user':
        return 'Jendela login Google ditutup sebelum selesai. Coba klik Masuk Admin lagi. (auth/popup-closed-by-user)';
      case 'auth/cancelled-popup-request':
        return 'Permintaan login sebelumnya dibatalkan. Silakan klik Masuk Admin sekali lagi. (auth/cancelled-popup-request)';
      case 'auth/unauthorized-domain':
        return `Domain "${window.location.hostname}" belum diizinkan di Firebase Authentication. Tambahkan di Authorized Domains. (auth/unauthorized-domain)`;
      case 'auth/operation-not-allowed':
        return 'Login Google belum diaktifkan di Firebase Console. (auth/operation-not-allowed)';
      case 'auth/network-request-failed':
        return 'Koneksi ke layanan login Google gagal. Periksa internet Anda. (auth/network-request-failed)';
      case 'auth/web-storage-unsupported':
        return 'Browser memblokir penyimpanan sesi. Buka aplikasi di tab baru atau aktifkan cookie pihak ketiga. (auth/web-storage-unsupported)';
      default:
        return code
          ? `Gagal masuk (${code}). Coba buka aplikasi di tab baru atau izinkan pop-up.`
          : 'Proses masuk dibatalkan atau gagal. Coba izinkan pop-up atau buka aplikasi di tab baru.';
    }
  };

  const handleSignIn = async () => {
    setAuthBusy(true);
    try {
      const signedInUser = await signInWithGoogle();
      const adminFlag = await checkIsAdmin(signedInUser);
      setUser(signedInUser);
      setIsAdmin(adminFlag);
      setAuthReady(true);
      if (adminFlag) {
        showNotice('success', `Berhasil masuk sebagai Admin (${signedInUser.email ?? ''}).`);
      } else if (!signedInUser.emailVerified) {
        showNotice(
          'error',
          `Email ${signedInUser.email ?? '(tidak diketahui)'} belum terverifikasi oleh Google sehingga tidak bisa masuk sebagai Admin.`,
        );
      } else {
        showNotice(
          'error',
          `Akun ${signedInUser.email ?? '(tidak diketahui)'} belum terdaftar sebagai Admin. Gunakan ponco.hadi@gmail.com, ggngopi78@gmail.com, atau email admin terdaftar.`,
        );
      }
    } catch (err) {
      console.error('Google sign-in error:', err);
      showNotice('error', getAuthErrorMessage(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOutUser();
      setIsAdmin(false);
      setResidentsByPlot({});
      setAdminEmails([]);
      setDuesByPlot({});
      showNotice('success', 'Anda telah keluar.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleInitializeLayout = async () => {
    if (!user || !isAdmin) return;
    setInitializingLayout(true);
    try {
      const { plots: createdPlots, residents: createdResidents } =
        await initializeStructuralLayout(user.uid);
      setPlots(createdPlots);
      setResidentsByPlot(createdResidents);
      setHasPersistedData(true);
      setConfigPersisted(true);
      setActivities(DEFAULT_ACTIVITIES.map((a) => ({ ...a, ownerId: user.uid, isPersisted: true })));
      showNotice('success', 'Database warga Blok M7 & M8 berhasil disimpan ke cloud.');
    } catch {
      showNotice('error', 'Gagal menyimpan database ke cloud.');
    } finally {
      setInitializingLayout(false);
    }
  };

  const handleSavePlot = async (input: SavePlotResidentInput) => {
    if (!user || !isAdmin) return;
    setSavingPlot(true);
    try {
      const { plot, resident } = await savePlotAndResident(user.uid, input);
      setPlots((prev) => {
        const exists = prev.some((p) => p.id === plot.id);
        const next = exists
          ? prev.map((p) => (p.id === plot.id ? plot : p))
          : [...prev, plot];
        return next.sort((a, b) => a.sortOrder - b.sortOrder || a.plotNumber.localeCompare(b.plotNumber));
      });
      setHasPersistedData(true);
      if (resident) {
        setResidentsByPlot((prev) => ({ ...prev, [resident.plotId]: resident }));
      }
      setSelectedPlotId(plot.id);
      showNotice('success', `Data kavling ${plot.label} tersimpan.`);
    } finally {
      setSavingPlot(false);
    }
  };

  const handleDeletePlot = async (plot: PlotView) => {
    if (!user || !isAdmin) return;
    setSavingPlot(true);
    try {
      await deletePlotAndResident(plot.id, Boolean(plot.resident));
      setPlots((prev) => prev.filter((p) => p.id !== plot.id));
      setResidentsByPlot((prev) => {
        const copy = { ...prev };
        delete copy[plot.id];
        return copy;
      });
      if (selectedPlotId === plot.id) setSelectedPlotId(null);
      showNotice('success', `Kavling ${plot.label} dihapus.`);
    } finally {
      setSavingPlot(false);
    }
  };

  const handleToggleDue = async (plot: PlotView, field: 'kasPaid' | 'sosialPaid') => {
    if (!user || !isAdmin) return;
    const key = `${plot.id}:${field}`;
    setDueBusyKey(key);
    try {
      const existingDue = duesByPlot[plot.id];
      const nextVal = !(existingDue?.[field] ?? false);
      const saved = await saveDueToggle(user.uid, plot, period, config, existingDue, {
        [field]: nextVal,
      });
      setDuesByPlot((prev) => ({ ...prev, [plot.id]: saved }));
      if (!plot.isPersisted) {
        setPlots((prev) =>
          prev.map((p) => (p.id === plot.id ? { ...p, isPersisted: true, ownerId: user.uid } : p)),
        );
        setHasPersistedData(true);
      }
    } catch {
      showNotice('error', 'Gagal memperbarui status iuran.');
    } finally {
      setDueBusyKey(null);
    }
  };

  const handleSaveConfig = async (payload: {
    name: string;
    kasMonthlyAmount: number;
    sosialMonthlyAmount: number;
  }) => {
    if (!user || !isAdmin) return;
    try {
      const saved = await saveCommunityConfig(user.uid, payload, configPersisted);
      setConfig(saved);
      setConfigPersisted(true);
      showNotice('success', 'Tarif iuran bulanan diperbarui.');
    } catch {
      showNotice('error', 'Gagal memperbarui tarif iuran.');
    }
  };

  const handleSaveActivity = async (input: {
    id: string;
    title: string;
    schedule: string;
    eventDate: string;
    eventTime: string;
    location: string;
    description: string;
    category: ActivityCategory;
    isPersisted: boolean;
  }) => {
    if (!user || !isAdmin) return;
    setSavingActivity(true);
    try {
      const saved = await saveActivity(user.uid, input);
      setActivities((prev) => {
        const exists = prev.some((a) => a.id === saved.id);
        return exists ? prev.map((a) => (a.id === saved.id ? saved : a)) : [...prev, saved];
      });
      showNotice('success', `Kegiatan "${saved.title}" tersimpan.`);
    } finally {
      setSavingActivity(false);
    }
  };

  const handleDeleteActivity = async (id: string) => {
    if (!user || !isAdmin) return;
    try {
      await deleteActivity(id);
      setActivities((prev) => prev.filter((a) => a.id !== id));
      showNotice('success', 'Kegiatan berhasil dihapus.');
    } catch {
      showNotice('error', 'Gagal menghapus kegiatan.');
    }
  };

  const handleSaveArisanState = async (participants: string[], winners: ArisanWinner[]) => {
    if (!user || !isAdmin) return;
    setSavingArisan(true);
    try {
      const saved = await saveArisanState(
        user.uid,
        participants,
        winners,
        arisanState.isPersisted,
      );
      setArisanState(saved);
    } catch (err) {
      showNotice('error', 'Gagal menyimpan daftar spin arisan ke cloud.');
      throw err;
    } finally {
      setSavingArisan(false);
    }
  };

  const adminResidentNames = useMemo(() => {
    if (!isAdmin) return [];
    const seen = new Set<string>();
    const list: string[] = [];
    for (const r of Object.values(residentsByPlot)) {
      const name = r.headOfFamily.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        list.push(name);
      }
    }
    return list.sort((a, b) => a.localeCompare(b, 'id-ID'));
  }, [isAdmin, residentsByPlot]);

  const sortFinance = (list: FinanceEntryDoc[]) =>
    [...list].sort((a, b) => {
      if (a.entryDate && b.entryDate && a.entryDate !== b.entryDate) {
        return b.entryDate.localeCompare(a.entryDate);
      }
      if (a.entryDate && !b.entryDate) return -1;
      if (!a.entryDate && b.entryDate) return 1;
      return b.id.localeCompare(a.id);
    });

  const handleSaveFinanceEntry = async (input: SaveFinanceEntryInput) => {
    if (!user || !isAdmin) return;
    setSavingFinance(true);
    try {
      const saved = await saveFinanceEntry(user.uid, input);
      setFinanceEntries((prev) => {
        const exists = prev.some((e) => e.id === saved.id);
        return sortFinance(
          exists ? prev.map((e) => (e.id === saved.id ? saved : e)) : [saved, ...prev],
        );
      });
      showNotice('success', `Item "${saved.title}" tersimpan.`);
    } finally {
      setSavingFinance(false);
    }
  };

  const handleImportFinanceEntries = async (
    rows: Omit<SaveFinanceEntryInput, 'id' | 'isPersisted'>[],
  ) => {
    if (!user || !isAdmin) return;
    setSavingFinance(true);
    try {
      const created = await batchSaveFinanceEntries(user.uid, rows);
      setFinanceEntries((prev) => sortFinance([...created, ...prev]));
      showNotice('success', `${created.length} baris laporan keuangan berhasil diimpor dari Excel.`);
    } finally {
      setSavingFinance(false);
    }
  };

  const handleDeleteFinanceEntry = async (id: string) => {
    if (!user || !isAdmin) return;
    try {
      await deleteFinanceEntry(id);
      setFinanceEntries((prev) => prev.filter((e) => e.id !== id));
      showNotice('success', 'Item laporan keuangan dihapus.');
    } catch {
      showNotice('error', 'Gagal menghapus item laporan keuangan.');
    }
  };

  const handleSaveDocumentation = async (input: SaveDocumentationInput) => {
    if (!user || !isAdmin) return;
    setSavingDoc(true);
    try {
      const saved = await saveDocumentation(user.uid, input);
      setDocumentations((prev) => {
        const exists = prev.some((d) => d.id === saved.id);
        const next = exists ? prev.map((d) => (d.id === saved.id ? saved : d)) : [saved, ...prev];
        return next.sort((a, b) => {
          if (a.eventDate && b.eventDate && a.eventDate !== b.eventDate) {
            return b.eventDate.localeCompare(a.eventDate);
          }
          if (a.eventDate && !b.eventDate) return -1;
          if (!a.eventDate && b.eventDate) return 1;
          return b.id.localeCompare(a.id);
        });
      });
      showNotice('success', `Dokumentasi "${saved.title}" tersimpan.`);
    } finally {
      setSavingDoc(false);
    }
  };

  const handleDeleteDocumentation = async (id: string) => {
    if (!user || !isAdmin) return;
    try {
      await deleteDocumentation(id);
      setDocumentations((prev) => prev.filter((d) => d.id !== id));
      showNotice('success', 'Dokumentasi berhasil dihapus.');
    } catch {
      showNotice('error', 'Gagal menghapus dokumentasi.');
    }
  };

  const handleAddAdminEmail = async (payload: {
    email: string;
    displayName: string;
    plotId: string;
  }) => {
    if (!user || !isAdmin) return;
    const saved = await addAdminEmail(user.uid, payload);
    setAdminEmails((prev) => {
      const exists = prev.some((a) => a.email === saved.email);
      return exists ? prev.map((a) => (a.email === saved.email ? saved : a)) : [...prev, saved];
    });
    showNotice('success', `${saved.displayName} (${saved.email}) diaktifkan sebagai Admin.`);
  };

  const handleDeleteAdminEmail = async (email: string) => {
    if (!user || !isAdmin) return;
    try {
      await deleteAdminEmail(email);
      setAdminEmails((prev) => prev.filter((a) => a.email !== email));
      showNotice('success', 'Akses admin dicabut.');
    } catch {
      showNotice('error', 'Gagal mencabut akses admin.');
    }
  };

  const openEditModal = (plot: PlotView) => {
    setEditingPlot(plot);
    setModalDefaultBlock(plot.block);
    setModalMode('edit');
    setModalOpen(true);
  };

  const openAddModal = (defaultBlock: BlockId = 'M7') => {
    setEditingPlot(null);
    setModalDefaultBlock(defaultBlock);
    setModalMode('create');
    setModalOpen(true);
  };

  const nextSortOrder = useMemo(() => {
    return plots.reduce((max, p) => Math.max(max, p.sortOrder), 220) + 1;
  }, [plots]);

  return (
    <div className="relative min-h-screen flex flex-col text-slate-100">
      {/* Subtle fixed logo watermark with bright white Border Beam strictly on interior lettering */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none flex items-center justify-center overflow-hidden select-none"
      >
        <div className="relative w-[min(84vw,680px)] max-h-[82vh] aspect-[715/655]">
          <img
            src="/assets/logo-ngopi-bg-transparent.png?v=2"
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain opacity-[0.13]"
          />
          <div className="bg-logo-glow-static-wrap absolute inset-0">
            <div className="bg-logo-outline-mask bg-logo-glow-static absolute inset-0" />
          </div>
          <div className="bg-logo-beam-halo absolute inset-0">
            <div className="bg-logo-outline-mask absolute inset-0">
              <div className="bg-logo-beam-spin" />
            </div>
          </div>
          <div className="bg-logo-outline-mask bg-logo-beam-core absolute inset-0">
            <div className="bg-logo-beam-spin" />
          </div>
        </div>
      </div>

      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        user={user}
        isAdmin={isAdmin}
        authLoading={!authReady || authBusy}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
      />

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 max-w-md px-4 py-2.5 text-xs font-semibold rounded-lg border shadow-lg transition-all flex items-start gap-3 ${
            notice.type === 'success'
              ? 'bg-emerald-950/95 text-emerald-50 border-emerald-500/40'
              : 'bg-red-950/95 text-red-50 border-red-400/40'
          }`}
        >
          <span className="leading-relaxed">{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Tutup pesan"
            className="opacity-70 hover:opacity-100 shrink-0 leading-none text-sm"
          >
            ×
          </button>
        </div>
      )}

      <main className="relative z-10 flex-1 max-w-[1400px] w-full mx-auto px-4 md:px-6 py-6 md:py-8">
        <div className="mb-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 md:gap-6">
          <div className="flex items-center gap-4 md:gap-6 min-w-0">
            <LogoWithGlow className="h-24 sm:h-28 md:h-32" showYellowEffect={false} />
            <div className="min-w-0">
              <h1 className="heading-orange-light text-xl md:text-3xl font-bold tracking-tight">
                Sistem Denah &amp; Data Warga Perumahan
              </h1>
              <p className="text-sm text-emerald-200/80 mt-0.5">
                Group Ngopi Tujuh/Delapan GPR <span aria-hidden="true">·</span> {config.name}
              </p>
            </div>
          </div>

          <div
            role="img"
            aria-label="Visi Grand Permata Residence Blok M7 & M8 — Terus Bergerak Maju, Ciptakan Lingkungan yang Bersih, Aman dan Sehat"
            className="relative w-full lg:w-[460px] xl:w-[580px] aspect-[709/172] shrink-0 rounded-xl overflow-hidden border border-amber-400/30 shadow-lg shadow-black/35 select-none"
          >
            <img
              src="/assets/visi-bg.png?v=2"
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover block"
            />
            <img
              src="/assets/visi-terus.png?v=2"
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="visi-word-anim visi-word-delay-1 pointer-events-none absolute inset-0 w-full h-full object-cover"
            />
            <img
              src="/assets/visi-bergerak.png?v=2"
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="visi-word-anim visi-word-delay-2 pointer-events-none absolute inset-0 w-full h-full object-cover"
            />
            <img
              src="/assets/visi-maju.png?v=2"
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="visi-word-anim visi-word-delay-3 pointer-events-none absolute inset-0 w-full h-full object-cover"
            />
          </div>
        </div>

        {loadingPublic ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 space-y-4">
              <div className="h-52 bg-emerald-950/50 border border-emerald-400/15 rounded-xl animate-pulse" />
              <div className="h-44 bg-emerald-950/50 border border-emerald-400/15 rounded-xl animate-pulse" />
            </div>
            <div className="lg:col-span-8 h-[520px] bg-emerald-950/50 border border-emerald-400/15 rounded-xl animate-pulse" />
          </div>
        ) : activeTab === 'map' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:items-stretch">
            <div className="lg:col-span-4 order-2 lg:order-1">
              <DetailPanel
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                blockFilter={blockFilter}
                onBlockFilterChange={setBlockFilter}
                statusFilter={statusFilter}
                onStatusFilterChange={setStatusFilter}
                selectedPlot={selectedPlot}
                selectedDue={selectedPlot ? duesByPlot[selectedPlot.id] : undefined}
                currentPeriod={period}
                config={config}
                financeEntries={financeEntries}
                activities={activities}
                isAdmin={isAdmin}
                onSignIn={() => void handleSignIn()}
                onEditPlot={openEditModal}
                onOpenTab={setActiveTab}
              />
            </div>

            <section className="lg:col-span-8 order-1 lg:order-2 flex flex-col gap-6">
              <div className="shrink-0">
                <MapCanvas
                  plots={plotViews}
                  selectedPlotId={selectedPlotId}
                  matchedIds={matchedIds}
                  hasActiveFilter={hasActiveFilter}
                  isAdmin={isAdmin}
                  hasPersistedData={hasPersistedData}
                  initializingLayout={initializingLayout}
                  onSelectPlot={(plot) => setSelectedPlotId(plot.id)}
                  onOpenAddPlot={openAddModal}
                  onInitializeLayout={() => void handleInitializeLayout()}
                />
              </div>
              <div className="relative w-full aspect-[709/172] lg:aspect-auto lg:flex-1 lg:min-h-[120px] rounded-xl overflow-hidden border border-amber-400/25 bg-[#06241b]/65 shadow-lg shadow-black/30">
                <img
                  src="/assets/aistudio/The_Spirit_Of_Togetherness_And_Unity_5853908d.png"
                  alt="The Spirit Of Togetherness And Unity"
                  referrerPolicy="no-referrer"
                  className="w-full h-full lg:absolute lg:inset-0 object-cover object-center block"
                />
              </div>
            </section>
          </div>
        ) : activeTab === 'directory' ? (
          <DirectoryView
            plots={plotViews}
            adminEmails={adminEmails}
            isAdmin={isAdmin}
            onSignIn={() => void handleSignIn()}
            onEditPlot={openEditModal}
            onAddPlot={() => openAddModal('M7')}
            onAddAdminEmail={handleAddAdminEmail}
            onDeleteAdminEmail={handleDeleteAdminEmail}
          />
        ) : activeTab === 'dues' ? (
          <DuesView
            plots={plotViews}
            duesByPlot={duesByPlot}
            financeEntries={financeEntries}
            savingFinance={savingFinance}
            period={period}
            onPeriodChange={setPeriod}
            config={config}
            isAdmin={isAdmin}
            busyKey={dueBusyKey}
            onSignIn={() => void handleSignIn()}
            onToggleDue={handleToggleDue}
            onSaveConfig={handleSaveConfig}
            onSaveFinanceEntry={handleSaveFinanceEntry}
            onImportFinanceEntries={handleImportFinanceEntries}
            onDeleteFinanceEntry={handleDeleteFinanceEntry}
          />
        ) : activeTab === 'activities' ? (
          <ActivitiesView
            activities={activities}
            arisanState={arisanState}
            residentNames={adminResidentNames}
            isAdmin={isAdmin}
            saving={savingActivity}
            savingArisan={savingArisan}
            onSaveActivity={handleSaveActivity}
            onDeleteActivity={handleDeleteActivity}
            onSaveArisanState={handleSaveArisanState}
          />
        ) : (
          <DocumentationView
            items={documentations}
            isAdmin={isAdmin}
            saving={savingDoc}
            onSaveItem={handleSaveDocumentation}
            onDeleteItem={handleDeleteDocumentation}
          />
        )}
      </main>

      <footer className="relative z-10 border-t border-emerald-400/15 bg-[#041b14]/55 backdrop-blur-md mt-10">
        <div className="max-w-[1400px] mx-auto px-4 md:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-100/70">
          <div className="inline-flex items-center gap-2.5">
            <LogoWithGlow className="h-8" />
            <span>Group Ngopi Tujuh/Delapan GPR · Peta Denah &amp; Data Warga Blok M7 &amp; M8</span>
          </div>
          <span>Data kontak penghuni dilindungi khusus untuk pengelola</span>
        </div>
      </footer>

      <PlotEditorModal
        open={modalOpen}
        mode={modalMode}
        initialPlot={editingPlot}
        defaultBlock={modalDefaultBlock}
        nextSortOrder={nextSortOrder}
        saving={savingPlot}
        onClose={() => setModalOpen(false)}
        onSave={handleSavePlot}
        onDelete={handleDeletePlot}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <NeighborhoodApp />
    </ErrorBoundary>
  );
}
