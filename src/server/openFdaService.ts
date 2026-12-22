import { STARTER_DRUGS, STARTER_INTERACTIONS } from '../data/starterDataset';
import type { InteractionMatchResult, InteractionSeverity } from '../types/medical';
import { TtlMapCache } from './cache';

const drugCache = new TtlMapCache<unknown>(1000 * 60 * 60 * 6, 400);
const OPENFDA_BASE = 'https://api.fda.gov/drug/label.json';

interface OpenFdaLabel {
  openfda?: {
    generic_name?: string[];
    brand_name?: string[];
    substance_name?: string[];
    route?: string[];
  };
  indications_and_usage?: string[];
  warnings?: string[];
  warnings_and_cautions?: string[];
  contraindications?: string[];
  boxed_warning?: string[];
  drug_interactions?: string[];
  adverse_reactions?: string[];
  pregnancy?: string[];
  pediatric_use?: string[];
  geriatric_use?: string[];
}

function buildOpenFdaUrl(searchExpr: string, limit = 5): string {
  const params = new URLSearchParams({
    search: searchExpr,
    limit: String(limit),
  });
  const apiKey = process.env.OPENFDA_API_KEY?.trim();
  if (apiKey) {
    params.set('api_key', apiKey);
  }
  return `${OPENFDA_BASE}?${params.toString()}`;
}

function firstSnippet(arr: string[] | undefined, maxLen = 700): string | null {
  if (!arr || arr.length === 0) return null;
  const cleaned = arr[0].replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen).trim()}...`;
}

export async function searchOpenFdaDrugs(query: string) {
  const q = query.trim();
  if (!q) {
    return { source: 'starter_lokal', results: [] };
  }

  const cacheKey = `fda:search:${q.toLowerCase()}`;
  const cached = drugCache.get(cacheKey);
  if (cached) {
    return { source: 'cache_offline', results: cached };
  }

  const sanitized = q.replace(/["\\]/g, '');
  const expr = `(openfda.generic_name:"${sanitized}" OR openfda.brand_name:"${sanitized}" OR openfda.substance_name:"${sanitized}")`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(buildOpenFdaUrl(expr, 6), { signal: controller.signal });
    clearTimeout(timeout);

    if (res.ok) {
      const payload = (await res.json()) as { results?: OpenFdaLabel[] };
      const mapped = (payload.results || []).map((item, index) => ({
        id: `fda-${sanitized.toLowerCase().replace(/\s+/g, '-')}-${index}`,
        genericName: item.openfda?.generic_name?.[0] || q,
        brandNames: item.openfda?.brand_name?.slice(0, 5) || [],
        activeIngredients: item.openfda?.substance_name || [item.openfda?.generic_name?.[0] || q],
        indications: firstSnippet(item.indications_and_usage, 600),
        warnings: firstSnippet(item.warnings || item.warnings_and_cautions, 600),
        contraindications: firstSnippet(item.contraindications, 500),
        boxedWarning: firstSnippet(item.boxed_warning, 500),
        drugInteractions: firstSnippet(item.drug_interactions, 800),
        adverseReactions: firstSnippet(item.adverse_reactions, 500),
        sumber_referensi: 'openFDA Drug Label API (api.fda.gov)',
      }));

      if (mapped.length > 0) {
        drugCache.set(cacheKey, mapped);
        return { source: 'online_api', results: mapped };
      }
    }
  } catch {
    // Graceful fallback to local starter data when offline or rate-limited
  }

  const lower = q.toLowerCase();
  const local = STARTER_DRUGS.filter(
    (d) =>
      d.genericName.toLowerCase().includes(lower) ||
      d.activeIngredient.toLowerCase().includes(lower) ||
      d.indonesianBrands.some((b) => b.toLowerCase().includes(lower)),
  );
  return { source: 'starter_lokal', results: local };
}

function classifySeverityFromText(text: string): InteractionSeverity {
  const lower = text.toLowerCase();
  if (
    lower.includes('contraindicated') ||
    lower.includes('fatal') ||
    lower.includes('life-threatening') ||
    lower.includes('avoid concomitant') ||
    lower.includes('major bleeding') ||
    lower.includes('do not co-administer')
  ) {
    return 'Berat';
  }
  if (
    lower.includes('monitor') ||
    lower.includes('caution') ||
    lower.includes('adjust dose') ||
    lower.includes('increase') ||
    lower.includes('decrease') ||
    lower.includes('may enhance')
  ) {
    return 'Sedang';
  }
  if (lower.includes('minor') || lower.includes('minimal')) {
    return 'Ringan';
  }
  return 'Tidak Diketahui';
}

async function fetchIngredientInteractionText(ingredient: string): Promise<string | null> {
  const key = `fda:int-text:${ingredient.toLowerCase()}`;
  const cached = drugCache.get(key) as string | null;
  if (cached !== null) {
    return cached;
  }

  const sanitized = ingredient.replace(/["\\]/g, '');
  const expr = `openfda.generic_name:"${sanitized}"`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(buildOpenFdaUrl(expr, 2), { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) return null;
    const data = (await res.json()) as { results?: OpenFdaLabel[] };
    const text = data.results?.[0]?.drug_interactions?.[0] || null;
    if (text) {
      drugCache.set(key, text);
    }
    return text;
  } catch {
    return null;
  }
}

function extractContextSentence(fullText: string, target: string): string {
  const normalized = fullText.replace(/\s+/g, ' ');
  const idx = normalized.toLowerCase().indexOf(target.toLowerCase());
  if (idx === -1) return '';
  const start = Math.max(0, idx - 140);
  const end = Math.min(normalized.length, idx + 280);
  return `${start > 0 ? '...' : ''}${normalized.slice(start, end).trim()}${end < normalized.length ? '...' : ''}`;
}

export async function checkDrugInteractions(ingredients: string[]) {
  const cleanList = Array.from(
    new Set(ingredients.map((i) => i.trim()).filter((i) => i.length > 0)),
  );

  if (cleanList.length < 2) {
    return {
      source: 'starter_lokal',
      checkedCount: cleanList.length,
      interactions: [] as InteractionMatchResult[],
    };
  }

  const cacheKey = `fda:interactions:${cleanList.map((i) => i.toLowerCase()).sort().join('|')}`;
  const cached = drugCache.get(cacheKey);
  if (cached) {
    return {
      source: 'cache_offline',
      checkedCount: cleanList.length,
      interactions: cached as InteractionMatchResult[],
    };
  }

  const matches: InteractionMatchResult[] = [];
  let usedOnlineApi = false;

  // Fetch openFDA drug_interactions texts in parallel (bounded by list size <= 8)
  const fdaTexts = new Map<string, string | null>();
  await Promise.all(
    cleanList.slice(0, 8).map(async (ing) => {
      const txt = await fetchIngredientInteractionText(ing);
      if (txt) {
        usedOnlineApi = true;
      }
      fdaTexts.set(ing.toLowerCase(), txt);
    }),
  );

  for (let i = 0; i < cleanList.length; i += 1) {
    for (let j = i + 1; j < cleanList.length; j += 1) {
      const a = cleanList[i];
      const b = cleanList[j];
      const aLow = a.toLowerCase();
      const bLow = b.toLowerCase();

      // 1. Check curated Indonesian local interaction table first
      const localRule = STARTER_INTERACTIONS.find(
        (r) =>
          (r.ingredientA.toLowerCase() === aLow && r.ingredientB.toLowerCase() === bLow) ||
          (r.ingredientA.toLowerCase() === bLow && r.ingredientB.toLowerCase() === aLow),
      );

      if (localRule) {
        matches.push({
          pairLabel: `${a} + ${b}`,
          drugAName: a,
          drugBName: b,
          severity: localRule.severity,
          summaryId: localRule.summaryId,
          mechanismId: localRule.mechanismId,
          recommendationId: localRule.recommendationId,
          source: 'tabel_interaksi_lokal',
        });
        continue;
      }

      // 2. Match against openFDA drug_interactions label text (NO RxNav!)
      const textA = fdaTexts.get(aLow);
      const textB = fdaTexts.get(bLow);
      let snippet = '';
      if (textA && textA.toLowerCase().includes(bLow)) {
        snippet = extractContextSentence(textA, b);
      } else if (textB && textB.toLowerCase().includes(aLow)) {
        snippet = extractContextSentence(textB, a);
      }

      if (snippet) {
        const severity = classifySeverityFromText(snippet);
        matches.push({
          pairLabel: `${a} + ${b}`,
          drugAName: a,
          drugBName: b,
          severity,
          summaryId: `Tercatat penyebutan interaksi antara ${a} dan ${b} pada dokumen label resmi openFDA.`,
          mechanismId: 'Merujuk bagian Drug Interactions label obat openFDA.',
          recommendationId: 'Konsultasikan kombinasi obat ini dengan dokter atau apoteker sebelum digunakan bersamaan.',
          source: 'openfda_api',
          rawSnippet: snippet,
        });
      }
    }
  }

  drugCache.set(cacheKey, matches);
  return {
    source: usedOnlineApi ? 'online_api' : 'starter_lokal',
    checkedCount: cleanList.length,
    interactions: matches,
  };
}

export function clearDrugCache() {
  drugCache.clear();
}
