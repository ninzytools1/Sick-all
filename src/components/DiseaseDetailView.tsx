import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Languages,
  Pill,
  Stethoscope,
} from 'lucide-react';
import type { DiseaseEntry, DrugEntry } from '../types/medical';
import { DrugClassBadge } from './DrugClassBadge';
import { MedicalFooter } from './MedicalFooter';

interface DiseaseDetailViewProps {
  disease: DiseaseEntry;
  allDrugs: DrugEntry[];
  isBookmarked: boolean;
  onToggleBookmark: () => void;
  onSelectDrug: (drug: DrugEntry) => void;
  onBack: () => void;
}

export function DiseaseDetailView({
  disease,
  allDrugs,
  isBookmarked,
  onToggleBookmark,
  onSelectDrug,
  onBack,
}: DiseaseDetailViewProps) {
  const [translatedText, setTranslatedText] = useState<string | null>(null);
  const [translating, setTranslating] = useState(false);
  const [translateError, setTranslateError] = useState<string | null>(null);
  const [showEnglishSource, setShowEnglishSource] = useState(false);

  const relatedDrugs = allDrugs.filter((dr) => disease.relatedDrugIds.includes(dr.id));

  async function handleTranslateSummary() {
    setTranslating(true);
    setTranslateError(null);
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: disease.summaryEn || disease.summaryId }),
      });
      const data = (await res.json()) as { translatedText?: string; error?: string };
      if (!res.ok) {
        setTranslateError(data.error || 'Terjemahan otomatis belum tersedia.');
      } else {
        setTranslatedText(data.translatedText || null);
      }
    } catch {
      setTranslateError('Tidak dapat terhubung ke server terjemahan saat offline.');
    } finally {
      setTranslating(false);
    }
  }

  return (
    <article className="mx-auto max-w-4xl">
      <div className="mb-5 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali</span>
        </button>

        <button
          type="button"
          onClick={onToggleBookmark}
          className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
            isBookmarked
              ? 'bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-600'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
          }`}
        >
          {isBookmarked ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
          <span>{isBookmarked ? 'Tersimpan' : 'Simpan'}</span>
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          <span className="font-mono font-semibold text-teal-700 dark:text-teal-400">
            ICD-11 {disease.icd11Code}
          </span>
          <span aria-hidden="true">·</span>
          <span>Bab {disease.chapterCode}</span>
          <span aria-hidden="true">·</span>
          <span>{disease.subcategory}</span>
        </div>

        <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          {disease.commonNameId}
        </h2>
        <p className="mt-1 text-sm italic text-slate-600 dark:text-slate-400">
          {disease.medicalName}
        </p>

        <div className="mt-5 space-y-3">
          <p className="leading-relaxed text-slate-700 dark:text-slate-300">
            {showEnglishSource && disease.summaryEn ? disease.summaryEn : disease.summaryId}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            {disease.summaryEn && (
              <button
                type="button"
                onClick={() => setShowEnglishSource((prev) => !prev)}
                className="min-h-[40px] rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {showEnglishSource ? 'Tampilkan Ringkasan Indonesia' : 'Lihat Teks Asli WHO (Inggris)'}
              </button>
            )}
            <button
              type="button"
              onClick={handleTranslateSummary}
              disabled={translating}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100 disabled:opacity-60 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300"
            >
              <Languages className="h-3.5 w-3.5" />
              <span>{translating ? 'Menerjemahkan...' : 'Terjemahkan Ringkasan'}</span>
            </button>
          </div>

          {translatedText && (
            <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3.5 text-sm text-teal-950 dark:border-teal-900 dark:bg-teal-950/40 dark:text-teal-100">
              <p className="text-xs font-semibold text-teal-700 dark:text-teal-300">
                Hasil Terjemahan Ringkasan:
              </p>
              <p className="mt-1">{translatedText}</p>
            </div>
          )}

          {translateError && (
            <p className="text-xs text-amber-700 dark:text-amber-400">{translateError}</p>
          )}
        </div>

        {/* Kotak Tanda Bahaya */}
        <section
          aria-label="Tanda Bahaya Medis"
          className="mt-6 rounded-xl border border-rose-300 bg-rose-50 p-4 dark:border-rose-800 dark:bg-rose-950/40"
        >
          <div className="flex items-center gap-2 text-rose-800 dark:text-rose-200">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <h3 className="text-sm font-bold">
              Tanda Bahaya — Kapan Harus Segera ke Dokter / IGD
            </h3>
          </div>
          <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-rose-900 dark:text-rose-100">
            {disease.redFlags.map((flag) => (
              <li key={flag}>{flag}</li>
            ))}
          </ul>
        </section>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
              <Stethoscope className="h-4 w-4 text-teal-700 dark:text-teal-400" />
              <span>Gejala Umum</span>
            </h3>
            <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-slate-700 dark:text-slate-300">
              {disease.symptoms.map((sym) => (
                <li key={sym}>{sym}</li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Penyebab &amp; Faktor Risiko
            </h3>
            <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-slate-700 dark:text-slate-300">
              {disease.causesRiskFactors.map((cause) => (
                <li key={cause}>{cause}</li>
              ))}
            </ul>
          </section>
        </div>

        <section className="mt-6 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Penanganan Awal di Rumah &amp; Pencegahan
          </h3>
          <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-slate-700 dark:text-slate-300">
            {disease.homeCarePrevention.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ul>
        </section>

        <section className="mt-6">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
            <Pill className="h-4 w-4 text-teal-700 dark:text-teal-400" />
            <span>Obat &amp; Terapi Terkait</span>
          </h3>
          {relatedDrugs.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Belum ada obat tertaut langsung di dataset lokal. Konsultasikan terapi dengan dokter.
            </p>
          ) : (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {relatedDrugs.map((dr) => (
                <button
                  key={dr.id}
                  type="button"
                  onClick={() => onSelectDrug(dr)}
                  className="flex flex-col items-start gap-2 rounded-xl border border-slate-200 p-4 text-left transition-colors hover:border-teal-400 hover:bg-slate-50 dark:border-slate-800 dark:hover:border-teal-700 dark:hover:bg-slate-800/60"
                >
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {dr.genericName}
                  </span>
                  <span className="text-xs text-slate-600 dark:text-slate-400">
                    Merek: {dr.indonesianBrands.join(', ')}
                  </span>
                  <DrugClassBadge drugClass={dr.drugClass} />
                </button>
              ))}
            </div>
          )}
        </section>

        <MedicalFooter
          sumberReferensi={disease.sumber_referensi}
          tanggalPembaruan={disease.tanggal_pembaruan}
          statusVerifikasi={disease.status_verifikasi}
        />
      </div>
    </article>
  );
}
