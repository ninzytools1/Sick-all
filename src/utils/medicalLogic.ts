import type {
  DiseaseEntry,
  DrugClass,
  DrugEntry,
  DrugInteractionRule,
  InteractionMatchResult,
  InteractionSeverity,
  LocalDrugMapping,
} from '../types/medical';

export interface DrugClassMeta {
  label: string;
  shortBadge: string;
  description: string;
  badgeClasses: string;
  circleMarker: string;
}

export function getDrugClassMeta(drugClass: DrugClass): DrugClassMeta {
  switch (drugClass) {
    case 'obat_bebas':
      return {
        label: 'Obat Bebas',
        shortBadge: 'OB',
        description: 'Dapat dibeli tanpa resep dokter (lingkaran hijau).',
        badgeClasses:
          'bg-emerald-100 text-emerald-900 border border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-700',
        circleMarker: 'bg-emerald-600 text-white',
      };
    case 'obat_bebas_terbatas':
      return {
        label: 'Obat Bebas Terbatas',
        shortBadge: 'OBT',
        description: 'Tanpa resep dengan tanda peringatan khusus pada kemasan (lingkaran biru).',
        badgeClasses:
          'bg-sky-100 text-sky-900 border border-sky-300 dark:bg-sky-950/70 dark:text-sky-200 dark:border-sky-700',
        circleMarker: 'bg-sky-600 text-white',
      };
    case 'obat_keras':
      return {
        label: 'Obat Keras',
        shortBadge: 'K',
        description: 'Wajib resep dokter dan konsultasi apoteker (lingkaran merah huruf K).',
        badgeClasses:
          'bg-rose-100 text-rose-900 border border-rose-300 dark:bg-rose-950/70 dark:text-rose-200 dark:border-rose-700',
        circleMarker: 'bg-rose-600 text-white',
      };
    case 'herbal_suplemen':
      return {
        label: 'Herbal / Suplemen',
        shortBadge: 'H',
        description: 'Jamu, Obat Herbal Terstandar (OHT), Fitofarmaka, atau Suplemen BPOM.',
        badgeClasses:
          'bg-lime-100 text-lime-900 border border-lime-400 dark:bg-lime-950/70 dark:text-lime-200 dark:border-lime-700',
        circleMarker: 'bg-green-800 text-white',
      };
  }
}

export function searchDiseases(
  diseases: DiseaseEntry[],
  query: string,
  chapterFilter = 'ALL',
): DiseaseEntry[] {
  const q = query.trim().toLowerCase();
  return diseases.filter((d) => {
    if (chapterFilter !== 'ALL' && d.chapterCode !== chapterFilter) {
      return false;
    }
    if (!q) return true;
    return (
      d.commonNameId.toLowerCase().includes(q) ||
      d.medicalName.toLowerCase().includes(q) ||
      d.icd11Code.toLowerCase().includes(q) ||
      d.subcategory.toLowerCase().includes(q) ||
      d.summaryId.toLowerCase().includes(q) ||
      d.symptoms.some((s) => s.toLowerCase().includes(q))
    );
  });
}

export function searchDrugs(
  drugs: DrugEntry[],
  query: string,
  classFilter: DrugClass | 'ALL' = 'ALL',
): DrugEntry[] {
  const q = query.trim().toLowerCase();
  return drugs.filter((d) => {
    if (classFilter !== 'ALL' && d.drugClass !== classFilter) {
      return false;
    }
    if (!q) return true;
    return (
      d.genericName.toLowerCase().includes(q) ||
      d.activeIngredient.toLowerCase().includes(q) ||
      d.kfaCode.toLowerCase().includes(q) ||
      d.bpomRegNo.toLowerCase().includes(q) ||
      d.indicationsId.toLowerCase().includes(q) ||
      d.indonesianBrands.some((b) => b.toLowerCase().includes(q))
    );
  });
}

export interface SymptomMatchItem {
  disease: DiseaseEntry;
  matchedSymptoms: string[];
  matchCount: number;
  matchPercentage: number;
}

export function matchDiseasesBySymptoms(
  diseases: DiseaseEntry[],
  selectedSymptoms: string[],
): SymptomMatchItem[] {
  if (selectedSymptoms.length === 0) return [];
  const selectedLower = new Set(selectedSymptoms.map((s) => s.toLowerCase()));

  const results: SymptomMatchItem[] = [];
  for (const disease of diseases) {
    const matched = disease.symptoms.filter((sym) =>
      selectedLower.has(sym.toLowerCase()),
    );
    if (matched.length > 0) {
      results.push({
        disease,
        matchedSymptoms: matched,
        matchCount: matched.length,
        matchPercentage: Math.round((matched.length / selectedSymptoms.length) * 100),
      });
    }
  }

  return results.sort((a, b) => {
    if (b.matchCount !== a.matchCount) return b.matchCount - a.matchCount;
    return a.disease.commonNameId.localeCompare(b.disease.commonNameId, 'id');
  });
}

const SEVERITY_RANK: Record<InteractionSeverity, number> = {
  Berat: 4,
  Sedang: 3,
  Ringan: 2,
  'Tidak Diketahui': 1,
};

export function evaluateLocalInteractions(
  selectedDrugs: DrugEntry[],
  rules: DrugInteractionRule[],
): InteractionMatchResult[] {
  if (selectedDrugs.length < 2) return [];
  const matches: InteractionMatchResult[] = [];

  for (let i = 0; i < selectedDrugs.length; i += 1) {
    for (let j = i + 1; j < selectedDrugs.length; j += 1) {
      const dA = selectedDrugs[i];
      const dB = selectedDrugs[j];
      const aIng = dA.activeIngredient.toLowerCase();
      const bIng = dB.activeIngredient.toLowerCase();

      const found = rules.find(
        (r) =>
          (r.ingredientA.toLowerCase() === aIng && r.ingredientB.toLowerCase() === bIng) ||
          (r.ingredientA.toLowerCase() === bIng && r.ingredientB.toLowerCase() === aIng),
      );

      if (found) {
        matches.push({
          pairLabel: `${dA.genericName} + ${dB.genericName}`,
          drugAName: dA.genericName,
          drugBName: dB.genericName,
          severity: found.severity,
          summaryId: found.summaryId,
          mechanismId: found.mechanismId,
          recommendationId: found.recommendationId,
          source: 'tabel_interaksi_lokal',
        });
      }
    }
  }

  return matches.sort((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity]);
}

export interface JsonImportValidationResult {
  valid: boolean;
  errors: string[];
  diseases: DiseaseEntry[];
  drugs: DrugEntry[];
  localMappings: LocalDrugMapping[];
}

export function validateAndParseImportJson(rawJson: string): JsonImportValidationResult {
  const errors: string[] = [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      valid: false,
      errors: ['Format JSON tidak valid. Pastikan tanda kutip dan koma sesuai standar JSON.'],
      diseases: [],
      drugs: [],
      localMappings: [],
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      valid: false,
      errors: ['Akar JSON harus berupa objek dengan kunci opsional: diseases, drugs, atau localMappings.'],
      diseases: [],
      drugs: [],
      localMappings: [],
    };
  }

  const obj = parsed as Record<string, unknown>;
  const diseases: DiseaseEntry[] = [];
  const drugs: DrugEntry[] = [];
  const localMappings: LocalDrugMapping[] = [];

  if (obj.diseases !== undefined) {
    if (!Array.isArray(obj.diseases)) {
      errors.push('Field "diseases" harus berupa array.');
    } else {
      obj.diseases.forEach((item, idx) => {
        if (!item || typeof item !== 'object') {
          errors.push(`diseases[${idx}] bukan objek yang valid.`);
          return;
        }
        const d = item as Record<string, unknown>;
        if (!d.id || !d.icd11Code || !d.commonNameId || !d.chapterCode) {
          errors.push(`diseases[${idx}] wajib memiliki id, icd11Code, chapterCode, dan commonNameId.`);
          return;
        }
        diseases.push({
          id: String(d.id),
          icd11Code: String(d.icd11Code),
          chapterCode: String(d.chapterCode),
          subcategory: String(d.subcategory || 'Umum'),
          commonNameId: String(d.commonNameId),
          medicalName: String(d.medicalName || d.commonNameId),
          summaryId: String(d.summaryId || ''),
          summaryEn: String(d.summaryEn || ''),
          symptoms: Array.isArray(d.symptoms) ? d.symptoms.map(String) : [],
          redFlags: Array.isArray(d.redFlags) ? d.redFlags.map(String) : [],
          causesRiskFactors: Array.isArray(d.causesRiskFactors) ? d.causesRiskFactors.map(String) : [],
          homeCarePrevention: Array.isArray(d.homeCarePrevention) ? d.homeCarePrevention.map(String) : [],
          relatedDrugIds: Array.isArray(d.relatedDrugIds) ? d.relatedDrugIds.map(String) : [],
          sumber_referensi: String(d.sumber_referensi || 'Impor JSON Lokal'),
          tanggal_pembaruan: String(d.tanggal_pembaruan || new Date().toISOString().slice(0, 10)),
          status_verifikasi:
            d.status_verifikasi === 'terverifikasi_klinis'
              ? 'terverifikasi_klinis'
              : 'perlu_tinjauan_medis',
        });
      });
    }
  }

  if (obj.drugs !== undefined) {
    if (!Array.isArray(obj.drugs)) {
      errors.push('Field "drugs" harus berupa array.');
    } else {
      const allowedClasses: DrugClass[] = [
        'obat_bebas',
        'obat_bebas_terbatas',
        'obat_keras',
        'herbal_suplemen',
      ];
      obj.drugs.forEach((item, idx) => {
        if (!item || typeof item !== 'object') {
          errors.push(`drugs[${idx}] bukan objek yang valid.`);
          return;
        }
        const dr = item as Record<string, unknown>;
        if (!dr.id || !dr.genericName || !dr.activeIngredient) {
          errors.push(`drugs[${idx}] wajib memiliki id, genericName, dan activeIngredient.`);
          return;
        }
        const dc = allowedClasses.includes(dr.drugClass as DrugClass)
          ? (dr.drugClass as DrugClass)
          : 'obat_keras';
        drugs.push({
          id: String(dr.id),
          genericName: String(dr.genericName),
          activeIngredient: String(dr.activeIngredient),
          indonesianBrands: Array.isArray(dr.indonesianBrands) ? dr.indonesianBrands.map(String) : [],
          drugClass: dc,
          kfaCode: String(dr.kfaCode || 'KFA-CUSTOM'),
          bpomRegNo: String(dr.bpomRegNo || 'BPOM-CUSTOM'),
          indicationsId: String(dr.indicationsId || ''),
          mechanismId: String(dr.mechanismId || ''),
          dosageForms: Array.isArray(dr.dosageForms) ? dr.dosageForms.map(String) : ['Tablet'],
          usageReference: String(
            dr.usageReference || 'Sesuai resep dokter / aturan pakai pada kemasan resmi',
          ),
          commonSideEffects: Array.isArray(dr.commonSideEffects) ? dr.commonSideEffects.map(String) : [],
          seriousSideEffects: Array.isArray(dr.seriousSideEffects) ? dr.seriousSideEffects.map(String) : [],
          boxedWarning: dr.boxedWarning ? String(dr.boxedWarning) : null,
          contraindications: Array.isArray(dr.contraindications) ? dr.contraindications.map(String) : [],
          specialPopulations: {
            ibuHamil: 'Konsultasikan dokter sebelum pemakaian.',
            ibuMenyusui: 'Konsultasikan dokter sebelum pemakaian.',
            anakAnak: 'Sesuai anjuran dokter.',
            lansia: 'Sesuai anjuran dokter.',
            ginjalHati: 'Sesuai anjuran dokter.',
            ...(typeof dr.specialPopulations === 'object' && dr.specialPopulations !== null
              ? (dr.specialPopulations as Record<string, string>)
              : {}),
          },
          sumber_referensi: String(dr.sumber_referensi || 'Impor JSON Lokal'),
          tanggal_pembaruan: String(dr.tanggal_pembaruan || new Date().toISOString().slice(0, 10)),
          status_verifikasi:
            dr.status_verifikasi === 'terverifikasi_klinis'
              ? 'terverifikasi_klinis'
              : 'perlu_tinjauan_medis',
        });
      });
    }
  }

  if (obj.localMappings !== undefined) {
    if (!Array.isArray(obj.localMappings)) {
      errors.push('Field "localMappings" harus berupa array.');
    } else {
      obj.localMappings.forEach((item, idx) => {
        if (!item || typeof item !== 'object') {
          errors.push(`localMappings[${idx}] bukan objek yang valid.`);
          return;
        }
        const m = item as Record<string, unknown>;
        if (!m.brandName || !m.activeIngredient || !m.kfaCode) {
          errors.push(`localMappings[${idx}] wajib memiliki brandName, activeIngredient, dan kfaCode.`);
          return;
        }
        localMappings.push({
          id: String(m.id || `map-import-${idx}-${Date.now()}`),
          brandName: String(m.brandName),
          genericName: String(m.genericName || m.activeIngredient),
          activeIngredient: String(m.activeIngredient),
          drugClass: (m.drugClass as DrugClass) || 'obat_keras',
          kfaCode: String(m.kfaCode),
          bpomRegNo: String(m.bpomRegNo || '-'),
          sumber_referensi: String(m.sumber_referensi || 'Impor BPOM/KFA Lokal'),
          tanggal_pembaruan: String(m.tanggal_pembaruan || new Date().toISOString().slice(0, 10)),
          status_verifikasi: 'perlu_tinjauan_medis',
        });
      });
    }
  }

  if (
    errors.length === 0 &&
    diseases.length === 0 &&
    drugs.length === 0 &&
    localMappings.length === 0
  ) {
    errors.push('JSON tidak berisi data diseases, drugs, ataupun localMappings yang dapat diimpor.');
  }

  return {
    valid: errors.length === 0,
    errors,
    diseases,
    drugs,
    localMappings,
  };
}
