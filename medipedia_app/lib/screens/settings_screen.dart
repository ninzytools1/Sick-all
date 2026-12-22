import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/app_state.dart';
import '../services/json_import_service.dart';
import 'attribution_screen.dart';

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  late TextEditingController _urlCtrl;
  String? _importMessage;

  @override
  void initState() {
    super.initState();
    _urlCtrl = TextEditingController(text: context.read<AppState>().proxyUrl);
  }

  @override
  Widget build(BuildContext context) {
    final state = context.watch<AppState>();
    return Scaffold(
      appBar: AppBar(title: const Text('Pengaturan, Cache & Impor JSON')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          SwitchListTile(
            title: const Text('Mode Gelap (Dark Mode)'),
            subtitle: const Text('Nyaman dibaca di ruangan redup'),
            value: state.isDarkMode,
            onChanged: (v) => state.toggleDarkMode(v),
          ),
          const Divider(),
          ListTile(
            title: const Text('Ukuran Teks'),
            subtitle: Slider(
              min: 0.85,
              max: 1.35,
              divisions: 5,
              value: state.textScale,
              label: '${(state.textScale * 100).round()}%',
              onChanged: (v) => state.setTextScale(v),
            ),
          ),
          const Divider(),
          const SizedBox(height: 8),
          Text(
            'URL Backend Proxy (Opsional — kosongkan untuk Mode Gratis Tanpa API Key)',
            style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 6),
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _urlCtrl,
                  decoration: const InputDecoration(
                    border: OutlineInputBorder(),
                    isDense: true,
                    hintText: 'Kosong = Mode Gratis (openFDA + SQLite Lokal)',
                  ),
                ),
              ),
              const SizedBox(width: 8),
              FilledButton(
                onPressed: () async {
                  await state.updateProxyUrl(_urlCtrl.text);
                  if (!context.mounted) return;
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text(
                        _urlCtrl.text.trim().isEmpty
                            ? 'Mode Gratis Tanpa Server & Tanpa API Key diaktifkan'
                            : 'URL Backend Proxy disimpan',
                      ),
                    ),
                  );
                },
                child: const Text('Simpan'),
              ),
            ],
          ),
          const SizedBox(height: 18),
          Card(
            child: ListTile(
              title: const Text('Status Cache Offline SQLite'),
              subtitle: Text('${state.diseases.length} penyakit · ${state.drugs.length} obat · ${state.apiCacheCount} cache API'),
              trailing: TextButton(
                onPressed: () async {
                  await state.clearCache();
                  if (!context.mounted) return;
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(content: Text('Cache API lama dibersihkan')),
                  );
                },
                child: const Text('Hapus Cache'),
              ),
            ),
          ),
          const SizedBox(height: 12),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Impor Dataset JSON Lokal', style: TextStyle(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 4),
                  const Text('Perluas data penyakit, obat, atau mapping KFA/BPOM tanpa compile ulang APK.'),
                  const SizedBox(height: 10),
                  FilledButton.tonalIcon(
                    icon: const Icon(Icons.upload_file),
                    label: const Text('Pilih File JSON & Validasi'),
                    onPressed: () async {
                      final report = await JsonImportService.pickAndImportJson();
                      if (report.success) {
                        await state.reloadLocalData();
                      }
                      setState(() => _importMessage = report.message);
                    },
                  ),
                  if (_importMessage != null) ...[
                    const SizedBox(height: 8),
                    Text(_importMessage!, style: const TextStyle(fontWeight: FontWeight.w600)),
                  ],
                ],
              ),
            ),
          ),
          const SizedBox(height: 12),
          Card(
            child: ListTile(
              leading: const Icon(Icons.verified_user_outlined),
              title: const Text('Atribusi Sumber Resmi & Lisensi'),
              subtitle: const Text('WHO ICD-11 (CC BY-ND 3.0 IGO), openFDA, dan BPOM/KFA'),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => Navigator.push(
                context,
                MaterialPageRoute(builder: (_) => const AttributionScreen()),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
