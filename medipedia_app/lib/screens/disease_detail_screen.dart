import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/models.dart';
import '../providers/app_state.dart';
import '../widgets/medical_footer.dart';
import 'drug_detail_screen.dart';

class DiseaseDetailScreen extends StatelessWidget {
  final DiseaseModel disease;

  const DiseaseDetailScreen({super.key, required this.disease});

  @override
  Widget build(BuildContext context) {
    final state = context.watch<AppState>();
    final saved = state.isBookmarked(disease.id, 'disease');
    final relatedDrugs = state.drugs.where((dr) => disease.relatedDrugIds.contains(dr.id)).toList();

    return Scaffold(
      appBar: AppBar(
        title: Text(disease.icd11Code),
        actions: [
          IconButton(
            tooltip: saved ? 'Hapus dari Tersimpan' : 'Simpan Penyakit',
            icon: Icon(saved ? Icons.bookmark : Icons.bookmark_border),
            onPressed: () => state.toggleBookmark(
              id: disease.id,
              type: 'disease',
              title: disease.commonNameId,
              subtitle: 'ICD-11 ${disease.icd11Code} · ${disease.medicalName}',
            ),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(
            'ICD-11 ${disease.icd11Code} · Bab ${disease.chapterCode} · ${disease.subcategory}',
            style: Theme.of(context).textTheme.labelMedium,
          ),
          const SizedBox(height: 6),
          Text(
            disease.commonNameId,
            style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800),
          ),
          Text(
            disease.medicalName,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(fontStyle: FontStyle.italic),
          ),
          const SizedBox(height: 16),
          Text(disease.summaryId, style: const TextStyle(height: 1.55)),
          const SizedBox(height: 18),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: const Color(0xFFFEF2F2),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: const Color(0xFFFCA5A5)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Row(
                  children: [
                    Icon(Icons.warning_amber_rounded, color: Color(0xFFDC2626)),
                    SizedBox(width: 8),
                    Text(
                      'Tanda Bahaya — Segera ke Dokter / IGD',
                      style: TextStyle(color: Color(0xFF991B1B), fontWeight: FontWeight.w800),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                ...disease.redFlags.map(
                  (rf) => Padding(
                    padding: const EdgeInsets.only(bottom: 4),
                    child: Text('• $rf', style: const TextStyle(color: Color(0xFF7F1D1D))),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
          Text('Gejala Umum', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
          const SizedBox(height: 6),
          ...disease.symptoms.map((s) => Text('• $s')),
          const SizedBox(height: 16),
          Text('Penyebab & Faktor Risiko', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
          const SizedBox(height: 6),
          ...disease.causesRiskFactors.map((c) => Text('• $c')),
          const SizedBox(height: 16),
          Text('Penanganan Awal di Rumah & Pencegahan', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
          const SizedBox(height: 6),
          ...disease.homeCarePrevention.map((h) => Text('• $h')),
          const SizedBox(height: 18),
          Text('Obat / Terapi Terkait', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
          const SizedBox(height: 8),
          ...relatedDrugs.map(
            (dr) => Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                title: Text(dr.genericName, style: const TextStyle(fontWeight: FontWeight.w600)),
                subtitle: Text('Merek: ${dr.indonesianBrands.join(', ')}'),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => DrugDetailScreen(drug: dr)),
                ),
              ),
            ),
          ),
          MedicalFooter(
            sumberReferensi: disease.sumberReferensi,
            tanggalPembaruan: disease.tanggalPembaruan,
            statusVerifikasi: disease.statusVerifikasi,
          ),
        ],
      ),
    );
  }
}
