import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/app_state.dart';
import '../widgets/drug_class_badge.dart';
import 'drug_detail_screen.dart';

class DrugsScreen extends StatefulWidget {
  const DrugsScreen({super.key});

  @override
  State<DrugsScreen> createState() => _DrugsScreenState();
}

class _DrugsScreenState extends State<DrugsScreen> {
  String _classFilter = 'ALL';
  String _query = '';

  @override
  Widget build(BuildContext context) {
    final state = context.watch<AppState>();
    final filtered = state.drugs.where((dr) {
      if (_classFilter != 'ALL' && dr.drugClass != _classFilter) return false;
      if (_query.isEmpty) return true;
      final q = _query.toLowerCase();
      return dr.genericName.toLowerCase().contains(q) ||
          dr.activeIngredient.toLowerCase().contains(q) ||
          dr.kfaCode.toLowerCase().contains(q) ||
          dr.indonesianBrands.any((b) => b.toLowerCase().contains(q));
    }).toList();

    final filters = [
      ('ALL', 'Semua'),
      ('obat_bebas', 'Obat Bebas'),
      ('obat_bebas_terbatas', 'Bebas Terbatas'),
      ('obat_keras', 'Obat Keras'),
      ('herbal_suplemen', 'Herbal/Suplemen'),
    ];

    return Scaffold(
      appBar: AppBar(title: const Text('Katalog Obat Indonesia & Global')),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
            child: TextField(
              onChanged: (v) => setState(() => _query = v.trim()),
              decoration: InputDecoration(
                hintText: 'Cari nama generik, zat aktif, merek, atau KFA...',
                prefixIcon: const Icon(Icons.search),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                isDense: true,
              ),
            ),
          ),
          SizedBox(
            height: 44,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              children: filters
                  .map(
                    (f) => Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: ChoiceChip(
                        label: Text(f.$2),
                        selected: _classFilter == f.$1,
                        onSelected: (_) => setState(() => _classFilter = f.$1),
                      ),
                    ),
                  )
                  .toList(),
            ),
          ),
          Expanded(
            child: ListView.builder(
              padding: const EdgeInsets.all(16),
              itemCount: filtered.length,
              itemBuilder: (_, idx) {
                final dr = filtered[idx];
                return Card(
                  margin: const EdgeInsets.only(bottom: 10),
                  child: ListTile(
                    title: Text(dr.genericName, style: const TextStyle(fontWeight: FontWeight.w700)),
                    subtitle: Padding(
                      padding: const EdgeInsets.only(top: 4),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Merek ID: ${dr.indonesianBrands.join(', ')}'),
                          Text('${dr.kfaCode} · BPOM ${dr.bpomRegNo}'),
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
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}
