import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/models.dart';
import '../providers/app_state.dart';

class InteractionCheckerScreen extends StatefulWidget {
  const InteractionCheckerScreen({super.key});

  @override
  State<InteractionCheckerScreen> createState() => _InteractionCheckerScreenState();
}

class _InteractionCheckerScreenState extends State<InteractionCheckerScreen> {
  final Set<String> _selectedIds = {};
  List<DrugInteractionResult> _results = [];
  String _status = 'Siap memeriksa';
  bool _loading = false;

  Future<void> _checkNow() async {
    final state = context.read<AppState>();
    final selected = state.drugs.where((d) => _selectedIds.contains(d.id)).toList();
    if (selected.length < 2) return;

    setState(() => _loading = true);
    final res = await state.apiService.checkInteractions(selected);
    if (!mounted) return;
    setState(() {
      _results = res.data;
      _status = res.connectionStatus;
      _loading = false;
    });
  }

  Color _severityColor(String severity) {
    switch (severity) {
      case 'Berat':
        return const Color(0xFFDC2626);
      case 'Sedang':
        return const Color(0xFFD97706);
      case 'Ringan':
        return const Color(0xFF0284C7);
      default:
        return const Color(0xFF64748B);
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = context.watch<AppState>();
    return Scaffold(
      appBar: AppBar(title: const Text('Cek Interaksi Obat')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          const Text('Pilih minimal 2 obat untuk mencocokkan potensi interaksi dari tabel lokal SQLite & label openFDA:'),
          const SizedBox(height: 10),
          Wrap(
            spacing: 8,
            runSpacing: 6,
            children: state.drugs.map((dr) {
              final selected = _selectedIds.contains(dr.id);
              return FilterChip(
                label: Text(dr.genericName.split(' (').first),
                selected: selected,
                onSelected: (val) {
                  setState(() {
                    if (val) {
                      _selectedIds.add(dr.id);
                    } else {
                      _selectedIds.remove(dr.id);
                    }
                  });
                },
              );
            }).toList(),
          ),
          const SizedBox(height: 16),
          SizedBox(
            height: 48,
            child: FilledButton.icon(
              onPressed: _selectedIds.length >= 2 && !_loading ? _checkNow : null,
              icon: _loading
                  ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2))
                  : const Icon(Icons.compare_arrows),
              label: Text('Cek Interaksi (${_selectedIds.length} obat)'),
            ),
          ),
          const SizedBox(height: 14),
          Text('Status: $_status', style: Theme.of(context).textTheme.labelMedium),
          const SizedBox(height: 10),
          if (_results.isEmpty && _selectedIds.length >= 2 && !_loading)
            const Card(
              child: Padding(
                padding: EdgeInsets.all(16),
                child: Text('Tidak ditemukan interaksi tercatat di database lokal maupun openFDA. Tetap konsultasikan dengan apoteker.'),
              ),
            ),
          ..._results.map((r) {
            final color = _severityColor(r.severity);
            return Card(
              margin: const EdgeInsets.only(bottom: 10),
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: Text(
                            '${r.drugA} + ${r.drugB}',
                            style: const TextStyle(fontWeight: FontWeight.w700),
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                          decoration: BoxDecoration(
                            color: color.withOpacity(0.12),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            r.severity,
                            style: TextStyle(color: color, fontWeight: FontWeight.w700, fontSize: 12),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Text(r.summaryId),
                    const SizedBox(height: 6),
                    Text('Mekanisme: ${r.mechanismId}', style: Theme.of(context).textTheme.bodySmall),
                    const SizedBox(height: 6),
                    Text('Saran: ${r.recommendationId}', style: const TextStyle(fontWeight: FontWeight.w600)),
                  ],
                ),
              ),
            );
          }),
        ],
      ),
    );
  }
}
