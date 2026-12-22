import { useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import type { DiseaseEntry, IcdChapter } from '../types/medical';
import { searchDiseases } from '../utils/medicalLogic';

interface DiseasesViewProps {
  chapters: IcdChapter[];
  diseases: DiseaseEntry[];
  onSelectDisease: (disease: DiseaseEntry) => void;
}

export function DiseasesView({ chapters, diseases, onSelectDisease }: DiseasesViewProps) {
  const [selectedChapter, setSelectedChapter] = useState<string>('ALL');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('ALL');
  const [query, setQuery] = useState('');

  const activeChapterObj = chapters.find((c) => c.code === selectedChapter);
  const filteredDiseases = searchDiseases(diseases, query, selectedChapter).filter((d) =>
    selectedSubcategory === 'ALL' ? true : d.subcategory === selectedSubcategory,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Katalog Penyakit WHO ICD-11
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Seluruh 26 bab resmi + Bagian Tambahan V &amp; X (rilis WHO ICD-11 2026-01).
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <label htmlFor="disease-filter-input" className="sr-only">
            Cari penyakit atau kode ICD-11
          </label>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="disease-filter-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari penyakit, gejala, atau ICD-11..."
            className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {/* Chapter selector */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setSelectedChapter('ALL');
            setSelectedSubcategory('ALL');
          }}
          className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            selectedChapter === 'ALL'
              ? 'bg-teal-700 text-white dark:bg-teal-600'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          Semua Bab ({chapters.length})
        </button>

        {activeChapterObj && (
          <>
            <span className="text-xs font-semibold text-teal-700 dark:text-teal-400">
              Bab {activeChapterObj.code}: {activeChapterObj.titleId}
            </span>
            {activeChapterObj.subcategories.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() =>
                  setSelectedSubcategory((prev) => (prev === sub ? 'ALL' : sub))
                }
                className={`min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedSubcategory === sub
                    ? 'bg-sky-700 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {sub}
              </button>
            ))}
          </>
        )}
      </div>

      {/* 26+2 Chapters Grid when ALL & no query */}
      {selectedChapter === 'ALL' && !query.trim() && (
        <section aria-label="Daftar 26 Bab ICD-11 dan Bagian V serta X">
          <h2 className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-200">
            Struktur Bab Resmi WHO ICD-11 (26 Bab + Bagian V &amp; X)
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {chapters.map((ch) => {
              const count = diseases.filter((d) => d.chapterCode === ch.code).length;
              return (
                <button
                  key={ch.code}
                  type="button"
                  onClick={() => {
                    setSelectedChapter(ch.code);
                    setSelectedSubcategory('ALL');
                  }}
                  className="flex min-w-0 flex-col items-start justify-between rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-teal-500 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-600"
                >
                  <div className="w-full">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-bold text-teal-700 dark:text-teal-400">
                        Bab {ch.code}
                      </span>
                      <span className="tabular-nums text-slate-500 dark:text-slate-400">
                        {count} entri lokal
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-slate-900 dark:text-slate-100">
                      {ch.titleId}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {ch.titleEn}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Disease Results List */}
      <section aria-label="Daftar Penyakit">
        <h2 className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-200">
          Entri Penyakit ({filteredDiseases.length})
        </h2>
        {filteredDiseases.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            Belum ada entri penyakit lokal untuk bab atau filter ini. Anda dapat mengimpor JSON
            tambahan di Pengaturan atau mencari langsung lewat Pencarian Global di Beranda.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {filteredDiseases.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => onSelectDisease(d)}
                className="flex min-w-0 items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-teal-500 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-600"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-semibold text-teal-700 dark:text-teal-400">
                      {d.icd11Code}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Bab {d.chapterCode}</span>
                    <span aria-hidden="true">·</span>
                    <span>{d.subcategory}</span>
                  </div>
                  <p className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                    {d.commonNameId}
                  </p>
                  <p className="text-xs italic text-slate-500 dark:text-slate-400">
                    {d.medicalName}
                  </p>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {d.summaryId}
                  </p>
                </div>
                <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
