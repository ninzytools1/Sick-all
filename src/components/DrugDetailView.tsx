import { useState } from 'react';
import {
  AlertOctagon,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Globe,
  Info,
} from 'lucide-react';
import type { DrugEntry } from '../types/medical';
import { fetchDrugSearchHybrid, type RemoteDrugResult } from '../services/localStore';
import { DrugClassBadge } from './DrugClassBadge';
import { MedicalFooter } from './MedicalFooter';

interface DrugDetailViewProps {
  drug: DrugEntry;
  isBookmarked: boolean;
  onToggleBookmark: () => void;
  onBack: () => void;
}

export function DrugDetailView({
  drug,
  isBookmarked,
  onToggleBookmark,
  onBack,
}: DrugDetailViewProps) {
  const [openFdaDetail, setOpenFdaDetail] = useState<RemoteDrugResult | null>(null);
  const [loadingFda, setLoadingFda] = useState(false);
  const [fdaStatus, setFdaStatus] = useState<string | null>(null);

  async function handleFetchOpenFda() {
    setLoadingFda(true);
    setFdaStatus(null);
    const res = await fetchDrugSearchHybrid(drug.activeIngredient);
    setLoadingFda(false);
    if (res.results.length > 0 && 'drugInteractions' in res.results[0]) {
      setOpenFdaDetail(res.results[0]);
      setFdaStatus(res.source === 'online_api' ? 'Online API (openFDA)' : 'Cache Offline');
    } else {
      setFdaStatus('Menggunakan data lokal (openFDA tidak mengembalikan label tambahan atau sedang offline).');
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
        <DrugClassBadge drugClass={drug.drugClass} showDescription />

        <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          {drug.genericName}
        </h2>

        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
          <span>Zat aktif: {drug.activeIngredient}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">{drug.kfaCode}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">BPOM {drug.bpomRegNo}</span>
        </div>

        <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">
          <strong>Merek dagang umum di Indonesia:</strong>{' '}
          {drug.indonesianBrands.length > 0 ? drug.indonesianBrands.join(', ') : '-'}
        </p>

        {drug.boxedWarning && (
          <section
            aria-label="Peringatan Kotak Hitam"
            className="mt-5 rounded-xl border-2 border-rose-500 bg-rose-50 p-4 dark:border-rose-700 dark:bg-rose-950/50"
          >
            <div className="flex items-center gap-2 text-rose-800 dark:text-rose-200">
              <AlertOctagon className="h-5 w-5 shrink-0" />
              <h3 className="text-sm font-bold">Boxed Warning (Peringatan Serius FDA)</h3>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-rose-900 dark:text-rose-100">
              {drug.boxedWarning}
            </p>
          </section>
        )}

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Indikasi &amp; Cara Kerja Singkat
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {drug.indicationsId}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              <strong>Mekanisme:</strong> {drug.mechanismId}
            </p>
          </section>

          <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Bentuk Sediaan &amp; Referensi Aturan Pakai
            </h3>
            <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
              <strong>Sediaan:</strong> {drug.dosageForms.join(', ')}
            </p>
            <div className="mt-3 rounded-lg bg-amber-50 p-3 text-xs font-medium text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              {drug.usageReference}
            </div>
          </section>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Efek Samping Umum &amp; Serius
            </h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-300">
              {drug.commonSideEffects.map((e) => (
                <li key={e}>Umum: {e}</li>
              ))}
              {drug.seriousSideEffects.map((e) => (
                <li key={e} className="font-medium text-rose-700 dark:text-rose-300">
                  Serius: {e}
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Kontraindikasi
            </h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-300">
              {drug.contraindications.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </section>
        </div>

        <section className="mt-6 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
            <Info className="h-4 w-4 text-teal-700 dark:text-teal-400" />
            <span>Peringatan Populasi Khusus</span>
          </h3>
          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-semibold text-slate-900 dark:text-slate-100">Ibu Hamil</dt>
              <dd className="text-slate-600 dark:text-slate-400">
                {drug.specialPopulations.ibuHamil}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-900 dark:text-slate-100">Ibu Menyusui</dt>
              <dd className="text-slate-600 dark:text-slate-400">
                {drug.specialPopulations.ibuMenyusui}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-900 dark:text-slate-100">Anak-anak</dt>
              <dd className="text-slate-600 dark:text-slate-400">
                {drug.specialPopulations.anakAnak}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-900 dark:text-slate-100">Lansia</dt>
              <dd className="text-slate-600 dark:text-slate-400">
                {drug.specialPopulations.lansia}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="font-semibold text-slate-900 dark:text-slate-100">
                Gangguan Ginjal &amp; Hati
              </dt>
              <dd className="text-slate-600 dark:text-slate-400">
                {drug.specialPopulations.ginjalHati}
              </dd>
            </div>
          </dl>
        </section>

        <section className="mt-6 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Sinkronisasi Label Resmi openFDA
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Ambil teks asli `drug_interactions` dan `warnings` dari openFDA lewat proxy.
              </p>
            </div>
            <button
              type="button"
              onClick={handleFetchOpenFda}
              disabled={loadingFda}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Globe className="h-4 w-4" />
              <span>{loadingFda ? 'Memuat openFDA...' : 'Ambil Data openFDA'}</span>
            </button>
          </div>
          {fdaStatus && (
            <p className="mt-2 text-xs font-medium text-teal-700 dark:text-teal-400">{fdaStatus}</p>
          )}
          {openFdaDetail && (
            <div className="mt-3 space-y-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-700 dark:bg-slate-950/60 dark:text-slate-300">
              {openFdaDetail.warnings && (
                <p>
                  <strong>Warnings (openFDA):</strong> {openFdaDetail.warnings}
                </p>
              )}
              {openFdaDetail.drugInteractions && (
                <p>
                  <strong>Drug Interactions (openFDA):</strong> {openFdaDetail.drugInteractions}
                </p>
              )}
            </div>
          )}
        </section>

        <MedicalFooter
          sumberReferensi={drug.sumber_referensi}
          tanggalPembaruan={drug.tanggal_pembaruan}
          statusVerifikasi={drug.status_verifikasi}
        />
      </div>
    </article>
  );
}
