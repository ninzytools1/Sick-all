import 'package:flutter/material.dart';
import '../core/constants/app_constants.dart';

class MedicalFooter extends StatelessWidget {
  final String sumberReferensi;
  final String tanggalPembaruan;
  final String statusVerifikasi;

  const MedicalFooter({
    super.key,
    required this.sumberReferensi,
    required this.tanggalPembaruan,
    required this.statusVerifikasi,
  });

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    return Container(
      margin: const EdgeInsets.only(top: 20),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: colorScheme.surfaceContainerHighest.withOpacity(0.45),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: colorScheme.outlineVariant),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Sumber: $sumberReferensi',
            style: Theme.of(context).textTheme.bodySmall,
          ),
          const SizedBox(height: 4),
          Text(
            'Pembaruan: $tanggalPembaruan · Status: $statusVerifikasi',
            style: Theme.of(context).textTheme.bodySmall,
          ),
          const Divider(height: 16),
          Text(
            AppConstants.shortFooterNote,
            style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  fontWeight: FontWeight.w600,
                ),
          ),
        ],
      ),
    );
  }
}
