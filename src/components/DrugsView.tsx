import { useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import type { DrugClass, DrugEntry, LocalDrugMapping } from '../types/medical';
import { searchDrugs } from '../utils/medicalLogic';
import { DrugClassBadge } from './DrugClassBadge';

interface DrugsViewProps {
  drugs: DrugEntry[];
  localMappings: LocalDrugMapping[];
  onSelectDrug: (drug: DrugEntry) => void;
}

const CLASS_FILTERS: { id: DrugClass | 'ALL'; label: string }[] = [
  { id: 'ALL', label: 'Semua Golongan' },
  { id: 'obat_bebas', label: 'Obat Bebas' },
  { id: 'obat_bebas_terbatas', label: 'Bebas Terbatas' },
  { id: 'obat_keras', label: 'Obat Keras' },
  { id: 'herbal_suplemen', label: 'Herbal / Suplemen' },
];

export function DrugsView({ drugs, localMappings, onSelectDrug }: DrugsViewProps) {
  const [classFilter, setClassFilter] = useState<DrugClass | 'ALL'>('ALL');
  const [query, setQuery] = useState('');

  const filtered = searchDrugs(drugs, query, classFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Katalog Obat Indonesia &amp; Global
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Pemetaan merek dagang Indonesia, kode KFA SATUSEHAT, nomor BPOM, dan data openFDA.
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <label htmlFor="drug-search-input" className="sr-only">
            Cari obat, zat aktif, merek dagang, atau kode KFA
          </label>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="drug-search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari generik, merek, zat aktif, KFA..."
            className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {/* Filter buttons */}
      <div className="flex flex-wrap gap-2">
        {CLASS_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setClassFilter(f.id)}
            className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              classFilter === f.id
                ? 'bg-teal-700 text-white dark:bg-teal-600'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Drugs Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          Tidak ditemukan obat yang cocok dengan filter atau kata kunci Anda.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((dr) => (
            <button
              key={dr.id}
              type="button"
              onClick={() => onSelectDrug(dr)}
              className="flex min-w-0 items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-teal-500 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-600"
            >
              <div className="min-w-0 flex-1 space-y-2">
                <DrugClassBadge drugClass={dr.drugClass} />
                <div>
                  <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {dr.genericName}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    Merek: {dr.indonesianBrands.join(', ')}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono">{dr.kfaCode}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">BPOM {dr.bpomRegNo}</span>
                </div>
                <p className="line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {dr.indicationsId}
                </p>
              </div>
              <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
            </button>
          ))}
        </div>
      )}

      {/* BPOM / KFA Mapping Summary Table */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
          Pemetaan Merek Indonesia ke Zat Aktif &amp; KFA SATUSEHAT ({localMappings.length} entri)
        </h2>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          Menghubungkan merek dagang lokal Indonesia dengan zat aktif generik pada label openFDA.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="pb-2.5 font-semibold">Merek Dagang</th>
                <th className="pb-2.5 font-semibold">Zat Aktif (openFDA)</th>
                <th className="pb-2.5 font-semibold">Kode KFA</th>
                <th className="pb-2.5 font-semibold">No. Reg BPOM</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {localMappings.slice(0, 12).map((m) => (
                <tr key={m.id} className="text-slate-700 dark:text-slate-300">
                  <td className="py-2.5 font-semibold">{m.brandName}</td>
                  <td className="py-2.5">{m.activeIngredient}</td>
                  <td className="py-2.5 font-mono tabular-nums">{m.kfaCode}</td>
                  <td className="py-2.5 font-mono tabular-nums">{m.bpomRegNo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
