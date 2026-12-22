import { useState } from 'react';
import {
  ArrowRight,
  CheckSquare,
  Cloud,
  Database,
  Search,
  Square,
  X,
} from 'lucide-react';
import type { ConnectionSource, DiseaseEntry, DrugEntry, IcdChapter } from '../types/medical';
import {
  fetchDrugSearchHybrid,
  fetchIcdSearchHybrid,
  type RemoteDrugResult,
  type RemoteIcdResult,
} from '../services/localStore';
import {
  matchDiseasesBySymptoms,
  searchDiseases,
  searchDrugs,
} from '../utils/medicalLogic';
import { DrugClassBadge } from './DrugClassBadge';

interface HomeViewProps {
  chapters: IcdChapter[];
  diseases: DiseaseEntry[];
  drugs: DrugEntry[];
  allSymptoms: string[];
  onSelectDisease: (disease: DiseaseEntry) => void;
  onSelectDrug: (drug: DrugEntry) => void;
  onOpenTab: (tab: 'diseases' | 'drugs' | 'interactions') => void;
  onRecordSearch: (query: string, scope: 'global' | 'disease' | 'drug') => void;
}

export function HomeView({
  chapters,
  diseases,
  drugs,
  allSymptoms,
  onSelectDisease,
  onSelectDrug,
  onOpenTab,
  onRecordSearch,
}: HomeViewProps) {
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [connectionSource, setConnectionSource] = useState<ConnectionSource>('starter_lokal');
  const [loadingRemote, setLoadingRemote] = useState(false);
  const [remoteIcd, setRemoteIcd] = useState<RemoteIcdResult[]>([]);
  const [remoteDrugs, setRemoteDrugs] = useState<RemoteDrugResult[]>([]);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [showSymptomFilter, setShowSymptomFilter] = useState(false);

  const localDiseaseHits = submittedQuery
    ? searchDiseases(diseases, submittedQuery)
    : diseases.slice(0, 4);
  const localDrugHits = submittedQuery
    ? searchDrugs(drugs, submittedQuery)
    : drugs.slice(0, 4);
  const symptomMatches = matchDiseasesBySymptoms(diseases, selectedSymptoms);

  async function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = query.trim();
    setSubmittedQuery(clean);
    if (!clean) {
      setRemoteIcd([]);
      setRemoteDrugs([]);
      setConnectionSource('starter_lokal');
      return;
    }

    onRecordSearch(clean, 'global');
    setLoadingRemote(true);
    const [icdRes, fdaRes] = await Promise.all([
      fetchIcdSearchHybrid(clean),
      fetchDrugSearchHybrid(clean),
    ]);
    setRemoteIcd(icdRes.results);
    setRemoteDrugs(fdaRes.results);
    setConnectionSource(
      icdRes.source === 'online_api' || fdaRes.source === 'online_api'
        ? 'online_api'
        : 'cache_offline',
    );
    setLoadingRemote(false);
  }

  function toggleSymptom(symptom: string) {
    setSelectedSymptoms((prev) =>
      prev.includes(symptom) ? prev.filter((s) => s !== symptom) : [...prev, symptom],
    );
  }

  return (
    <div className="space-y-8">
      {/* Hero & Global Smart Search */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
            Referensi Medis Hybrid Offline-First · WHO ICD-11 (2026-01) · openFDA · BPOM/KFA
          </p>
          <h1 className="mt-2 text-balance text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">
            Ensiklopedia Penyakit &amp; Obat Berbahasa Indonesia
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400 sm:text-base">
            Cari nama penyakit, kode ICD-11, keluhan gejala, nama generik obat, zat aktif, atau merek
            dagang Indonesia dalam satu pencarian terpadu.
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <label htmlFor="global-search-input" className="sr-only">
              Pencarian Global Medipedia ID
            </label>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input
              id="global-search-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Contoh: demam berdarah, 1D20, Sanmol, Metformin, nyeri ulu hati..."
              className="h-12 w-full rounded-xl border border-slate-300 bg-slate-50 pl-11 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-teal-400"
            />
            {query && (
              <button
                type="button"
                aria-label="Hapus kata kunci pencarian"
                onClick={() => {
                  setQuery('');
                  setSubmittedQuery('');
                  setRemoteIcd([]);
                  setRemoteDrugs([]);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="h-12 rounded-xl bg-teal-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 whitespace-nowrap shrink-0"
          >
            {loadingRemote ? 'Mencari...' : 'Cari Sekarang'}
          </button>
        </form>

        {submittedQuery && (
          <div className="mt-3 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            {connectionSource === 'online_api' ? (
              <Cloud className="h-4 w-4 text-teal-700 dark:text-teal-400" />
            ) : (
              <Database className="h-4 w-4 text-sky-700 dark:text-sky-400" />
            )}
            <span>
              Sumber hasil:{' '}
              <strong>
                {connectionSource === 'online_api' ? 'Online API' : 'Cache Offline'}
              </strong>
            </span>
          </div>
        )}

        {/* Quick stats & Symptom Filter Trigger */}
        <div className="mt-6 grid gap-3 border-t border-slate-100 pt-5 dark:border-slate-800 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => onOpenTab('diseases')}
            className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left transition-colors hover:border-teal-400 dark:border-slate-800 dark:hover:border-teal-700"
          >
            <div>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                Katalog WHO ICD-11
              </span>
              <span className="mt-0.5 block text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {chapters.length} Bab (01–26, V, X)
              </span>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => onOpenTab('drugs')}
            className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left transition-colors hover:border-teal-400 dark:border-slate-800 dark:hover:border-teal-700"
          >
            <div>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                Obat Indonesia &amp; FDA
              </span>
              <span className="mt-0.5 block text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {drugs.length} Obat Terpetakan
              </span>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => setShowSymptomFilter((prev) => !prev)}
            className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors ${
              showSymptomFilter
                ? 'border-teal-600 bg-teal-50 dark:border-teal-500 dark:bg-teal-950/50'
                : 'border-slate-200 hover:border-teal-400 dark:border-slate-800 dark:hover:border-teal-700'
            }`}
          >
            <div>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                Triage Edukasi
              </span>
              <span className="mt-0.5 block text-sm font-bold text-slate-900 dark:text-slate-100">
                Filter Gejala Awal
              </span>
            </div>
            <ArrowRight className="h-4 w-4 text-teal-700 dark:text-teal-400" />
          </button>
        </div>
      </section>

      {/* Symptom Filter Panel */}
      {showSymptomFilter && (
        <section
          aria-label="Filter Gejala Awal"
          className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Filter Gejala Awal
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Pilih satu atau beberapa keluhan untuk melihat referensi penyakit terkait.{' '}
                <strong>Bukan alat diagnosis pasti.</strong>
              </p>
            </div>
            {selectedSymptoms.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedSymptoms([])}
                className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
              >
                Reset Gejala ({selectedSymptoms.length})
              </button>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {allSymptoms.map((sym) => {
              const checked = selectedSymptoms.includes(sym);
              return (
                <button
                  key={sym}
                  type="button"
                  onClick={() => toggleSymptom(sym)}
                  className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    checked
                      ? 'border-teal-600 bg-teal-50 text-teal-900 dark:border-teal-500 dark:bg-teal-950/60 dark:text-teal-200'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
                  ) : (
                    <Square className="h-3.5 w-3.5 text-slate-400" />
                  )}
                  <span>{sym}</span>
                </button>
              );
            })}
          </div>

          {selectedSymptoms.length > 0 && (
            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Referensi Penyakit Terkait ({symptomMatches.length})
              </h3>
              {symptomMatches.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500">
                  Tidak ada kecocokan pada dataset lokal. Konsultasikan langsung dengan dokter.
                </p>
              ) : (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {symptomMatches.map((m) => (
                    <button
                      key={m.disease.id}
                      type="button"
                      onClick={() => onSelectDisease(m.disease)}
                      className="min-w-0 rounded-xl border border-slate-200 p-4 text-left transition-colors hover:border-teal-400 dark:border-slate-800 dark:hover:border-teal-700"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono font-semibold text-teal-700 dark:text-teal-400">
                          ICD-11 {m.disease.icd11Code}
                        </span>
                        <span className="tabular-nums">
                          Cocok {m.matchCount}/{selectedSymptoms.length} gejala
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
                        {m.disease.commonNameId}
                      </p>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        Gejala cocok: {m.matchedSymptoms.join(', ')}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Search Results / Featured Diseases & Drugs */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {submittedQuery
                ? `Hasil Penyakit (${localDiseaseHits.length})`
                : 'Referensi Penyakit Umum'}
            </h2>
            <button
              type="button"
              onClick={() => onOpenTab('diseases')}
              className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400 whitespace-nowrap shrink-0"
            >
              Lihat 26 Bab + V &amp; X
            </button>
          </div>

          {localDiseaseHits.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Tidak ditemukan kecocokan penyakit lokal untuk &ldquo;{submittedQuery}&rdquo;.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {localDiseaseHits.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onSelectDisease(d)}
                  className="flex w-full min-w-0 items-start justify-between gap-3 py-3.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-semibold text-teal-700 dark:text-teal-400">
                        {d.icd11Code}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Bab {d.chapterCode}</span>
                    </div>
                    <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-slate-100">
                      {d.commonNameId}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">{d.medicalName}</p>
                  </div>
                  <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
                </button>
              ))}
            </div>
          )}

          {remoteIcd.length > 0 && submittedQuery && (
            <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Hasil Tambahan WHO ICD-11 Proxy ({remoteIcd.length})
              </p>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                {remoteIcd.slice(0, 4).map((r) => (
                  <li key={`${r.id}-${r.icd11Code}`}>
                    <span className="font-mono font-semibold">{r.icd11Code}</span> · {r.title}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {submittedQuery ? `Hasil Obat (${localDrugHits.length})` : 'Referensi Obat Indonesia'}
            </h2>
            <button
              type="button"
              onClick={() => onOpenTab('drugs')}
              className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400 whitespace-nowrap shrink-0"
            >
              Buka Katalog Obat
            </button>
          </div>

          {localDrugHits.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Tidak ditemukan obat lokal untuk &ldquo;{submittedQuery}&rdquo;.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {localDrugHits.map((dr) => (
                <button
                  key={dr.id}
                  type="button"
                  onClick={() => onSelectDrug(dr)}
                  className="flex w-full min-w-0 items-start justify-between gap-3 py-3.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {dr.genericName}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Merek: {dr.indonesianBrands.slice(0, 3).join(', ')} ·{' '}
                      <span className="font-mono">{dr.kfaCode}</span>
                    </p>
                    <DrugClassBadge drugClass={dr.drugClass} />
                  </div>
                  <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
                </button>
              ))}
            </div>
          )}

          {remoteDrugs.length > 0 && submittedQuery && (
            <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Label openFDA ({remoteDrugs.length})
              </p>
              <ul className="mt-2 space-y-2 text-xs text-slate-700 dark:text-slate-300">
                {remoteDrugs.slice(0, 3).map((r) => (
                  <li key={r.id}>
                    <strong>{r.genericName}</strong>{' '}
                    {r.brandNames.length > 0 ? `(${r.brandNames.slice(0, 2).join(', ')})` : ''} —{' '}
                    {r.indications ? r.indications.slice(0, 110) + '...' : 'Label tersedia'}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
