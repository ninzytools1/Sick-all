import type { VerificationStatus } from '../types/medical';

interface MedicalFooterProps {
  sumberReferensi: string;
  tanggalPembaruan: string;
  statusVerifikasi: VerificationStatus;
}

export function MedicalFooter({
  sumberReferensi,
  tanggalPembaruan,
  statusVerifikasi,
}: MedicalFooterProps) {
  return (
    <footer className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span>Sumber: {sumberReferensi}</span>
        <span aria-hidden="true">·</span>
        <span className="tabular-nums">Pembaruan: {tanggalPembaruan}</span>
        <span aria-hidden="true">·</span>
        <span className="font-mono">Status: {statusVerifikasi}</span>
      </div>
      <p className="mt-2 font-medium text-slate-700 dark:text-slate-300">
        Catatan Medis: Informasi di halaman ini hanya untuk edukasi &amp; referensi, bukan pengganti
        diagnosis dokter atau konsultasi apoteker.
      </p>
    </footer>
  );
}
