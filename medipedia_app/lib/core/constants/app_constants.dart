class AppConstants {
  static const String appName = 'Medipedia ID';
  static const String defaultProxyUrl = String.fromEnvironment(
    'MEDIPEDIA_API_URL',
    defaultValue: '',
  );

  static const String medicalDisclaimerTitle = 'Pernyataan Medis & Batasan Referensi';
  static const String medicalDisclaimerBody =
      'Medipedia ID adalah aplikasi ensiklopedia edukasi dan referensi medis. '
      'Informasi penyakit, gejala, dan obat di dalam aplikasi ini BUKAN pengganti diagnosis dokter, '
      'pemeriksaan fisik klinis, maupun konsultasi apoteker.\n\n'
      'Selalu baca kemasan resmi BPOM, patuhi resep dokter, dan segera kunjungi IGD/fasilitas '
      'kesehatan terdekat apabila muncul tanda bahaya medis.';

  static const String shortFooterNote =
      'Hanya untuk edukasi & referensi. Bukan pengganti diagnosis dokter atau konsultasi apoteker.';
}
