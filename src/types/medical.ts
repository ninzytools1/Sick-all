export type VerificationStatus = 'perlu_tinjauan_medis' | 'terverifikasi_klinis';

export type DrugClass =
  | 'obat_bebas'
  | 'obat_bebas_terbatas'
  | 'obat_keras'
  | 'herbal_suplemen';

export type InteractionSeverity =
  | 'Berat'
  | 'Sedang'
  | 'Ringan'
  | 'Tidak Diketahui';

export type ConnectionSource = 'online_api' | 'cache_offline' | 'starter_lokal';

export interface IcdChapter {
  code: string;
  titleId: string;
  titleEn: string;
  descriptionId: string;
  subcategories: string[];
  whoUri: string;
}

export interface DiseaseEntry {
  id: string;
  icd11Code: string;
  chapterCode: string;
  subcategory: string;
  commonNameId: string;
  medicalName: string;
  summaryId: string;
  summaryEn: string;
  symptoms: string[];
  redFlags: string[];
  causesRiskFactors: string[];
  homeCarePrevention: string[];
  relatedDrugIds: string[];
  sumber_referensi: string;
  tanggal_pembaruan: string;
  status_verifikasi: VerificationStatus;
}

export interface SpecialPopulationsWarning {
  ibuHamil: string;
  ibuMenyusui: string;
  anakAnak: string;
  lansia: string;
  ginjalHati: string;
}

export interface DrugEntry {
  id: string;
  genericName: string;
  activeIngredient: string;
  indonesianBrands: string[];
  drugClass: DrugClass;
  kfaCode: string;
  bpomRegNo: string;
  indicationsId: string;
  mechanismId: string;
  dosageForms: string[];
  usageReference: string;
  commonSideEffects: string[];
  seriousSideEffects: string[];
  boxedWarning: string | null;
  contraindications: string[];
  specialPopulations: SpecialPopulationsWarning;
  openFdaDrugInteractionsText?: string;
  sumber_referensi: string;
  tanggal_pembaruan: string;
  status_verifikasi: VerificationStatus;
}

export interface DrugInteractionRule {
  id: string;
  ingredientA: string;
  ingredientB: string;
  severity: InteractionSeverity;
  summaryId: string;
  mechanismId: string;
  recommendationId: string;
  sumber_referensi: string;
  tanggal_pembaruan: string;
  status_verifikasi: VerificationStatus;
}

export interface LocalDrugMapping {
  id: string;
  brandName: string;
  genericName: string;
  activeIngredient: string;
  drugClass: DrugClass;
  kfaCode: string;
  bpomRegNo: string;
  manufacturer?: string;
  sumber_referensi: string;
  tanggal_pembaruan: string;
  status_verifikasi: VerificationStatus;
}

export interface InteractionMatchResult {
  pairLabel: string;
  drugAName: string;
  drugBName: string;
  severity: InteractionSeverity;
  summaryId: string;
  mechanismId: string;
  recommendationId: string;
  source: 'openfda_api' | 'tabel_interaksi_lokal';
  rawSnippet?: string;
}

export interface BookmarkItem {
  id: string;
  type: 'disease' | 'drug';
  title: string;
  subtitle: string;
  savedAt: string;
}

export interface SearchHistoryItem {
  id: string;
  query: string;
  scope: 'global' | 'disease' | 'drug';
  timestamp: string;
}

export interface StarterDatasetPayload {
  meta: {
    version: string;
    icd11Release: string;
    updatedAt: string;
  };
  chapters: IcdChapter[];
  diseases: DiseaseEntry[];
  drugs: DrugEntry[];
  interactions: DrugInteractionRule[];
  localMappings: LocalDrugMapping[];
}
