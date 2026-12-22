import { useState } from 'react';
import { AlertTriangle, Check, Cloud, Database, RefreshCw } from 'lucide-react';
import type {
  ConnectionSource,
  DrugEntry,
  DrugInteractionRule,
  InteractionMatchResult,
  InteractionSeverity,
} from '../types/medical';
import { fetchInteractionsHybrid } from '../services/localStore';
import { evaluateLocalInteractions } from '../utils/medicalLogic';

interface InteractionViewProps {
  drugs: DrugEntry[];
  localRules: DrugInteractionRule[];
}

function severityClasses(severity: InteractionSeverity): string {
  switch (severity) {
    case 'Berat':
      return 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-100';
    case 'Sedang':
      return 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100';
    case 'Ringan':
      return 'border-sky-300 bg-sky-50 text-sky-900 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-100';
    default:
      return 'border-slate-300 bg-slate-50 text-slate-900 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-100';
  }
}

export function InteractionView({ drugs, localRules }: InteractionViewProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [results, setResults] = useState<InteractionMatchResult[]>([]);
  const [hasChecked, setHasChecked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [source, setSource] = useState<ConnectionSource>('starter_lokal');

  function toggleDrug(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    setHasChecked(false);
  }

  async function handleCheckInteractions() {
    const selectedDrugs = drugs.filter((d) => selectedIds.includes(d.id));
    if (selectedDrugs.length < 2) return;

    setLoading(true);
    const localMatches = evaluateLocalInteractions(selectedDrugs, localRules);
    const ingredients = selectedDrugs.map((d) => d.activeIngredient);
    const remoteRes = await fetchInteractionsHybrid(ingredients);

    // Merge local curated interactions + openFDA matched interactions without duplicates
    const combined = [...localMatches];
    for (const remoteItem of remoteRes.interactions) {
      const exists = combined.some((c) => {
        const a1 = c.drugAName.toLowerCase();
        const b1 = c.drugBName.toLowerCase();
        const a2 = remoteItem.drugAName.toLowerCase();
        const b2 = remoteItem.drugBName.toLowerCase();
        return (a1.includes(a2) && b1.includes(b2)) || (a1.includes(b2) && b1.includes(a2));
      });
      if (!exists) {
        combined.push(remoteItem);
      }
    }

    setResults(combined);
    setSource(remoteRes.source);
    setHasChecked(true);
    setLoading(false);
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Cek Interaksi Obat
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Pilih minimal 2 obat untuk mencocokkan potensi interaksi dari tabel interaksi lokal
              dan dokumen resmi <span className="font-mono">drug_interactions</span> openFDA.
            </p>
          </div>
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSelectedIds([]);
                setResults([]);
                setHasChecked(false);
              }}
              className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
            >
              Reset Pilihan ({selectedIds.length})
            </button>
          )}
        </div>

        <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {drugs.map((dr) => {
            const active = selectedIds.includes(dr.id);
            return (
              <button
                key={dr.id}
                type="button"
                onClick={() => toggleDrug(dr.id)}
                className={`flex min-h-[48px] min-w-0 items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors ${
                  active
                    ? 'border-teal-600 bg-teal-50 text-teal-950 dark:border-teal-500 dark:bg-teal-950/60 dark:text-teal-100'
                    : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <div className="min-w-0">
                  <span className="block truncate font-semibold">{dr.genericName}</span>
                  <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                    {dr.activeIngredient} · {dr.indonesianBrands[0] || '-'}
                  </span>
                </div>
                {active && (
                  <Check className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={selectedIds.length < 2 || loading}
            onClick={handleCheckInteractions}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-teal-600 dark:hover:bg-teal-500 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>
              {loading
                ? 'Memeriksa Interaksi...'
                : `Cek Interaksi (${selectedIds.length} Obat Dipilih)`}
            </span>
          </button>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Contoh uji cepat: pilih <strong>Warfarin</strong> + <strong>Ibuprofen</strong> atau{' '}
            <strong>Simvastatin</strong> + <strong>Amlodipin</strong>.
          </p>
        </div>
      </section>

      {hasChecked && (
        <section aria-label="Hasil Pemeriksaan Interaksi" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Hasil Analisis ({results.length} interaksi ditemukan)
            </h2>
            <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
              {source === 'online_api' ? (
                <Cloud className="h-4 w-4 text-teal-700 dark:text-teal-400" />
              ) : (
                <Database className="h-4 w-4 text-sky-700 dark:text-sky-400" />
              )}
              <span>{source === 'online_api' ? 'Online API' : 'Cache Offline'}</span>
            </div>
          </div>

          {results.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              Tidak ditemukan catatan interaksi pada tabel lokal maupun pencocokan label openFDA
              untuk kombinasi obat yang dipilih. Tetap konsultasikan dengan dokter atau apoteker
              sebelum mengonsumsi beberapa obat secara bersamaan.
            </div>
          ) : (
            <div className="space-y-3">
              {results.map((item) => (
                <div
                  key={`${item.pairLabel}-${item.source}`}
                  className={`rounded-xl border p-5 ${severityClasses(item.severity)}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5 shrink-0" />
                      <h3 className="text-base font-bold">{item.pairLabel}</h3>
                    </div>
                    <span className="text-xs font-bold uppercase tracking-wide">
                      Tingkat Keparahan: {item.severity}
                    </span>
                  </div>

                  <p className="mt-2.5 text-sm leading-relaxed">{item.summaryId}</p>
                  <p className="mt-2 text-xs opacity-90">
                    <strong>Mekanisme:</strong> {item.mechanismId}
                  </p>
                  <p className="mt-1.5 text-xs font-semibold">
                    Rekomendasi: {item.recommendationId}
                  </p>

                  {item.rawSnippet && (
                    <p className="mt-2 rounded-lg bg-white/60 p-2.5 font-mono text-[11px] dark:bg-slate-950/50">
                      Kutipan openFDA: {item.rawSnippet}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
