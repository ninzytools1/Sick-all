import 'dart:convert';

class IcdChapter {
  final String code;
  final String titleId;
  final String titleEn;
  final String descriptionId;
  final List<String> subcategories;
  final String whoUri;

  IcdChapter({
    required this.code,
    required this.titleId,
    required this.titleEn,
    required this.descriptionId,
    required this.subcategories,
    required this.whoUri,
  });

  factory IcdChapter.fromJson(Map<String, dynamic> json) {
    final subs = json['subcategories'];
    return IcdChapter(
      code: json['code']?.toString() ?? '',
      titleId: json['titleId']?.toString() ?? '',
      titleEn: json['titleEn']?.toString() ?? '',
      descriptionId: json['descriptionId']?.toString() ?? '',
      subcategories: subs is List
          ? subs.map((e) => e.toString()).toList()
          : (subs is String && subs.isNotEmpty
              ? (jsonDecode(subs) as List).map((e) => e.toString()).toList()
              : []),
      whoUri: json['whoUri']?.toString() ?? '',
    );
  }

  Map<String, dynamic> toDbMap() => {
        'code': code,
        'title_id': titleId,
        'title_en': titleEn,
        'description_id': descriptionId,
        'subcategories_json': jsonEncode(subcategories),
        'who_uri': whoUri,
      };
}

class DiseaseModel {
  final String id;
  final String icd11Code;
  final String chapterCode;
  final String subcategory;
  final String commonNameId;
  final String medicalName;
  final String summaryId;
  final String summaryEn;
  final List<String> symptoms;
  final List<String> redFlags;
  final List<String> causesRiskFactors;
  final List<String> homeCarePrevention;
  final List<String> relatedDrugIds;
  final String sumberReferensi;
  final String tanggalPembaruan;
  final String statusVerifikasi;

  DiseaseModel({
    required this.id,
    required this.icd11Code,
    required this.chapterCode,
    required this.subcategory,
    required this.commonNameId,
    required this.medicalName,
    required this.summaryId,
    required this.summaryEn,
    required this.symptoms,
    required this.redFlags,
    required this.causesRiskFactors,
    required this.homeCarePrevention,
    required this.relatedDrugIds,
    required this.sumberReferensi,
    required this.tanggalPembaruan,
    required this.statusVerifikasi,
  });

  factory DiseaseModel.fromJson(Map<String, dynamic> json) {
    List<String> decodeList(dynamic val) {
      if (val is List) return val.map((e) => e.toString()).toList();
      if (val is String && val.isNotEmpty) {
        return (jsonDecode(val) as List).map((e) => e.toString()).toList();
      }
      return [];
    }

    return DiseaseModel(
      id: json['id']?.toString() ?? '',
      icd11Code: json['icd11Code']?.toString() ?? json['icd11_code']?.toString() ?? '',
      chapterCode: json['chapterCode']?.toString() ?? json['chapter_code']?.toString() ?? '',
      subcategory: json['subcategory']?.toString() ?? '',
      commonNameId: json['commonNameId']?.toString() ?? json['common_name_id']?.toString() ?? '',
      medicalName: json['medicalName']?.toString() ?? json['medical_name']?.toString() ?? '',
      summaryId: json['summaryId']?.toString() ?? json['summary_id']?.toString() ?? '',
      summaryEn: json['summaryEn']?.toString() ?? json['summary_en']?.toString() ?? '',
      symptoms: decodeList(json['symptoms']),
      redFlags: decodeList(json['redFlags'] ?? json['red_flags_json']),
      causesRiskFactors: decodeList(json['causesRiskFactors'] ?? json['causes_json']),
      homeCarePrevention: decodeList(json['homeCarePrevention'] ?? json['home_care_json']),
      relatedDrugIds: decodeList(json['relatedDrugIds']),
      sumberReferensi: json['sumber_referensi']?.toString() ?? 'WHO ICD-11',
      tanggalPembaruan: json['tanggal_pembaruan']?.toString() ?? '',
      statusVerifikasi: json['status_verifikasi']?.toString() ?? 'perlu_tinjauan_medis',
    );
  }
}

class DrugModel {
  final String id;
  final String genericName;
  final String activeIngredient;
  final List<String> indonesianBrands;
  final String drugClass;
  final String kfaCode;
  final String bpomRegNo;
  final String indicationsId;
  final String mechanismId;
  final List<String> dosageForms;
  final String usageReference;
  final List<String> commonSideEffects;
  final List<String> seriousSideEffects;
  final String? boxedWarning;
  final List<String> contraindications;
  final Map<String, String> specialPopulations;
  final String sumberReferensi;
  final String tanggalPembaruan;
  final String statusVerifikasi;

  DrugModel({
    required this.id,
    required this.genericName,
    required this.activeIngredient,
    required this.indonesianBrands,
    required this.drugClass,
    required this.kfaCode,
    required this.bpomRegNo,
    required this.indicationsId,
    required this.mechanismId,
    required this.dosageForms,
    required this.usageReference,
    required this.commonSideEffects,
    required this.seriousSideEffects,
    this.boxedWarning,
    required this.contraindications,
    required this.specialPopulations,
    required this.sumberReferensi,
    required this.tanggalPembaruan,
    required this.statusVerifikasi,
  });

  factory DrugModel.fromJson(Map<String, dynamic> json) {
    List<String> decodeList(dynamic val) {
      if (val is List) return val.map((e) => e.toString()).toList();
      if (val is String && val.isNotEmpty) {
        return (jsonDecode(val) as List).map((e) => e.toString()).toList();
      }
      return [];
    }

    Map<String, String> decodeMap(dynamic val) {
      if (val is Map) {
        return val.map((k, v) => MapEntry(k.toString(), v.toString()));
      }
      if (val is String && val.isNotEmpty) {
        final decoded = jsonDecode(val) as Map<String, dynamic>;
        return decoded.map((k, v) => MapEntry(k, v.toString()));
      }
      return {};
    }

    return DrugModel(
      id: json['id']?.toString() ?? '',
      genericName: json['genericName']?.toString() ?? json['generic_name']?.toString() ?? '',
      activeIngredient:
          json['activeIngredient']?.toString() ?? json['active_ingredient']?.toString() ?? '',
      indonesianBrands: decodeList(json['indonesianBrands'] ?? json['brands_json']),
      drugClass: json['drugClass']?.toString() ?? json['drug_class']?.toString() ?? 'obat_keras',
      kfaCode: json['kfaCode']?.toString() ?? json['kfa_code']?.toString() ?? '',
      bpomRegNo: json['bpomRegNo']?.toString() ?? json['bpom_reg_no']?.toString() ?? '',
      indicationsId: json['indicationsId']?.toString() ?? json['indications_id']?.toString() ?? '',
      mechanismId: json['mechanismId']?.toString() ?? json['mechanism_id']?.toString() ?? '',
      dosageForms: decodeList(json['dosageForms'] ?? json['dosage_forms_json']),
      usageReference:
          json['usageReference']?.toString() ??
          json['usage_reference']?.toString() ??
          'Sesuai resep dokter / aturan pakai pada kemasan resmi',
      commonSideEffects:
          decodeList(json['commonSideEffects'] ?? json['common_side_effects_json']),
      seriousSideEffects:
          decodeList(json['seriousSideEffects'] ?? json['serious_side_effects_json']),
      boxedWarning: json['boxedWarning']?.toString() ?? json['boxed_warning']?.toString(),
      contraindications: decodeList(json['contraindications'] ?? json['contraindications_json']),
      specialPopulations:
          decodeMap(json['specialPopulations'] ?? json['special_populations_json']),
      sumberReferensi: json['sumber_referensi']?.toString() ?? 'openFDA / BPOM',
      tanggalPembaruan: json['tanggal_pembaruan']?.toString() ?? '',
      statusVerifikasi: json['status_verifikasi']?.toString() ?? 'perlu_tinjauan_medis',
    );
  }
}

class DrugInteractionResult {
  final String drugA;
  final String drugB;
  final String severity;
  final String summaryId;
  final String mechanismId;
  final String recommendationId;
  final String source;
  final String? rawSnippet;

  DrugInteractionResult({
    required this.drugA,
    required this.drugB,
    required this.severity,
    required this.summaryId,
    required this.mechanismId,
    required this.recommendationId,
    required this.source,
    this.rawSnippet,
  });
}

class BookmarkModel {
  final String id;
  final String type;
  final String title;
  final String subtitle;
  final String savedAt;

  BookmarkModel({
    required this.id,
    required this.type,
    required this.title,
    required this.subtitle,
    required this.savedAt,
  });
}

class SearchHistoryModel {
  final int id;
  final String query;
  final String scope;
  final String searchedAt;

  SearchHistoryModel({
    required this.id,
    required this.query,
    required this.scope,
    required this.searchedAt,
  });
}
