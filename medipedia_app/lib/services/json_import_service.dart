import 'dart:convert';
import 'dart:io';
import 'package:file_picker/file_picker.dart';
import '../data/database_helper.dart';

class JsonImportReport {
  final bool success;
  final String message;

  JsonImportReport({required this.success, required this.message});
}

class JsonImportService {
  static Future<JsonImportReport> pickAndImportJson() async {
    final result = await FilePicker.platform.pickFiles(
      type: FileType.custom,
      allowedExtensions: ['json'],
    );
    if (result == null || result.files.single.path == null) {
      return JsonImportReport(success: false, message: 'Pemilihan file dibatalkan.');
    }

    final file = File(result.files.single.path!);
    final raw = await file.readAsString();
    return validateAndImportRawJson(raw);
  }

  static Future<JsonImportReport> validateAndImportRawJson(String rawJson) async {
    dynamic decoded;
    try {
      decoded = jsonDecode(rawJson);
    } catch (_) {
      return JsonImportReport(success: false, message: 'Format JSON tidak valid.');
    }

    if (decoded is! Map<String, dynamic>) {
      return JsonImportReport(
        success: false,
        message: 'Root JSON harus berupa objek dengan field diseases, drugs, atau localMappings.',
      );
    }

    final diseases = decoded['diseases'];
    final drugs = decoded['drugs'];
    final mappings = decoded['localMappings'];

    if (diseases == null && drugs == null && mappings == null) {
      return JsonImportReport(
        success: false,
        message: 'Tidak ditemukan array diseases, drugs, atau localMappings.',
      );
    }

    if (diseases != null && diseases is! List) {
      return JsonImportReport(success: false, message: 'Field diseases harus berupa array.');
    }
    if (drugs != null && drugs is! List) {
      return JsonImportReport(success: false, message: 'Field drugs harus berupa array.');
    }
    if (mappings != null && mappings is! List) {
      return JsonImportReport(success: false, message: 'Field localMappings harus berupa array.');
    }

    await DatabaseHelper.instance.upsertStarterPayload(decoded);

    final dCount = (diseases as List?)?.length ?? 0;
    final drCount = (drugs as List?)?.length ?? 0;
    final mCount = (mappings as List?)?.length ?? 0;
    return JsonImportReport(
      success: true,
      message: 'Berhasil mengimpor $dCount penyakit, $drCount obat, dan $mCount mapping BPOM/KFA.',
    );
  }
}
