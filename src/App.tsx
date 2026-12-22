import { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Bookmark,
  Home,
  Pill,
  Settings,
  Stethoscope,
} from 'lucide-react';
import {
  ALL_SYMPTOMS,
  ICD11_CHAPTERS,
  LOCAL_DRUG_MAPPINGS,
  STARTER_DISEASES,
  STARTER_DRUGS,
  STARTER_INTERACTIONS,
} from './data/starterDataset';
import type {
  BookmarkItem,
  DiseaseEntry,
  DrugEntry,
  LocalDrugMapping,
  SearchHistoryItem,
} from './types/medical';
import { localStore, type FontSizeOption } from './services/localStore';
import { DisclaimerModal } from './components/DisclaimerModal';
import { HomeView } from './components/HomeView';
import { DiseasesView } from './components/DiseasesView';
import { DrugsView } from './components/DrugsView';
import { InteractionView } from './components/InteractionView';
import { SavedAndSettingsView } from './components/SavedAndSettingsView';
import { DiseaseDetailView } from './components/DiseaseDetailView';
import { DrugDetailView } from './components/DrugDetailView';

type NavTab = 'home' | 'diseases' | 'drugs' | 'interactions' | 'saved' | 'settings';

export default function App() {
  const [disclaimerAccepted, setDisclaimerAccepted] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return true;
    return localStore.isDisclaimerAccepted();
  });
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [selectedDisease, setSelectedDisease] = useState<DiseaseEntry | null>(null);
  const [selectedDrug, setSelectedDrug] = useState<DrugEntry | null>(null);

  const [darkMode, setDarkMode] = useState<boolean>(() => localStore.isDarkMode());
  const [fontSize, setFontSize] = useState<FontSizeOption>(() => localStore.getFontSize());
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() => localStore.getBookmarks());
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>(() =>
    localStore.getSearchHistory(),
  );
  const [customDiseases, setCustomDiseases] = useState<DiseaseEntry[]>(() =>
    localStore.getCustomDiseases(),
  );
  const [customDrugs, setCustomDrugs] = useState<DrugEntry[]>(() =>
    localStore.getCustomDrugs(),
  );
  const [customMappings, setCustomMappings] = useState<LocalDrugMapping[]>(() =>
    localStore.getCustomMappings(),
  );
  const [cacheCount, setCacheCount] = useState<number>(() => localStore.getApiCacheCount());

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStore.setDarkMode(darkMode);
  }, [darkMode]);

  useEffect(() => {
    localStore.setFontSize(fontSize);
  }, [fontSize]);

  const allDiseases = [...STARTER_DISEASES, ...customDiseases];
  const allDrugs = [...STARTER_DRUGS, ...customDrugs];
  const allMappings = [...LOCAL_DRUG_MAPPINGS, ...customMappings];
  const allSymptoms = Array.from(
    new Set([...ALL_SYMPTOMS, ...customDiseases.flatMap((d) => d.symptoms)]),
  ).sort((a, b) => a.localeCompare(b, 'id'));

  function handleAcceptDisclaimer() {
    localStore.setDisclaimerAccepted(true);
    setDisclaimerAccepted(true);
  }

  function handleToggleBookmark(
    id: string,
    type: 'disease' | 'drug',
    title: string,
    subtitle: string,
  ) {
    setBookmarks((prev) => {
      const exists = prev.some((b) => b.id === id && b.type === type);
      const updated = exists
        ? prev.filter((b) => !(b.id === id && b.type === type))
        : [{ id, type, title, subtitle, savedAt: new Date().toISOString() }, ...prev];
      localStore.saveBookmarks(updated);
      return updated;
    });
  }

  function handleRecordSearch(query: string, scope: 'global' | 'disease' | 'drug') {
    const clean = query.trim();
    if (!clean) return;
    setSearchHistory((prev) => {
      const filtered = prev.filter((h) => h.query.toLowerCase() !== clean.toLowerCase());
      const next: SearchHistoryItem[] = [
        {
          id: `${Date.now()}`,
          query: clean,
          scope,
          timestamp: new Date().toISOString(),
        },
        ...filtered,
      ].slice(0, 20);
      localStore.saveSearchHistory(next);
      return next;
    });
    setCacheCount(localStore.getApiCacheCount());
  }

  function handleImportData(payload: {
    diseases: DiseaseEntry[];
    drugs: DrugEntry[];
    localMappings: LocalDrugMapping[];
  }) {
    if (payload.diseases.length > 0) {
      const merged = [...customDiseases, ...payload.diseases];
      setCustomDiseases(merged);
      localStore.saveCustomDiseases(merged);
    }
    if (payload.drugs.length > 0) {
      const merged = [...customDrugs, ...payload.drugs];
      setCustomDrugs(merged);
      localStore.saveCustomDrugs(merged);
    }
    if (payload.localMappings.length > 0) {
      const merged = [...customMappings, ...payload.localMappings];
      setCustomMappings(merged);
      localStore.saveCustomMappings(merged);
    }
  }

  function navigateTab(tab: NavTab) {
    setSelectedDisease(null);
    setSelectedDrug(null);
    setActiveTab(tab);
  }

  const fontScaleClass =
    fontSize === 'xlarge'
      ? 'text-[18px]'
      : fontSize === 'large'
        ? 'text-[16.5px]'
        : 'text-[15px]';

  const navItems: { id: NavTab; label: string }[] = [
    { id: 'home', label: 'Beranda' },
    { id: 'diseases', label: 'Penyakit' },
    { id: 'drugs', label: 'Obat' },
    { id: 'interactions', label: 'Cek Interaksi' },
    { id: 'saved', label: 'Tersimpan' },
  ];

  return (
    <div
      className={`min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 ${fontScaleClass}`}
    >
      {!disclaimerAccepted && <DisclaimerModal onAccept={handleAcceptDisclaimer} />}

      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:h-16 sm:px-6">
          <button
            type="button"
            onClick={() => navigateTab('home')}
            className="text-lg font-bold tracking-tight text-teal-800 dark:text-teal-300 whitespace-nowrap shrink-0"
          >
            Medipedia ID
          </button>

          <nav
            aria-label="Navigasi Utama"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id && !selectedDisease && !selectedDrug;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTab(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-b-2 border-teal-700 font-semibold text-teal-800 dark:border-teal-400 dark:text-teal-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => navigateTab('settings')}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'settings'
                  ? 'bg-teal-700 text-white dark:bg-teal-600'
                  : 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white'
              }`}
            >
              <Settings className="h-3.5 w-3.5" />
              <span>Pengaturan</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6 md:pb-12">
        {selectedDrug ? (
          <DrugDetailView
            drug={selectedDrug}
            isBookmarked={bookmarks.some((b) => b.id === selectedDrug.id && b.type === 'drug')}
            onToggleBookmark={() =>
              handleToggleBookmark(
                selectedDrug.id,
                'drug',
                selectedDrug.genericName,
                `${selectedDrug.kfaCode} · ${selectedDrug.indonesianBrands.join(', ')}`,
              )
            }
            onBack={() => setSelectedDrug(null)}
          />
        ) : selectedDisease ? (
          <DiseaseDetailView
            disease={selectedDisease}
            allDrugs={allDrugs}
            isBookmarked={bookmarks.some(
              (b) => b.id === selectedDisease.id && b.type === 'disease',
            )}
            onToggleBookmark={() =>
              handleToggleBookmark(
                selectedDisease.id,
                'disease',
                selectedDisease.commonNameId,
                `ICD-11 ${selectedDisease.icd11Code} · ${selectedDisease.medicalName}`,
              )
            }
            onSelectDrug={(drug) => setSelectedDrug(drug)}
            onBack={() => setSelectedDisease(null)}
          />
        ) : activeTab === 'home' ? (
          <HomeView
            chapters={ICD11_CHAPTERS}
            diseases={allDiseases}
            drugs={allDrugs}
            allSymptoms={allSymptoms}
            onSelectDisease={(d) => setSelectedDisease(d)}
            onSelectDrug={(dr) => setSelectedDrug(dr)}
            onOpenTab={(t) => navigateTab(t)}
            onRecordSearch={handleRecordSearch}
          />
        ) : activeTab === 'diseases' ? (
          <DiseasesView
            chapters={ICD11_CHAPTERS}
            diseases={allDiseases}
            onSelectDisease={(d) => setSelectedDisease(d)}
          />
        ) : activeTab === 'drugs' ? (
          <DrugsView
            drugs={allDrugs}
            localMappings={allMappings}
            onSelectDrug={(dr) => setSelectedDrug(dr)}
          />
        ) : activeTab === 'interactions' ? (
          <InteractionView drugs={allDrugs} localRules={STARTER_INTERACTIONS} />
        ) : (
          <SavedAndSettingsView
            mode={activeTab === 'settings' ? 'settings' : 'saved'}
            bookmarks={bookmarks}
            searchHistory={searchHistory}
            diseases={allDiseases}
            drugs={allDrugs}
            localMappings={allMappings}
            darkMode={darkMode}
            fontSize={fontSize}
            cacheCount={cacheCount}
            onToggleDarkMode={() => setDarkMode((prev) => !prev)}
            onChangeFontSize={setFontSize}
            onClearCache={() => {
              localStore.clearApiCache();
              setCacheCount(0);
              fetch('/api/cache/clear', { method: 'POST' }).catch(() => {});
            }}
            onClearHistory={() => {
              setSearchHistory([]);
              localStore.saveSearchHistory([]);
            }}
            onRemoveBookmark={(id, type) => handleToggleBookmark(id, type, '', '')}
            onOpenBookmark={(item) => {
              if (item.type === 'disease') {
                const found = allDiseases.find((d) => d.id === item.id);
                if (found) setSelectedDisease(found);
              } else {
                const found = allDrugs.find((d) => d.id === item.id);
                if (found) setSelectedDrug(found);
              }
            }}
            onImportData={handleImportData}
            onOpenDisclaimer={() => setDisclaimerAccepted(false)}
          />
        )}
      </main>

      {/* Mobile 5-Tab Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi Bawah Ponsel"
        className="fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-5 border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 md:hidden"
      >
        <button
          type="button"
          onClick={() => navigateTab('home')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            activeTab === 'home'
              ? 'text-teal-700 dark:text-teal-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Home className="h-5 w-5" />
          <span>Beranda</span>
        </button>

        <button
          type="button"
          onClick={() => navigateTab('diseases')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            activeTab === 'diseases'
              ? 'text-teal-700 dark:text-teal-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Stethoscope className="h-5 w-5" />
          <span>Penyakit</span>
        </button>

        <button
          type="button"
          onClick={() => navigateTab('drugs')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            activeTab === 'drugs'
              ? 'text-teal-700 dark:text-teal-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Pill className="h-5 w-5" />
          <span>Obat</span>
        </button>

        <button
          type="button"
          onClick={() => navigateTab('interactions')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            activeTab === 'interactions'
              ? 'text-teal-700 dark:text-teal-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <ArrowLeftRight className="h-5 w-5" />
          <span>Interaksi</span>
        </button>

        <button
          type="button"
          onClick={() => navigateTab('saved')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            activeTab === 'saved'
              ? 'text-teal-700 dark:text-teal-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Bookmark className="h-5 w-5" />
          <span>Tersimpan</span>
        </button>
      </nav>
    </div>
  );
}
