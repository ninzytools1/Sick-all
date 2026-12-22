import { ShieldAlert } from 'lucide-react';

interface DisclaimerModalProps {
  onAccept: () => void;
}

export function DisclaimerModal({ onAccept }: DisclaimerModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="disclaimer-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-teal-700 dark:text-teal-300">
              Medipedia ID · Ensiklopedia Medis
            </p>
            <h1
              id="disclaimer-title"
              className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100"
            >
              Pernyataan Medis &amp; Batasan Referensi
            </h1>
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-300">
          <p>
            <strong>Medipedia ID</strong> disusun sebagai referensi edukasi kesehatan berbasis
            klasifikasi <strong>WHO ICD-11 (2026-01)</strong>, <strong>openFDA Drug Label</strong>,
            serta pemetaan referensi <strong>BPOM / KFA SATUSEHAT</strong>.
          </p>
          <p>
            Informasi di aplikasi ini <strong>bukan pengganti diagnosis dokter</strong>, pemeriksaan
            klinis langsung, maupun konsultasi apoteker berizin. Jangan mengubah atau menghentikan
            obat resep tanpa persetujuan dokter.
          </p>
          <p>
            Apabila Anda atau keluarga mengalami tanda bahaya medis (sesak napas berat, nyeri dada,
            perdarahan, kejang, atau penurunan kesadaran), segera hubungi layanan gawat darurat atau
            kunjungi IGD terdekat.
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Data awal berstatus <span className="font-mono">perlu_tinjauan_medis</span>
          </p>
          <button
            type="button"
            onClick={onAccept}
            className="min-h-[44px] rounded-xl bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:bg-teal-600 dark:hover:bg-teal-500 whitespace-nowrap shrink-0"
          >
            Saya Mengerti &amp; Lanjutkan
          </button>
        </div>
      </div>
    </div>
  );
}
