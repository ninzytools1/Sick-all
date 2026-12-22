import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/app_state.dart';
import '../widgets/drug_class_badge.dart';
import 'disease_detail_screen.dart';
import 'drug_detail_screen.dart';
import 'settings_screen.dart';
import 'symptom_filter_screen.dart';

class HomeScreen extends StatefulWidget {
  final void Function(int tabIndex) onNavigateTab;

  const HomeScreen({super.key, required this.onNavigateTab});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final _searchCtrl = TextEditingController();
  String _query = '';
  String _connectionStatus = 'Cache Offline';
  bool _loadingRemote = false;
  List<Map<String, dynamic>> _remoteIcd = [];
  List<Map<String, dynamic>> _remoteDrugs = [];

  Future<void> _runGlobalSearch(String q) async {
    final trimmed = q.trim();
    setState(() => _query = trimmed);
    if (trimmed.isEmpty) {
      setState(() {
        _remoteIcd = [];
        _remoteDrugs = [];
      });
      return;
    }

    final state = context.read<AppState>();
    await state.recordSearch(trimmed, 'global');

    setState(() => _loadingRemote = true);
    final icdRes = await state.apiService.searchIcd(trimmed);
    final drugRes = await state.apiService.searchDrugs(trimmed);
    if (!mounted) return;
    setState(() {
      _remoteIcd = icdRes.data;
      _remoteDrugs = drugRes.data;
      _connectionStatus =
          icdRes.connectionStatus == 'Online API' || drugRes.connectionStatus == 'Online API'
              ? 'Online API'
              : 'Cache Offline';
      _loadingRemote = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final state = context.watch<AppState>();
    final qLower = _query.toLowerCase();

    final matchedDiseases = _query.isEmpty
        ? state.diseases.take(4).toList()
        : state.diseases.where((d) {
            return d.commonNameId.toLowerCase().contains(qLower) ||
                d.medicalName.toLowerCase().contains(qLower) ||
                d.icd11Code.toLowerCase().contains(qLower) ||
                d.symptoms.any((s) => s.toLowerCase().contains(qLower));
          }).toList();

    final matchedDrugs = _query.isEmpty
        ? state.drugs.take(4).toList()
        : state.drugs.where((dr) {
            return dr.genericName.toLowerCase().contains(qLower) ||
                dr.activeIngredient.toLowerCase().contains(qLower) ||
                dr.indonesianBrands.any((b) => b.toLowerCase().contains(qLower));
          }).toList();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Medipedia ID', style: TextStyle(fontWeight: FontWeight.w800)),
        actions: [
          IconButton(
            tooltip: 'Pengaturan & Impor JSON',
            icon: const Icon(Icons.settings_outlined),
            onPressed: () => Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => const SettingsScreen()),
            ),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          TextField(
            controller: _searchCtrl,
            textInputAction: TextInputAction.search,
            onSubmitted: _runGlobalSearch,
            decoration: InputDecoration(
              hintText: 'Cari penyakit, kode ICD-11, gejala, obat, atau merek...',
              prefixIcon: const Icon(Icons.search),
              suffixIcon: _query.isNotEmpty
                  ? IconButton(
                      icon: const Icon(Icons.clear),
                      onPressed: () {
                        _searchCtrl.clear();
                        _runGlobalSearch('');
                      },
                    )
                  : null,
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
            ),
          ),
          if (_query.isNotEmpty) ...[
            const SizedBox(height: 8),
            Row(
              children: [
                Icon(
                  _connectionStatus == 'Online API' ? Icons.cloud_done : Icons.offline_pin,
                  size: 16,
                  color: Theme.of(context).colorScheme.primary,
                ),
                const SizedBox(width: 6),
                Text(
                  'Status: $_connectionStatus',
                  style: Theme.of(context).textTheme.labelMedium,
                ),
                if (_loadingRemote) ...[
                  const SizedBox(width: 10),
                  const SizedBox(width: 14, height: 14, child: CircularProgressIndicator(strokeWidth: 2)),
                ]
              ],
            ),
          ],
          const SizedBox(height: 16),
          Card(
            child: ListTile(
              leading: Icon(Icons.fact_check_outlined, color: Theme.of(context).colorScheme.primary),
              title: const Text('Filter Gejala Awal', style: TextStyle(fontWeight: FontWeight.w700)),
              subtitle: const Text('Centang keluhan untuk melihat referensi penyakit (bukan diagnosis pasti)'),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => Navigator.push(
                context,
                MaterialPageRoute(builder: (_) => const SymptomFilterScreen()),
              ),
            ),
          ),
          const SizedBox(height: 18),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                _query.isEmpty ? 'Referensi Penyakit Populer' : 'Hasil Penyakit (${matchedDiseases.length})',
                style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
              ),
              TextButton(
                onPressed: () => widget.onNavigateTab(1),
                child: const Text('26 Bab + V & X'),
              ),
            ],
          ),
          ...matchedDiseases.map(
            (d) => Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                title: Text(d.commonNameId, style: const TextStyle(fontWeight: FontWeight.w600)),
                subtitle: Text('ICD-11 ${d.icd11Code} · ${d.medicalName}'),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => DiseaseDetailScreen(disease: d)),
                ),
              ),
            ),
          ),
          if (_remoteIcd.isNotEmpty) ...[
            const SizedBox(height: 10),
            Text('Hasil Tambahan WHO ICD-11 ($_connectionStatus)',
                style: Theme.of(context).textTheme.labelLarge),
            ..._remoteIcd.take(4).map(
                  (item) => Card(
                    margin: const EdgeInsets.only(top: 6),
                    child: ListTile(
                      title: Text(item['title']?.toString() ?? '-'),
                      subtitle: Text('Kode ICD-11: ${item['icd11Code'] ?? '-'}'),
                    ),
                  ),
                ),
          ],
          const SizedBox(height: 18),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                _query.isEmpty ? 'Referensi Obat Indonesia' : 'Hasil Obat (${matchedDrugs.length})',
                style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
              ),
              TextButton(
                onPressed: () => widget.onNavigateTab(2),
                child: const Text('Semua Obat'),
              ),
            ],
          ),
          ...matchedDrugs.map(
            (dr) => Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                title: Text(dr.genericName, style: const TextStyle(fontWeight: FontWeight.w600)),
                subtitle: Padding(
                  padding: const EdgeInsets.only(top: 4),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Merek: ${dr.indonesianBrands.join(', ')}'),
                      const SizedBox(height: 6),
                      DrugClassBadge(drugClass: dr.drugClass),
                    ],
                  ),
                ),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => DrugDetailScreen(drug: dr)),
                ),
              ),
            ),
          ),
          if (_remoteDrugs.isNotEmpty) ...[
            const SizedBox(height: 10),
            Text('Hasil Label openFDA ($_connectionStatus)',
                style: Theme.of(context).textTheme.labelLarge),
            ..._remoteDrugs.take(3).map(
                  (item) => Card(
                    margin: const EdgeInsets.only(top: 6),
                    child: ListTile(
                      title: Text(item['genericName']?.toString() ?? '-'),
                      subtitle: Text(item['indications']?.toString() ?? 'Informasi tersedia pada openFDA'),
                    ),
                  ),
                ),
          ],
        ],
      ),
    );
  }
}
