import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/app_state.dart';
import 'disease_detail_screen.dart';
import 'drug_detail_screen.dart';
import 'settings_screen.dart';

class SavedScreen extends StatelessWidget {
  const SavedScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final state = context.watch<AppState>();
    return Scaffold(
      appBar: AppBar(
        title: const Text('Tersimpan & Riwayat'),
        actions: [
          IconButton(
            tooltip: 'Pengaturan',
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
          Text(
            'Favorit / Bookmark (${state.bookmarks.length})',
            style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 8),
          if (state.bookmarks.isEmpty)
            const Card(
              child: Padding(
                padding: EdgeInsets.all(16),
                child: Text('Belum ada penyakit atau obat yang disimpan.'),
              ),
            ),
          ...state.bookmarks.map(
            (b) => Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                leading: Icon(b.type == 'disease' ? Icons.medical_information : Icons.medication),
                title: Text(b.title, style: const TextStyle(fontWeight: FontWeight.w600)),
                subtitle: Text(b.subtitle),
                trailing: IconButton(
                  icon: const Icon(Icons.delete_outline),
                  onPressed: () => state.toggleBookmark(
                    id: b.id,
                    type: b.type,
                    title: b.title,
                    subtitle: b.subtitle,
                  ),
                ),
                onTap: () {
                  if (b.type == 'disease') {
                    final dis = state.diseases.where((e) => e.id == b.id).firstOrNull;
                    if (dis != null) {
                      Navigator.push(
                        context,
                        MaterialPageRoute(builder: (_) => DiseaseDetailScreen(disease: dis)),
                      );
                    }
                  } else {
                    final dr = state.drugs.where((e) => e.id == b.id).firstOrNull;
                    if (dr != null) {
                      Navigator.push(
                        context,
                        MaterialPageRoute(builder: (_) => DrugDetailScreen(drug: dr)),
                      );
                    }
                  }
                },
              ),
            ),
          ),
          const SizedBox(height: 20),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Riwayat Pencarian (${state.searchHistory.length})',
                style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
              ),
              if (state.searchHistory.isNotEmpty)
                TextButton(
                  onPressed: () => state.clearHistory(),
                  child: const Text('Hapus Riwayat'),
                ),
            ],
          ),
          ...state.searchHistory.map(
            (h) => ListTile(
              dense: true,
              leading: const Icon(Icons.history, size: 18),
              title: Text(h.query),
              subtitle: Text(h.searchedAt.split('T').first),
            ),
          ),
        ],
      ),
    );
  }
}
