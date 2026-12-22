import { ICD11_CHAPTERS, STARTER_DISEASES } from '../data/starterDataset';
import { TtlMapCache } from './cache';

interface WhoTokenState {
  accessToken: string;
  expiresAt: number;
}

const icdCache = new TtlMapCache<unknown>(1000 * 60 * 60 * 6, 300);
let tokenState: WhoTokenState | null = null;

const WHO_TOKEN_URL = 'https://icdaccessmanagement.who.int/connect/token';
const WHO_API_BASE = 'https://id.who.int/icd/release/11/2026-01/mms';

function hasWhoCredentials(): boolean {
  return Boolean(process.env.WHO_CLIENT_ID?.trim() && process.env.WHO_CLIENT_SECRET?.trim());
}

async function getWhoAccessToken(): Promise<string> {
  if (tokenState && Date.now() < tokenState.expiresAt - 60_000) {
    return tokenState.accessToken;
  }
  const clientId = process.env.WHO_CLIENT_ID?.trim();
  const clientSecret = process.env.WHO_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new Error('WHO_ICD_CREDENTIALS_MISSING');
  }

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    scope: 'icdapi_access',
    grant_type: 'client_credentials',
  });

  const res = await fetch(WHO_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!res.ok) {
    throw new Error(`WHO OAuth error (${res.status})`);
  }

  const data = (await res.json()) as { access_token: string; expires_in: number };
  tokenState = {
    accessToken: data.access_token,
    expiresAt: Date.now() + (data.expires_in || 3600) * 1000,
  };
  return tokenState.accessToken;
}

async function fetchWhoJson(url: string, lang: string): Promise<Record<string, unknown>> {
  const token = await getWhoAccessToken();
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      'API-Version': 'v2',
      Accept: 'application/json',
      'Accept-Language': lang || 'id',
    },
  });
  if (!res.ok) {
    throw new Error(`WHO ICD API error (${res.status})`);
  }
  return (await res.json()) as Record<string, unknown>;
}

export async function getIcdChapters() {
  const cacheKey = 'icd:chapters:2026-01';
  const cached = icdCache.get(cacheKey);
  if (cached) {
    return {
      source: 'cache_offline',
      release: '2026-01',
      chapters: cached,
    };
  }

  if (hasWhoCredentials()) {
    try {
      const rootData = await fetchWhoJson(WHO_API_BASE, 'id');
      if (Array.isArray(rootData.child)) {
        icdCache.set(cacheKey, ICD11_CHAPTERS);
        return {
          source: 'online_api',
          release: '2026-01',
          whoRootTitle: rootData.title,
          chapters: ICD11_CHAPTERS,
        };
      }
    } catch {
      // Fallback safely to bundled 26+2 chapter mapping
    }
  }

  icdCache.set(cacheKey, ICD11_CHAPTERS);
  return {
    source: 'starter_lokal',
    release: '2026-01',
    chapters: ICD11_CHAPTERS,
  };
}

export async function searchIcd(query: string, lang = 'id') {
  const q = query.trim();
  if (!q) {
    return { source: 'starter_lokal', query: q, results: [] };
  }

  const cacheKey = `icd:search:${lang}:${q.toLowerCase()}`;
  const cached = icdCache.get(cacheKey);
  if (cached) {
    return { source: 'cache_offline', query: q, results: cached };
  }

  if (hasWhoCredentials()) {
    try {
      const searchUrl = `${WHO_API_BASE}/search?q=${encodeURIComponent(q)}&subtreeFilterUsesFoundationDescendants=false&includeKeywordResult=true&useFlexisearch=true&flatResults=true`;
      let data = await fetchWhoJson(searchUrl, lang);
      let usedLang = lang;
      const entities = Array.isArray(data.destinationEntities) ? data.destinationEntities : [];

      if (entities.length === 0 && lang === 'id') {
        data = await fetchWhoJson(searchUrl, 'en');
        usedLang = 'en';
      }

      const mapped = (Array.isArray(data.destinationEntities) ? data.destinationEntities : [])
        .slice(0, 15)
        .map((item: Record<string, unknown>) => ({
          id: String(item.id || '').split('/').pop() || String(item.theCode || ''),
          whoUri: String(item.id || ''),
          icd11Code: String(item.theCode || '-'),
          title: String(item.title || '').replace(/<[^>]+>/g, ''),
          language: usedLang,
          chapter: String(item.chapter || ''),
          score: Number(item.score || 0),
          isIndonesianAvailable: usedLang === 'id',
        }));

      icdCache.set(cacheKey, mapped);
      return { source: 'online_api', query: q, results: mapped };
    } catch {
      // Fallback to starter search below
    }
  }

  const lower = q.toLowerCase();
  const localMatches = STARTER_DISEASES.filter(
    (d) =>
      d.commonNameId.toLowerCase().includes(lower) ||
      d.medicalName.toLowerCase().includes(lower) ||
      d.icd11Code.toLowerCase().includes(lower) ||
      d.symptoms.some((s) => s.toLowerCase().includes(lower)),
  ).map((d) => ({
    id: d.id,
    whoUri: `http://id.who.int/icd/release/11/2026-01/mms/${d.icd11Code}`,
    icd11Code: d.icd11Code,
    title: d.commonNameId,
    medicalName: d.medicalName,
    summary: d.summaryId,
    language: 'id',
    chapter: d.chapterCode,
    isIndonesianAvailable: true,
  }));

  // Keyless free public fallback via NLM ClinicalTables (no API key required)
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const nlmUrl = `https://clinicaltables.nlm.nih.gov/api/icd10cm/v3/search?sf=code,name&terms=${encodeURIComponent(q)}&maxList=8`;
    const nlmRes = await fetch(nlmUrl, { signal: controller.signal });
    clearTimeout(timeout);
    if (nlmRes.ok) {
      const payload = (await nlmRes.json()) as unknown[];
      const rows = Array.isArray(payload[3]) ? (payload[3] as [string, string][]) : [];
      const remoteFree = rows.map(([code, name]) => ({
        id: `nlm-${code}`,
        whoUri: '',
        icd11Code: `${code} (ICD-10-CM Gratis)`,
        title: name,
        language: 'en',
        chapter: '-',
        isIndonesianAvailable: false,
      }));
      const merged = [...localMatches, ...remoteFree].slice(0, 15);
      icdCache.set(cacheKey, merged);
      return {
        source: remoteFree.length > 0 ? 'online_api' : 'starter_lokal',
        query: q,
        results: merged,
      };
    }
  } catch {
    // Offline fallback below
  }

  icdCache.set(cacheKey, localMatches);
  return { source: 'starter_lokal', query: q, results: localMatches };
}

export async function getIcdEntity(entityId: string, lang = 'id') {
  const safeId = entityId.trim();
  const cacheKey = `icd:entity:${lang}:${safeId}`;
  const cached = icdCache.get(cacheKey);
  if (cached) {
    return { source: 'cache_offline', entity: cached };
  }

  const localDisease = STARTER_DISEASES.find(
    (d) => d.id === safeId || d.icd11Code.toLowerCase() === safeId.toLowerCase(),
  );

  if (hasWhoCredentials() && /^\d+$/.test(safeId)) {
    try {
      const entityUrl = `${WHO_API_BASE}/${encodeURIComponent(safeId)}`;
      let data = await fetchWhoJson(entityUrl, lang);
      let usedLang = lang;
      if (!data.definition && lang === 'id') {
        data = await fetchWhoJson(entityUrl, 'en');
        usedLang = 'en';
      }
      const titleObj = data.title as Record<string, string> | undefined;
      const defObj = data.definition as Record<string, string> | undefined;
      const result = {
        id: safeId,
        icd11Code: String(data.code || safeId),
        title: titleObj?.['@value'] || 'Tanpa judul',
        definition: defObj?.['@value'] || 'Definisi tidak tersedia pada entri WHO.',
        language: usedLang,
        isIndonesianAvailable: usedLang === 'id',
        parents: Array.isArray(data.parent) ? data.parent : [],
        children: Array.isArray(data.child) ? data.child : [],
        sumber_referensi: 'WHO ICD-11 API v2 (2026-01) · Lisensi CC BY-ND 3.0 IGO',
      };
      icdCache.set(cacheKey, result);
      return { source: 'online_api', entity: result };
    } catch {
      // Fallback to local
    }
  }

  if (localDisease) {
    icdCache.set(cacheKey, localDisease);
    return { source: 'starter_lokal', entity: localDisease };
  }

  return null;
}

export function clearIcdCache() {
  icdCache.clear();
}
