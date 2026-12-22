import type {
  BookmarkItem,
  ConnectionSource,
  DiseaseEntry,
  DrugEntry,
  InteractionMatchResult,
  LocalDrugMapping,
  SearchHistoryItem,
} from '../types/medical';

const KEYS = {
  DISCLAIMER: 'medipedia_disclaimer_accepted_v1',
  DARK_MODE: 'medipedia_dark_mode_v1',
  FONT_SIZE: 'medipedia_font_size_v1',
  BOOKMARKS: 'medipedia_bookmarks_v1',
  HISTORY: 'medipedia_search_history_v1',
  CUSTOM_DISEASES: 'medipedia_custom_diseases_v1',
  CUSTOM_DRUGS: 'medipedia_custom_drugs_v1',
  CUSTOM_MAPPINGS: 'medipedia_custom_mappings_v1',
  API_CACHE: 'medipedia_api_cache_v1',
};

export type FontSizeOption = 'normal' | 'large' | 'xlarge';

interface CachedApiRecord {
  key: string;
  payload: unknown;
  savedAt: string;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export const localStore = {
  isDisclaimerAccepted(): boolean {
    return localStorage.getItem(KEYS.DISCLAIMER) === 'true';
  },
  setDisclaimerAccepted(val: boolean): void {
    localStorage.setItem(KEYS.DISCLAIMER, val ? 'true' : 'false');
  },
  isDarkMode(): boolean {
    return localStorage.getItem(KEYS.DARK_MODE) === 'true';
  },
  setDarkMode(val: boolean): void {
    localStorage.setItem(KEYS.DARK_MODE, val ? 'true' : 'false');
  },
  getFontSize(): FontSizeOption {
    const raw = localStorage.getItem(KEYS.FONT_SIZE);
    if (raw === 'large' || raw === 'xlarge') return raw;
    return 'normal';
  },
  setFontSize(val: FontSizeOption): void {
    localStorage.setItem(KEYS.FONT_SIZE, val);
  },
  getBookmarks(): BookmarkItem[] {
    return readJson<BookmarkItem[]>(KEYS.BOOKMARKS, []);
  },
  saveBookmarks(items: BookmarkItem[]): void {
    writeJson(KEYS.BOOKMARKS, items);
  },
  getSearchHistory(): SearchHistoryItem[] {
    return readJson<SearchHistoryItem[]>(KEYS.HISTORY, []);
  },
  saveSearchHistory(items: SearchHistoryItem[]): void {
    writeJson(KEYS.HISTORY, items);
  },
  getCustomDiseases(): DiseaseEntry[] {
    return readJson<DiseaseEntry[]>(KEYS.CUSTOM_DISEASES, []);
  },
  saveCustomDiseases(items: DiseaseEntry[]): void {
    writeJson(KEYS.CUSTOM_DISEASES, items);
  },
  getCustomDrugs(): DrugEntry[] {
    return readJson<DrugEntry[]>(KEYS.CUSTOM_DRUGS, []);
  },
  saveCustomDrugs(items: DrugEntry[]): void {
    writeJson(KEYS.CUSTOM_DRUGS, items);
  },
  getCustomMappings(): LocalDrugMapping[] {
    return readJson<LocalDrugMapping[]>(KEYS.CUSTOM_MAPPINGS, []);
  },
  saveCustomMappings(items: LocalDrugMapping[]): void {
    writeJson(KEYS.CUSTOM_MAPPINGS, items);
  },
  getApiCacheMap(): Record<string, CachedApiRecord> {
    return readJson<Record<string, CachedApiRecord>>(KEYS.API_CACHE, {});
  },
  setApiCacheEntry(key: string, payload: unknown): void {
    const map = this.getApiCacheMap();
    map[key] = { key, payload, savedAt: new Date().toISOString() };
    writeJson(KEYS.API_CACHE, map);
  },
  getApiCacheEntry<T>(key: string): T | null {
    const map = this.getApiCacheMap();
    return (map[key]?.payload as T) || null;
  },
  getApiCacheCount(): number {
    return Object.keys(this.getApiCacheMap()).length;
  },
  clearApiCache(): void {
    localStorage.removeItem(KEYS.API_CACHE);
  },
};

export interface RemoteIcdResult {
  id: string;
  icd11Code: string;
  title: string;
  medicalName?: string;
  summary?: string;
  language: string;
  chapter?: string;
  isIndonesianAvailable: boolean;
}

export interface RemoteDrugResult {
  id: string;
  genericName: string;
  brandNames: string[];
  activeIngredients: string[];
  indications: string | null;
  warnings: string | null;
  contraindications: string | null;
  boxedWarning: string | null;
  drugInteractions: string | null;
  sumber_referensi: string;
}

export async function fetchIcdSearchHybrid(
  query: string,
): Promise<{ source: ConnectionSource; results: RemoteIcdResult[] }> {
  const key = `icd_search_${query.toLowerCase().trim()}`;
  try {
    const res = await fetch(`/api/icd/search?q=${encodeURIComponent(query)}&lang=id`);
    if (res.ok) {
      const data = (await res.json()) as {
        source: ConnectionSource;
        results: RemoteIcdResult[];
      };
      localStore.setApiCacheEntry(key, data.results);
      return { source: data.source || 'online_api', results: data.results || [] };
    }
  } catch {
    // Fallback to offline cache
  }
  const cached = localStore.getApiCacheEntry<RemoteIcdResult[]>(key);
  return { source: 'cache_offline', results: cached || [] };
}

export async function fetchDrugSearchHybrid(
  query: string,
): Promise<{ source: ConnectionSource; results: RemoteDrugResult[] }> {
  const key = `drug_search_${query.toLowerCase().trim()}`;
  try {
    const res = await fetch(`/api/drug/search?q=${encodeURIComponent(query)}`);
    if (res.ok) {
      const data = (await res.json()) as {
        source: ConnectionSource;
        results: RemoteDrugResult[];
      };
      localStore.setApiCacheEntry(key, data.results);
      return { source: data.source || 'online_api', results: data.results || [] };
    }
  } catch {
    // Fallback to offline cache
  }
  const cached = localStore.getApiCacheEntry<RemoteDrugResult[]>(key);
  return { source: 'cache_offline', results: cached || [] };
}

export async function fetchInteractionsHybrid(
  ingredients: string[],
): Promise<{ source: ConnectionSource; interactions: InteractionMatchResult[] }> {
  const key = `interactions_${ingredients.map((i) => i.toLowerCase()).sort().join('|')}`;
  try {
    const res = await fetch('/api/drug/interactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ingredients }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        source: ConnectionSource;
        interactions: InteractionMatchResult[];
      };
      localStore.setApiCacheEntry(key, data.interactions);
      return {
        source: data.source || 'online_api',
        interactions: data.interactions || [],
      };
    }
  } catch {
    // Fallback to offline cache
  }
  const cached = localStore.getApiCacheEntry<InteractionMatchResult[]>(key);
  return { source: 'cache_offline', interactions: cached || [] };
}
