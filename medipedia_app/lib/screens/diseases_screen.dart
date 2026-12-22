import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/app_state.dart';
import 'disease_detail_screen.dart';

class DiseasesScreen extends StatefulWidget {
  const DiseasesScreen({super.key});

  @override
  State<DiseasesScreen> createState() => _DiseasesScreenState();
}

class _DiseasesScreenState extends State<DiseasesScreen> {
  String _selectedChapter = 'ALL';
  String _search = '';

  @override
  Widget build(BuildContext context) {
    final state = context.watch<AppState>();
    final filtered = state.diseases.where((d) {
      if (_selectedChapter != 'ALL' && d.chapterCode != _selectedChapter) return false;
      if (_search.isEmpty) return true;
      final q = _search.toLowerCase();
      return d.commonNameId.toLowerCase().contains(q) ||
          d.medicalName.toLowerCase().contains(q) ||
          d.icd11Code.toLowerCase().contains(q);
    }).toList();

    return Scaffold(
      appBar: AppBar(title: const Text('Katalog Penyakit WHO ICD-11')),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
            child: TextField(
              onChanged: (v) => setState(() => _search = v.trim()),
              decoration: InputDecoration(
                hintText: 'Filter penyakit atau kode ICD-11...',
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
              children: [
                Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: ChoiceChip(
                    label: const Text('Semua Bab'),
                    selected: _selectedChapter == 'ALL',
                    onSelected: (_) => setState(() => _selectedChapter = 'ALL'),
                  ),
                ),
                ...state.chapters.map(
                  (c) => Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: ChoiceChip(
                      label: Text('${c.code} · ${c.titleId.split(' ').take(3).join(' ')}'),
                      selected: _selectedChapter == c.code,
                      onSelected: (_) => setState(() => _selectedChapter = c.code),
                    ),
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(16),
              children: [
                if (_selectedChapter == 'ALL' && _search.isEmpty) ...[
                  Text(
                    '26 Bab Resmi + Bagian Tambahan V & X (ICD-11 2026-01)',
                    style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700),
                  ),
                  const SizedBox(height: 8),
                  ...state.chapters.map(
                    (c) => Card(
                      margin: const EdgeInsets.only(bottom: 8),
                      child: ListTile(
                        leading: CircleAvatar(
                          backgroundColor: Theme.of(context).colorScheme.primaryContainer,
                          child: Text(
                            c.code,
                            style: TextStyle(
                              fontWeight: FontWeight.w700,
                              color: Theme.of(context).colorScheme.primary,
                              fontSize: 12,
                            ),
                          ),
                        ),
                        title: Text(c.titleId, style: const TextStyle(fontWeight: FontWeight.w600)),
                        subtitle: Text(c.titleEn),
                        onTap: () => setState(() => _selectedChapter = c.code),
                      ),
                    ),
                  ),
                  const Divider(height: 24),
                ],
                Text(
                  'Daftar Penyakit (${filtered.length})',
                  style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 8),
                if (filtered.isEmpty)
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 24),
                    child: Center(
                      child: Text('Belum ada entri penyakit lokal pada bab ini. Gunakan Pencarian Global atau impor JSON.'),
                    ),
                  ),
                ...filtered.map(
                  (d) => Card(
                    margin: const EdgeInsets.only(bottom: 8),
                    child: ListTile(
                      title: Text(d.commonNameId, style: const TextStyle(fontWeight: FontWeight.w700)),
                      subtitle: Text('ICD-11: ${d.icd11Code} · Bab ${d.chapterCode} · ${d.subcategory}'),
                      trailing: const Icon(Icons.chevron_right),
                      onTap: () => Navigator.push(
                        context,
                        MaterialPageRoute(builder: (_) => DiseaseDetailScreen(disease: d)),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
