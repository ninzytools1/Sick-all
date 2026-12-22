import 'package:flutter/material.dart';

class AttributionScreen extends StatelessWidget {
  const AttributionScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Atribusi Sumber Resmi')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: const [
          Card(
            child: Padding(
              padding: EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('1. WHO ICD-11 (Rilis 2026-01)', style: TextStyle(fontWeight: FontWeight.w800)),
                  SizedBox(height: 6),
                  Text(
                    'Klasifikasi penyakit internasional beserta 26 bab utama dan bagian tambahan V & X mengacu pada WHO International Classification of Diseases 11th Revision (ICD-11) di bawah lisensi Creative Commons Attribution-NoDerivatives 3.0 IGO (CC BY-ND 3.0 IGO).',
                  ),
                ],
              ),
            ),
          ),
          SizedBox(height: 10),
          Card(
            child: Padding(
              padding: EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('2. openFDA Drug Label API', style: TextStyle(fontWeight: FontWeight.w800)),
                  SizedBox(height: 6),
                  Text(
                    'Data indikasi klinis, peringatan, kontraindikasi, boxed warning, dan teks interaksi obat global diambil dari openFDA (https://api.fda.gov/drug/label.json). Data bersifat referensi edukatif dan tidak dimaksudkan untuk pengambilan keputusan klinis tunggal.',
                  ),
                ],
              ),
            ),
          ),
          SizedBox(height: 10),
          Card(
            child: Padding(
              padding: EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('3. Pemetaan Obat Lokal Indonesia (BPOM / KFA SATUSEHAT)',
                      style: TextStyle(fontWeight: FontWeight.w800)),
                  SizedBox(height: 6),
                  Text(
                    'Kolom kode referensi KFA SATUSEHAT Kemenkes RI, nomor registrasi BPOM, merek dagang umum Indonesia, dan penggolongan obat disediakan untuk pemetaan lokal dan dapat diperluas melalui fitur Impor JSON.',
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
