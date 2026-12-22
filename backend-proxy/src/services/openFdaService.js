import { env } from '../config/env.js';
import { TtlMapCache } from '../utils/cache.js';

const OPENFDA_URL = 'https://api.fda.gov/drug/label.json';
const fdaCache = new TtlMapCache(1000 * 60 * 60 * 6, 400);

function buildFdaUrl(searchExpr, limit = 5) {
  const params = new URLSearchParams({
    search: searchExpr,
    limit: String(limit),
  });
  if (env.openFdaApiKey) {
    params.set('api_key', env.openFdaApiKey);
  }
  return `${OPENFDA_URL}?${params.toString()}`;
}

function cleanSnippet(arr, maxLen = 750) {
  if (!Array.isArray(arr) || arr.length === 0) return null;
  const text = String(arr[0]).replace(/\s+/g, ' ').trim();
  return text.length > maxLen ? `${text.slice(0, maxLen).trim()}...` : text;
}

export async function searchDrugLabels(query) {
  const q = (query || '').trim();
  if (!q) return { source: 'empty', results: [] };

  const cacheKey = `fda:search:${q.toLowerCase()}`;
  const cached = fdaCache.get(cacheKey);
  if (cached) return { source: 'cache', results: cached };

  const safeQ = q.replace(/["\\]/g, '');
  const expr = `(openfda.generic_name:"${safeQ}" OR openfda.brand_name:"${safeQ}" OR openfda.substance_name:"${safeQ}")`;

  const response = await fetch(buildFdaUrl(expr, 6));
  if (response.status === 404) {
    return { source: 'openfda', results: [] };
  }
  if (!response.ok) {
    throw new Error(`openFDA API error (${response.status})`);
  }

  const data = await response.json();
  const results = (data.results || []).map((item, idx) => ({
    id: `openfda-${safeQ.toLowerCase().replace(/\s+/g, '-')}-${idx}`,
    genericName: item.openfda?.generic_name?.[0] || q,
    brandNames: item.openfda?.brand_name || [],
    activeIngredients: item.openfda?.substance_name || [],
    indications: cleanSnippet(item.indications_and_usage, 600),
    warnings: cleanSnippet(item.warnings || item.warnings_and_cautions, 600),
    contraindications: cleanSnippet(item.contraindications, 500),
    boxedWarning: cleanSnippet(item.boxed_warning, 500),
    drugInteractions: cleanSnippet(item.drug_interactions, 900),
    sumber_referensi: 'openFDA Drug Label API',
  }));

  fdaCache.set(cacheKey, results);
  return { source: 'openfda', results };
}

function classifySeverity(snippet) {
  const lower = snippet.toLowerCase();
  if (
    lower.includes('contraindicated') ||
    lower.includes('fatal') ||
    lower.includes('life-threatening') ||
    lower.includes('avoid concomitant') ||
    lower.includes('major bleeding')
  ) {
    return 'Berat';
  }
  if (
    lower.includes('monitor') ||
    lower.includes('caution') ||
    lower.includes('adjust dose') ||
    lower.includes('increase') ||
    lower.includes('decrease')
  ) {
    return 'Sedang';
  }
  if (lower.includes('minor') || lower.includes('minimal')) {
    return 'Ringan';
  }
  return 'Tidak Diketahui';
}

async function fetchInteractionSection(ingredient) {
  const key = `fda:int:${ingredient.toLowerCase()}`;
  const cached = fdaCache.get(key);
  if (cached !== null) return cached;

  const safe = ingredient.replace(/["\\]/g, '');
  const response = await fetch(buildFdaUrl(`openfda.generic_name:"${safe}"`, 1));
  if (!response.ok) return null;
  const data = await response.json();
  const text = data.results?.[0]?.drug_interactions?.[0] || '';
  fdaCache.set(key, text);
  return text;
}

export async function matchDrugInteractions(ingredients = []) {
  const unique = Array.from(
    new Set(ingredients.map((i) => String(i || '').trim()).filter(Boolean)),
  ).slice(0, 8);

  if (unique.length < 2) {
    return { source: 'openfda', interactions: [] };
  }

  const key = `fda:pair:${unique.map((i) => i.toLowerCase()).sort().join('|')}`;
  const cached = fdaCache.get(key);
  if (cached) return { source: 'cache', interactions: cached };

  const texts = new Map();
  await Promise.all(
    unique.map(async (ing) => {
      try {
        const text = await fetchInteractionSection(ing);
        texts.set(ing.toLowerCase(), text || '');
      } catch {
        texts.set(ing.toLowerCase(), '');
      }
    }),
  );

  const interactions = [];
  for (let i = 0; i < unique.length; i += 1) {
    for (let j = i + 1; j < unique.length; j += 1) {
      const a = unique[i];
      const b = unique[j];
      const textA = texts.get(a.toLowerCase()) || '';
      const textB = texts.get(b.toLowerCase()) || '';

      let matchedSnippet = '';
      if (textA.toLowerCase().includes(b.toLowerCase())) {
        const idx = textA.toLowerCase().indexOf(b.toLowerCase());
        matchedSnippet = textA.slice(Math.max(0, idx - 120), idx + 280).replace(/\s+/g, ' ').trim();
      } else if (textB.toLowerCase().includes(a.toLowerCase())) {
        const idx = textB.toLowerCase().indexOf(a.toLowerCase());
        matchedSnippet = textB.slice(Math.max(0, idx - 120), idx + 280).replace(/\s+/g, ' ').trim();
      }

      if (matchedSnippet) {
        interactions.push({
          drugA: a,
          drugB: b,
          severity: classifySeverity(matchedSnippet),
          explanation: `Ditemukan potensi interaksi pada label resmi openFDA antara ${a} dan ${b}.`,
          rawSnippet: matchedSnippet,
          source: 'openFDA Drug Label API',
        });
      }
    }
  }

  fdaCache.set(key, interactions);
  return { source: 'openfda', interactions };
}
