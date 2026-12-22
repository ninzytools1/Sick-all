import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/app_state.dart';
import 'disease_detail_screen.dart';

class SymptomFilterScreen extends StatefulWidget {
  const SymptomFilterScreen({super.key});

  @override
  State<SymptomFilterScreen> createState() => _SymptomFilterScreenState();
}

class _SymptomFilterScreenState extends State<SymptomFilterScreen> {
  final Set<String> _checkedSymptoms = {};

  @override
  Widget build(BuildContext context) {
    final state = context.watch<AppState>();
    final matched = state.diseases
        .map((d) {
          final hits = d.symptoms.where((s) => _checkedSymptoms.contains(s)).toList();
          return (disease: d, hits: hits);
        })
        .where((e) => e.hits.isNotEmpty)
        .toList()
      ..sort((a, b) => b.hits.length.compareTo(a.hits.length));

    return Scaffold(
      appBar: AppBar(title: const Text('Filter Gejala Awal')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: Theme.of(context).colorScheme.secondaryContainer.withOpacity(0.4),
              borderRadius: BorderRadius.circular(12),
            ),
            child: const Text(
              'Catatan Penting: Daftar ini hanya referensi edukasi berdasarkan kecocokan gejala, BUKAN alat diagnosis medis pasti.',
              style: TextStyle(fontWeight: FontWeight.w600),
            ),
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 6,
            children: state.allSymptoms.map((sym) {
              final active = _checkedSymptoms.contains(sym);
              return FilterChip(
                label: Text(sym),
                selected: active,
                onSelected: (v) => setState(() {
                  if (v) {
                    _checkedSymptoms.add(sym);
                  } else {
                    _checkedSymptoms.remove(sym);
                  }
                }),
              );
            }).toList(),
          ),
          const Divider(height: 28),
          Text(
            'Referensi Penyakit Terkait (${matched.length})',
            style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 8),
          ...matched.map(
            (m) => Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                title: Text(m.disease.commonNameId, style: const TextStyle(fontWeight: FontWeight.w700)),
                subtitle: Text('Cocok ${m.hits.length} gejala: ${m.hits.join(', ')}'),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => DiseaseDetailScreen(disease: m.disease)),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
