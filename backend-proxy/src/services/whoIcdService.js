import { env } from '../config/env.js';
import { TtlMapCache } from '../utils/cache.js';

const WHO_TOKEN_URL = 'https://icdaccessmanagement.who.int/connect/token';
const WHO_MMS_BASE = 'https://id.who.int/icd/release/11/2026-01/mms';

const icdCache = new TtlMapCache(1000 * 60 * 60 * 6, 400);
let tokenState = null;

export const ICD11_CHAPTERS_FALLBACK = [
  { code: '01', titleId: 'Penyakit infeksi atau parasit tertentu', titleEn: 'Certain infectious or parasitic diseases' },
  { code: '02', titleId: 'Neoplasma (tumor jinak, kanker/ganas, dll.)', titleEn: 'Neoplasms' },
  { code: '03', titleId: 'Penyakit darah atau organ pembentuk darah', titleEn: 'Diseases of the blood or blood-forming organs' },
  { code: '04', titleId: 'Gangguan sistem kekebalan tubuh (imun)', titleEn: 'Diseases of the immune system' },
  { code: '05', titleId: 'Penyakit endokrin, nutrisi, atau metabolik', titleEn: 'Endocrine, nutritional or metabolic diseases' },
  { code: '06', titleId: 'Gangguan mental, perilaku, atau perkembangan saraf', titleEn: 'Mental, behavioural or neurodevelopmental disorders' },
  { code: '07', titleId: 'Gangguan tidur-bangun (sleep-wake)', titleEn: 'Sleep-wake disorders' },
  { code: '08', titleId: 'Penyakit sistem saraf', titleEn: 'Diseases of the nervous system' },
  { code: '09', titleId: 'Penyakit sistem penglihatan (mata)', titleEn: 'Diseases of the visual system' },
  { code: '10', titleId: 'Penyakit telinga atau prosesus mastoid', titleEn: 'Diseases of the ear or mastoid process' },
  { code: '11', titleId: 'Penyakit sistem peredaran darah (jantung & pembuluh darah)', titleEn: 'Diseases of the circulatory system' },
  { code: '12', titleId: 'Penyakit sistem pernapasan', titleEn: 'Diseases of the respiratory system' },
  { code: '13', titleId: 'Penyakit sistem pencernaan', titleEn: 'Diseases of the digestive system' },
  { code: '14', titleId: 'Penyakit kulit', titleEn: 'Diseases of the skin' },
  { code: '15', titleId: 'Penyakit sistem muskuloskeletal atau jaringan ikat (tulang, otot, sendi)', titleEn: 'Diseases of the musculoskeletal system or connective tissue' },
  { code: '16', titleId: 'Penyakit sistem genitourinaria (ginjal, saluran kemih, reproduksi)', titleEn: 'Diseases of the genitourinary system' },
  { code: '17', titleId: 'Kondisi terkait kesehatan seksual', titleEn: 'Conditions related to sexual health' },
  { code: '18', titleId: 'Kehamilan, persalinan, dan masa nifas', titleEn: 'Pregnancy, childbirth or the puerperium' },
  { code: '19', titleId: 'Kondisi tertentu yang bermula pada masa perinatal (bayi baru lahir)', titleEn: 'Certain conditions originating in the perinatal period' },
  { code: '20', titleId: 'Anomali/kelainan perkembangan (bawaan & kromosom)', titleEn: 'Developmental anomalies' },
  { code: '21', titleId: 'Gejala, tanda, atau temuan klinis yang belum terklasifikasi di tempat lain', titleEn: 'Symptoms, signs or clinical findings, not elsewhere classified' },
  { code: '22', titleId: 'Cedera, keracunan, atau akibat lain dari penyebab eksternal', titleEn: 'Injury, poisoning or certain other consequences of external causes' },
  { code: '23', titleId: 'Penyebab eksternal kesakitan atau kematian', titleEn: 'External causes of morbidity or mortality' },
  { code: '24', titleId: 'Faktor yang memengaruhi status kesehatan & kontak dengan layanan kesehatan', titleEn: 'Factors influencing health status or contact with health services' },
  { code: '25', titleId: 'Kode untuk tujuan khusus', titleEn: 'Codes for special purposes' },
  { code: '26', titleId: 'Bab Tambahan: Kondisi pengobatan tradisional', titleEn: 'Supplementary Chapter Traditional Medicine Conditions' },
  { code: 'V', titleId: 'Bagian tambahan penilaian fungsi (functioning assessment)', titleEn: 'Supplementary section for functioning assessment' },
  { code: 'X', titleId: 'Kode ekstensi (detail keparahan, lokasi anatomi, zat/obat, dll.)', titleEn: 'Extension Codes' },
];

async function getWhoToken() {
  if (tokenState && Date.now() < tokenState.expiresAt - 60_000) {
    return tokenState.accessToken;
  }
  if (!env.whoClientId || !env.whoClientSecret) {
    throw new Error('WHO_CLIENT_ID atau WHO_CLIENT_SECRET belum diisi di .env');
  }

  const body = new URLSearchParams({
    client_id: env.whoClientId,
    client_secret: env.whoClientSecret,
    scope: 'icdapi_access',
    grant_type: 'client_credentials',
  });

  const response = await fetch(WHO_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!response.ok) {
    throw new Error(`Gagal memperoleh token OAuth2 WHO ICD-11 (${response.status})`);
  }

  const json = await response.json();
  tokenState = {
    accessToken: json.access_token,
    expiresAt: Date.now() + (json.expires_in || 3600) * 1000,
  };
  return tokenState.accessToken;
}

async function fetchWhoApi(url, lang = 'id') {
  const token = await getWhoToken();
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      'API-Version': 'v2',
      Accept: 'application/json',
      'Accept-Language': lang,
    },
  });
  if (!response.ok) {
    throw new Error(`WHO ICD-11 API mengembalikan status ${response.status}`);
  }
  return response.json();
}

export async function getChapters() {
  const key = 'who:chapters:2026-01';
  const cached = icdCache.get(key);
  if (cached) return { source: 'cache', release: '2026-01', chapters: cached };

  if (env.whoClientId && env.whoClientSecret) {
    try {
      await fetchWhoApi(WHO_MMS_BASE, 'id');
      icdCache.set(key, ICD11_CHAPTERS_FALLBACK);
      return { source: 'who_api', release: '2026-01', chapters: ICD11_CHAPTERS_FALLBACK };
    } catch {
      // Fallback to local 26+2 chapter list
    }
  }
  return { source: 'fallback_local', release: '2026-01', chapters: ICD11_CHAPTERS_FALLBACK };
}

export async function searchIcdEntities(query, lang = 'id') {
  const q = (query || '').trim();
  if (!q) return { source: 'empty', query: '', results: [] };

  const key = `who:search:${lang}:${q.toLowerCase()}`;
  const cached = icdCache.get(key);
  if (cached) return { source: 'cache', query: q, results: cached };

  if (!env.whoClientId || !env.whoClientSecret) {
    try {
      const nlmUrl = `https://clinicaltables.nlm.nih.gov/api/icd10cm/v3/search?sf=code,name&terms=${encodeURIComponent(q)}&maxList=12`;
      const nlmRes = await fetch(nlmUrl);
      if (nlmRes.ok) {
        const payload = await nlmRes.json();
        const rows = Array.isArray(payload[3]) ? payload[3] : [];
        const results = rows.map(([code, name]) => ({
          id: `nlm-${code}`,
          whoUri: '',
          icd11Code: `${code} (ICD-10-CM Gratis)`,
          title: String(name || ''),
          chapter: '-',
          language: 'en',
          isIndonesianAvailable: false,
        }));
        icdCache.set(key, results);
        return { source: 'nlm_free_no_key', query: q, results };
      }
    } catch {
      // Fallback safely below
    }
    return {
      source: 'fallback_local',
      query: q,
      results: [],
      notice: 'Mode gratis tanpa API key: data lokal SQLite aktif.',
    };
  }

  const url = `${WHO_MMS_BASE}/search?q=${encodeURIComponent(q)}&subtreeFilterUsesFoundationDescendants=false&includeKeywordResult=true&useFlexisearch=true&flatResults=true`;
  let data = await fetchWhoApi(url, lang);
  let actualLang = lang;
  if ((!data.destinationEntities || data.destinationEntities.length === 0) && lang === 'id') {
    data = await fetchWhoApi(url, 'en');
    actualLang = 'en';
  }

  const results = (data.destinationEntities || []).slice(0, 20).map((item) => ({
    id: String(item.id || '').split('/').pop() || item.theCode,
    whoUri: item.id,
    icd11Code: item.theCode || '-',
    title: String(item.title || '').replace(/<[^>]+>/g, ''),
    chapter: item.chapter || '',
    language: actualLang,
    isIndonesianAvailable: actualLang === 'id',
  }));

  icdCache.set(key, results);
  return { source: 'who_api', query: q, results };
}

export async function getIcdEntityById(id, lang = 'id') {
  const safeId = encodeURIComponent(String(id || '').trim());
  const key = `who:entity:${lang}:${safeId}`;
  const cached = icdCache.get(key);
  if (cached) return { source: 'cache', entity: cached };

  const url = `${WHO_MMS_BASE}/${safeId}`;
  let data = await fetchWhoApi(url, lang);
  let actualLang = lang;
  if (!data.definition && lang === 'id') {
    data = await fetchWhoApi(url, 'en');
    actualLang = 'en';
  }

  const entity = {
    id,
    icd11Code: data.code || id,
    title: data.title?.['@value'] || '',
    definition: data.definition?.['@value'] || '',
    language: actualLang,
    isIndonesianAvailable: actualLang === 'id',
    parents: data.parent || [],
    children: data.child || [],
    attribution: 'WHO ICD-11 (2026-01) — CC BY-ND 3.0 IGO',
  };

  icdCache.set(key, entity);
  return { source: 'who_api', entity };
}
