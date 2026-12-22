import { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  Code2,
  Copy,
  Download,
  History,
  Moon,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  BookmarkItem,
  DiseaseEntry,
  DrugEntry,
  LocalDrugMapping,
  SearchHistoryItem,
} from '../types/medical';
import type { FontSizeOption } from '../services/localStore';
import { validateAndParseImportJson } from '../utils/medicalLogic';

interface SavedAndSettingsViewProps {
  mode: 'saved' | 'settings';
  bookmarks: BookmarkItem[];
  searchHistory: SearchHistoryItem[];
  diseases: DiseaseEntry[];
  drugs: DrugEntry[];
  localMappings: LocalDrugMapping[];
  darkMode: boolean;
  fontSize: FontSizeOption;
  cacheCount: number;
  onToggleDarkMode: () => void;
  onChangeFontSize: (size: FontSizeOption) => void;
  onClearCache: () => void;
  onClearHistory: () => void;
  onRemoveBookmark: (id: string, type: 'disease' | 'drug') => void;
  onOpenBookmark: (item: BookmarkItem) => void;
  onImportData: (payload: {
    diseases: DiseaseEntry[];
    drugs: DrugEntry[];
    localMappings: LocalDrugMapping[];
  }) => void;
  onOpenDisclaimer: () => void;
}

const SAMPLE_IMPORT_JSON = `{
  "localMappings": [
    {
      "brandName": "Panadol Extra",
      "genericName": "Parasetamol + Kafein",
      "activeIngredient": "Acetaminophen",
      "drugClass": "obat_bebas",
      "kfaCode": "KFA-92008801",
      "bpomRegNo": "DBL9424502004A1"
    }
  ]
}`;

export function SavedAndSettingsView({
  mode,
  bookmarks,
  searchHistory,
  diseases,
  drugs,
  localMappings,
  darkMode,
  fontSize,
  cacheCount,
  onToggleDarkMode,
  onChangeFontSize,
  onClearCache,
  onClearHistory,
  onRemoveBookmark,
  onOpenBookmark,
  onImportData,
  onOpenDisclaimer,
}: SavedAndSettingsViewProps) {
  const [jsonInput, setJsonInput] = useState('');
  const [importStatus, setImportStatus] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [projectFiles, setProjectFiles] = useState<string[]>([]);
  const [selectedFile, setSelectedFile] = useState<string>('');
  const [fileContent, setFileContent] = useState<string>('');
  const [copiedFile, setCopiedFile] = useState(false);

  useEffect(() => {
    if (mode !== 'settings') return;
    fetch('/api/project-files')
      .then((r) => (r.ok ? r.json() : { files: [] }))
      .then((data: { files?: string[] }) => {
        const list = data.files || [];
        setProjectFiles(list);
        if (list.length > 0 && !selectedFile) {
          const defaultFile =
            list.find((f) => f.endsWith('README_BUILD_APK.md')) || list[0];
          loadFileContent(defaultFile);
        }
      })
      .catch(() => {
        setProjectFiles([]);
      });
  }, [mode]);

  async function loadFileContent(filePath: string) {
    setSelectedFile(filePath);
    try {
      const res = await fetch(`/api/project-file?path=${encodeURIComponent(filePath)}`);
      if (res.ok) {
        const data = (await res.json()) as { content: string };
        setFileContent(data.content);
      }
    } catch {
      setFileContent('Gagal memuat isi file.');
    }
  }

  function handleJsonFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setJsonInput(text);
    };
    reader.readAsText(file);
  }

  function handleProcessImport() {
    const validation = validateAndParseImportJson(jsonInput);
    if (!validation.valid) {
      setImportStatus({ ok: false, message: validation.errors.join(' ') });
      return;
    }
    onImportData({
      diseases: validation.diseases,
      drugs: validation.drugs,
      localMappings: validation.localMappings,
    });
    setImportStatus({
      ok: true,
      message: `Impor berhasil: ${validation.diseases.length} penyakit, ${validation.drugs.length} obat, dan ${validation.localMappings.length} mapping KFA/BPOM ditambahkan.`,
    });
    setJsonInput('');
  }

  async function handleCopyCode() {
    if (!fileContent) return;
    await navigator.clipboard.writeText(fileContent);
    setCopiedFile(true);
    setTimeout(() => setCopiedFile(false), 1800);
  }

  function handleDownloadFile() {
    if (!selectedFile || !fileContent) return;
    const blob = new Blob([fileContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = selectedFile.split('/').pop() || 'medipedia_file.txt';
    a.click();
    URL.revokeObjectURL(url);
  }

  if (mode === 'saved') {
    return (
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="mb-4 flex items-center gap-2">
            <Bookmark className="h-5 w-5 text-teal-700 dark:text-teal-400" />
            <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Favorit / Tersimpan ({bookmarks.length})
            </h1>
          </div>

          {bookmarks.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Belum ada penyakit atau obat yang disimpan. Buka halaman detail penyakit atau obat
              lalu tekan tombol &ldquo;Simpan&rdquo;.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {bookmarks.map((b) => (
                <div
                  key={`${b.type}-${b.id}`}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <button
                    type="button"
                    onClick={() => onOpenBookmark(b)}
                    className="min-w-0 flex-1 text-left hover:underline"
                  >
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                      {b.title}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {b.type === 'disease' ? 'Penyakit' : 'Obat'} · {b.subtitle}
                    </p>
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus ${b.title} dari tersimpan`}
                    onClick={() => onRemoveBookmark(b.id, b.type)}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="h-5 w-5 text-sky-700 dark:text-sky-400" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Riwayat Pencarian ({searchHistory.length})
              </h2>
            </div>
            {searchHistory.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400"
              >
                Bersihkan
              </button>
            )}
          </div>

          {searchHistory.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Riwayat pencarian lokal Anda masih kosong.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {searchHistory.map((h) => (
                <li
                  key={h.id}
                  className="flex items-center justify-between py-2.5 text-sm text-slate-700 dark:text-slate-300"
                >
                  <span className="font-medium">{h.query}</span>
                  <span className="text-xs tabular-nums text-slate-400">
                    {new Date(h.timestamp).toLocaleDateString('id-ID')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Pengaturan, Impor JSON &amp; Kode Proyek APK
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Atur tampilan, kelola cache offline, impor pembaruan dataset JSON, lihat atribusi resmi,
          dan unduh kode lengkap Flutter + Express Proxy.
        </p>
      </div>

      {/* Appearance & Cache */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-5 sm:p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Tampilan &amp; Aksesibilitas
          </h2>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Mode Gelap (Dark Mode)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Kontras nyaman untuk pembacaan malam hari
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              <span>{darkMode ? 'Mode Terang' : 'Mode Gelap'}</span>
            </button>
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Ukuran Teks</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(
                [
                  ['normal', 'Normal'],
                  ['large', 'Besar'],
                  ['xlarge', 'Ekstra Besar'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => onChangeFontSize(val)}
                  className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    fontSize === val
                      ? 'bg-teal-700 text-white dark:bg-teal-600'
                      : 'border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Status Penyimpanan Offline
                </p>
                <p className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                  {diseases.length} penyakit · {drugs.length} obat · {localMappings.length} mapping
                  KFA · {cacheCount} cache API
                </p>
              </div>
              <button
                type="button"
                onClick={onClearCache}
                className="min-h-[40px] rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/40 whitespace-nowrap shrink-0"
              >
                Hapus Cache API
              </button>
            </div>
          </div>
        </section>

        {/* JSON Importer */}
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Impor File JSON Lokal (Penyakit / Obat / KFA-BPOM)
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Perluas database offline secara dinamis dengan validasi skema sebelum disimpan.
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
              <Upload className="h-4 w-4" />
              <span>Pilih File .json</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleJsonFileUpload}
                className="sr-only"
              />
            </label>

            <button
              type="button"
              onClick={() => setJsonInput(SAMPLE_IMPORT_JSON)}
              className="min-h-[40px] rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              Muat Contoh JSON BPOM/KFA
            </button>
          </div>

          <label htmlFor="json-import-textarea" className="sr-only">
            Konten JSON untuk diimpor
          </label>
          <textarea
            id="json-import-textarea"
            rows={5}
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            placeholder='Tempel JSON di sini: { "diseases": [...], "drugs": [...], "localMappings": [...] }'
            className="mt-3 w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />

          <div className="mt-3 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleProcessImport}
              disabled={!jsonInput.trim()}
              className="min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 dark:bg-teal-600"
            >
              Validasi &amp; Impor ke Lokal
            </button>
          </div>

          {importStatus && (
            <p
              className={`mt-3 text-xs font-semibold ${
                importStatus.ok
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-700 dark:text-rose-400'
              }`}
            >
              {importStatus.message}
            </p>
          )}
        </section>
      </div>

      {/* Official Attributions */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Atribusi Sumber Resmi &amp; Lisensi
          </h2>
          <button
            type="button"
            onClick={onOpenDisclaimer}
            className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
          >
            Lihat Halaman Disclaimer Medis
          </button>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div className="min-w-0 rounded-xl bg-slate-50 p-4 dark:bg-slate-950/60">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              WHO ICD-11 (2026-01)
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Struktur 26 bab dan bagian tambahan V &amp; X menggunakan International Classification
              of Diseases 11th Revision di bawah lisensi{' '}
              <strong>CC BY-ND 3.0 IGO</strong>.
            </p>
          </div>

          <div className="min-w-0 rounded-xl bg-slate-50 p-4 dark:bg-slate-950/60">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              openFDA Drug Label API
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Indikasi, peringatan, kontraindikasi, boxed warning, dan pencocokan teks interaksi obat
              diambil melalui endpoint resmi <span className="font-mono">api.fda.gov</span> tanpa
              menggunakan API RxNav yang sudah dihentikan.
            </p>
          </div>

          <div className="min-w-0 rounded-xl bg-slate-50 p-4 dark:bg-slate-950/60">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Pemetaan BPOM &amp; KFA SATUSEHAT
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Ruang pemetaan merek dagang Indonesia, penggolongan obat BPOM, dan kode referensi KFA
              SATUSEHAT Kemenkes RI. Mendukung pembaruan melalui Impor JSON.
            </p>
          </div>
        </div>
      </section>

      {/* Complete Flutter APK & Express Backend Proxy Code Browser */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Code2 className="h-5 w-5 text-teal-700 dark:text-teal-400" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Kode Lengkap Proyek Flutter APK &amp; Backend Proxy ({projectFiles.length} file)
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Telusuri, salin, atau unduh seluruh file <span className="font-mono">medipedia_app/</span>,{' '}
                <span className="font-mono">backend-proxy/</span>, dan workflow{' '}
                <span className="font-mono">.github/workflows/build-apk.yml</span> siap build APK gratis.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
            >
              {copiedFile ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedFile ? 'Tersalin' : 'Salin Kode'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadFile}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-teal-600"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Unduh File</span>
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-12">
          <div className="min-w-0 max-h-96 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-800 dark:bg-slate-950 lg:col-span-4">
            {projectFiles.map((fp) => (
              <button
                key={fp}
                type="button"
                onClick={() => loadFileContent(fp)}
                className={`block w-full truncate rounded-lg px-2.5 py-2 text-left font-mono text-xs transition-colors ${
                  selectedFile === fp
                    ? 'bg-teal-700 font-semibold text-white dark:bg-teal-600'
                    : 'text-slate-700 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {fp}
              </button>
            ))}
          </div>

          <div className="min-w-0 lg:col-span-8">
            <div className="rounded-xl border border-slate-200 bg-slate-950 p-4 text-slate-100 dark:border-slate-800">
              <p className="mb-2 border-b border-slate-800 pb-2 font-mono text-xs text-teal-400">
                {selectedFile || 'Pilih file di sebelah kiri'}
              </p>
              <pre className="max-h-80 overflow-auto font-mono text-xs leading-relaxed">
                <code>{fileContent}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
