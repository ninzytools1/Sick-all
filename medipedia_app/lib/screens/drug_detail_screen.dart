import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/models.dart';
import '../providers/app_state.dart';
import '../widgets/drug_class_badge.dart';
import '../widgets/medical_footer.dart';

class DrugDetailScreen extends StatelessWidget {
  final DrugModel drug;

  const DrugDetailScreen({super.key, required this.drug});

  @override
  Widget build(BuildContext context) {
    final state = context.watch<AppState>();
    final saved = state.isBookmarked(drug.id, 'drug');

    return Scaffold(
      appBar: AppBar(
        title: Text(drug.activeIngredient),
        actions: [
          IconButton(
            tooltip: saved ? 'Hapus dari Tersimpan' : 'Simpan Obat',
            icon: Icon(saved ? Icons.bookmark : Icons.bookmark_border),
            onPressed: () => state.toggleBookmark(
              id: drug.id,
              type: 'drug',
              title: drug.genericName,
              subtitle: '${drug.kfaCode} · ${drug.indonesianBrands.join(', ')}',
            ),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          DrugClassBadge(drugClass: drug.drugClass),
          const SizedBox(height: 10),
          Text(
            drug.genericName,
            style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800),
          ),
          Text('Zat Aktif: ${drug.activeIngredient} · ${drug.kfaCode} · BPOM ${drug.bpomRegNo}'),
          const SizedBox(height: 6),
          Text('Merek Dagang Indonesia: ${drug.indonesianBrands.join(', ')}'),
          if (drug.boxedWarning != null && drug.boxedWarning!.isNotEmpty) ...[
            const SizedBox(height: 16),
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: const Color(0xFFFEF2F2),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: const Color(0xFFDC2626), width: 1.5),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'PERINGATAN KOTAK HITAM (BOXED WARNING)',
                    style: TextStyle(color: Color(0xFF991B1B), fontWeight: FontWeight.w800),
                  ),
                  const SizedBox(height: 6),
                  Text(drug.boxedWarning!, style: const TextStyle(color: Color(0xFF7F1D1D))),
                ],
              ),
            ),
          ],
          const SizedBox(height: 16),
          Text('Indikasi & Cara Kerja', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
          const SizedBox(height: 6),
          Text(drug.indicationsId),
          const SizedBox(height: 6),
          Text('Mekanisme: ${drug.mechanismId}'),
          const SizedBox(height: 14),
          Text('Bentuk Sediaan & Aturan Pakai', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
          const SizedBox(height: 6),
          Text('Sediaan: ${drug.dosageForms.join(', ')}'),
          const SizedBox(height: 4),
          Text(drug.usageReference, style: const TextStyle(fontWeight: FontWeight.w600)),
          const SizedBox(height: 14),
          Text('Efek Samping Umum & Serius', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
          const SizedBox(height: 6),
          ...drug.commonSideEffects.map((e) => Text('• Umum: $e')),
          ...drug.seriousSideEffects.map((e) => Text('• Serius: $e', style: const TextStyle(color: Color(0xFFDC2626)))),
          const SizedBox(height: 14),
          Text('Kontraindikasi', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
          const SizedBox(height: 6),
          ...drug.contraindications.map((c) => Text('• $c')),
          const SizedBox(height: 14),
          Text('Peringatan Populasi Khusus', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
          const SizedBox(height: 6),
          Text('• Ibu Hamil: ${drug.specialPopulations['ibuHamil'] ?? '-'}'),
          Text('• Ibu Menyusui: ${drug.specialPopulations['ibuMenyusui'] ?? '-'}'),
          Text('• Anak-anak: ${drug.specialPopulations['anakAnak'] ?? '-'}'),
          Text('• Lansia: ${drug.specialPopulations['lansia'] ?? '-'}'),
          Text('• Ginjal & Hati: ${drug.specialPopulations['ginjalHati'] ?? '-'}'),
          MedicalFooter(
            sumberReferensi: drug.sumberReferensi,
            tanggalPembaruan: drug.tanggalPembaruan,
            statusVerifikasi: drug.statusVerifikasi,
          ),
        ],
      ),
    );
  }
}
