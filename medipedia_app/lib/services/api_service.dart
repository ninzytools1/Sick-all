import 'dart:convert';
import 'package:http/http.dart' as http;
import '../core/constants/app_constants.dart';
import '../data/database_helper.dart';
import '../models/models.dart';

class ApiResponseWrapper<T> {
  final T data;
  final String connectionStatus; // 'Online API' | 'Cache Offline'

  ApiResponseWrapper({required this.data, required this.connectionStatus});
}

class ApiService {
  String baseUrl;

  ApiService({this.baseUrl = AppConstants.defaultProxyUrl});

  bool get _hasProxy => baseUrl.trim().isNotEmpty;

  Future<ApiResponseWrapper<List<Map<String, dynamic>>>> searchIcd(
    String query, {
    String lang = 'id',
  }) async {
    final trimmed = query.trim();
    if (trimmed.isEmpty) {
      return ApiResponseWrapper(data: [], connectionStatus: 'Cache Offline');
    }
    final cacheKey = 'icd_search_${lang}_${trimmed.toLowerCase()}';

    if (_hasProxy) {
      try {
        final uri = Uri.parse(
          '$baseUrl/api/icd/search?q=${Uri.encodeQueryComponent(trimmed)}&lang=$lang',
        );
        final res = await http.get(uri).timeout(const Duration(seconds: 6));
        if (res.statusCode == 200) {
          final decoded = jsonDecode(res.body) as Map<String, dynamic>;
          await DatabaseHelper.instance.saveApiCache(cacheKey, decoded, 'WHO ICD-11 Proxy');
          final list = (decoded['results'] as List<dynamic>? ?? [])
              .map((e) => e as Map<String, dynamic>)
              .toList();
          return ApiResponseWrapper(data: list, connectionStatus: 'Online API');
        }
      } catch (_) {
        // Fallback to direct free keyless endpoint
      }
    }

    // Free keyless fallback via NLM ClinicalTables (zero API key required)
    try {
      final nlmUri = Uri.parse(
        'https://clinicaltables.nlm.nih.gov/api/icd10cm/v3/search?sf=code,name&terms=${Uri.encodeQueryComponent(trimmed)}&maxList=10',
      );
      final res = await http.get(nlmUri).timeout(const Duration(seconds: 6));
      if (res.statusCode == 200) {
        final payload = jsonDecode(res.body) as List<dynamic>;
        final rows = payload.length > 3 ? (payload[3] as List<dynamic>? ?? []) : [];
        final list = rows.map((row) {
          final cols = row as List<dynamic>;
          final code = cols.isNotEmpty ? cols[0].toString() : '-';
          final name = cols.length > 1 ? cols[1].toString() : '-';
          return <String, dynamic>{
            'id': 'nlm-$code',
            'icd11Code': '$code (ICD-10-CM Gratis)',
            'title': name,
            'language': 'en',
            'isIndonesianAvailable': false,
          };
        }).toList();
        await DatabaseHelper.instance.saveApiCache(
          cacheKey,
          {'results': list},
          'NLM ClinicalTables Gratis',
        );
        return ApiResponseWrapper(data: list, connectionStatus: 'Online API');
      }
    } catch (_) {
      // Fallback to SQLite cache
    }

    final cached = await DatabaseHelper.instance.getApiCache(cacheKey);
    if (cached != null) {
      final list = (cached['results'] as List<dynamic>? ?? [])
          .map((e) => e as Map<String, dynamic>)
          .toList();
      return ApiResponseWrapper(data: list, connectionStatus: 'Cache Offline');
    }

    return ApiResponseWrapper(data: [], connectionStatus: 'Cache Offline');
  }

  Future<ApiResponseWrapper<List<Map<String, dynamic>>>> searchDrugs(String query) async {
    final trimmed = query.trim();
    if (trimmed.isEmpty) {
      return ApiResponseWrapper(data: [], connectionStatus: 'Cache Offline');
    }
    final cacheKey = 'drug_search_${trimmed.toLowerCase()}';

    if (_hasProxy) {
      try {
        final uri = Uri.parse(
          '$baseUrl/api/drug/search?q=${Uri.encodeQueryComponent(trimmed)}',
        );
        final res = await http.get(uri).timeout(const Duration(seconds: 6));
        if (res.statusCode == 200) {
          final decoded = jsonDecode(res.body) as Map<String, dynamic>;
          await DatabaseHelper.instance.saveApiCache(cacheKey, decoded, 'openFDA Proxy');
          final list = (decoded['results'] as List<dynamic>? ?? [])
              .map((e) => e as Map<String, dynamic>)
              .toList();
          return ApiResponseWrapper(data: list, connectionStatus: 'Online API');
        }
      } catch (_) {
        // Fallback to direct keyless openFDA
      }
    }

    // Direct free keyless openFDA Drug Label API (zero API key required, 40 req/min)
    try {
      final sanitized = trimmed.replaceAll('"', '').replaceAll('\\', '');
      final expr =
          '(openfda.generic_name:"$sanitized" OR openfda.brand_name:"$sanitized" OR openfda.substance_name:"$sanitized")';
      final fdaUri = Uri.parse(
        'https://api.fda.gov/drug/label.json?search=${Uri.encodeQueryComponent(expr)}&limit=5',
      );
      final res = await http.get(fdaUri).timeout(const Duration(seconds: 6));
      if (res.statusCode == 200) {
        final decoded = jsonDecode(res.body) as Map<String, dynamic>;
        final rawResults = (decoded['results'] as List<dynamic>? ?? []);
        final mapped = rawResults.map((item) {
          final map = item as Map<String, dynamic>;
          final openfda = (map['openfda'] as Map<String, dynamic>?) ?? {};
          final genericList = (openfda['generic_name'] as List<dynamic>?) ?? [];
          final indList = (map['indications_and_usage'] as List<dynamic>?) ?? [];
          final warnList = (map['warnings'] as List<dynamic>?) ??
              (map['warnings_and_cautions'] as List<dynamic>?) ??
              [];
          final boxedList = (map['boxed_warning'] as List<dynamic>?) ?? [];
          return <String, dynamic>{
            'genericName': genericList.isNotEmpty ? genericList.first.toString() : trimmed,
            'indications': indList.isNotEmpty ? _clip(indList.first.toString(), 400) : null,
            'warnings': warnList.isNotEmpty ? _clip(warnList.first.toString(), 400) : null,
            'boxedWarning': boxedList.isNotEmpty ? _clip(boxedList.first.toString(), 400) : null,
          };
        }).toList();
        await DatabaseHelper.instance.saveApiCache(
          cacheKey,
          {'results': mapped},
          'openFDA Direct Gratis',
        );
        return ApiResponseWrapper(data: mapped, connectionStatus: 'Online API');
      }
    } catch (_) {
      // Fallback to SQLite cache
    }

    final cached = await DatabaseHelper.instance.getApiCache(cacheKey);
    if (cached != null) {
      final list = (cached['results'] as List<dynamic>? ?? [])
          .map((e) => e as Map<String, dynamic>)
          .toList();
      return ApiResponseWrapper(data: list, connectionStatus: 'Cache Offline');
    }

    return ApiResponseWrapper(data: [], connectionStatus: 'Cache Offline');
  }

  Future<ApiResponseWrapper<List<DrugInteractionResult>>> checkInteractions(
    List<DrugModel> selectedDrugs,
  ) async {
    final localMatches = await DatabaseHelper.instance.checkLocalInteractions(selectedDrugs);
    final ingredients = selectedDrugs.map((d) => d.activeIngredient).toList();
    final cacheKey = 'interactions_${ingredients.map((e) => e.toLowerCase()).join('_')}';

    if (_hasProxy) {
      try {
        final uri = Uri.parse('$baseUrl/api/drug/interactions');
        final res = await http
            .post(
              uri,
              headers: {'Content-Type': 'application/json'},
              body: jsonEncode({'ingredients': ingredients}),
            )
            .timeout(const Duration(seconds: 7));

        if (res.statusCode == 200) {
          final decoded = jsonDecode(res.body) as Map<String, dynamic>;
          await DatabaseHelper.instance.saveApiCache(cacheKey, decoded, 'openFDA Interactions');
          final apiItems = _parseApiInteractions(decoded['interactions'] as List<dynamic>? ?? []);
          return ApiResponseWrapper(
            data: _mergeInteractions(localMatches, apiItems),
            connectionStatus: 'Online API',
          );
        }
      } catch (_) {
        // Fallback to direct keyless openFDA interaction scan
      }
    }

    // Direct keyless openFDA drug_interactions matching (NO RxNav!)
    try {
      final fdaTexts = <String, String>{};
      var fetchedAny = false;
      for (final ing in ingredients.take(6)) {
        final sanitized = ing.replaceAll('"', '').replaceAll('\\', '');
        final fdaUri = Uri.parse(
          'https://api.fda.gov/drug/label.json?search=${Uri.encodeQueryComponent('openfda.generic_name:"$sanitized"')}&limit=1',
        );
        final res = await http.get(fdaUri).timeout(const Duration(seconds: 5));
        if (res.statusCode == 200) {
          final decoded = jsonDecode(res.body) as Map<String, dynamic>;
          final results = (decoded['results'] as List<dynamic>? ?? []);
          if (results.isNotEmpty) {
            final first = results.first as Map<String, dynamic>;
            final di = (first['drug_interactions'] as List<dynamic>? ?? []);
            if (di.isNotEmpty) {
              fdaTexts[ing.toLowerCase()] = di.first.toString();
              fetchedAny = true;
            }
          }
        }
      }

      if (fetchedAny) {
        final apiItems = <DrugInteractionResult>[];
        for (var i = 0; i < ingredients.length; i++) {
          for (var j = i + 1; j < ingredients.length; j++) {
            final a = ingredients[i];
            final b = ingredients[j];
            final textA = fdaTexts[a.toLowerCase()] ?? '';
            final textB = fdaTexts[b.toLowerCase()] ?? '';
            String? snippet;
            if (textA.toLowerCase().contains(b.toLowerCase())) {
              snippet = _extractSnippet(textA, b);
            } else if (textB.toLowerCase().contains(a.toLowerCase())) {
              snippet = _extractSnippet(textB, a);
            }
            if (snippet != null && snippet.isNotEmpty) {
              apiItems.add(
                DrugInteractionResult(
                  drugA: a,
                  drugB: b,
                  severity: _classifySeverity(snippet),
                  summaryId: 'Tercatat interaksi antara $a dan $b pada label resmi openFDA.',
                  mechanismId: 'Sumber langsung label openFDA (mode gratis tanpa API key).',
                  recommendationId: 'Konsultasikan kombinasi obat dengan dokter atau apoteker.',
                  source: 'openFDA Drug Label API (Gratis)',
                  rawSnippet: snippet,
                ),
              );
            }
          }
        }
        return ApiResponseWrapper(
          data: _mergeInteractions(localMatches, apiItems),
          connectionStatus: 'Online API',
        );
      }
    } catch (_) {
      // Fallback offline
    }

    return ApiResponseWrapper(data: localMatches, connectionStatus: 'Cache Offline');
  }

  Future<String?> translateToIndonesian(String text) async {
    final trimmed = text.trim();
    if (trimmed.isEmpty) return null;
    final cacheKey = 'translate_${trimmed.hashCode}';
    final cached = await DatabaseHelper.instance.getApiCache(cacheKey);
    if (cached != null && cached['translatedText'] != null) {
      return cached['translatedText'].toString();
    }

    try {
      final uri = Uri.parse(
        'https://api.mymemory.translated.net/get?q=${Uri.encodeQueryComponent(_clip(trimmed, 480))}&langpair=en|id',
      );
      final res = await http.get(uri).timeout(const Duration(seconds: 6));
      if (res.statusCode == 200) {
        final decoded = jsonDecode(res.body) as Map<String, dynamic>;
        final rd = decoded['responseData'] as Map<String, dynamic>?;
        final translated = rd?['translatedText']?.toString().trim();
        if (translated != null && translated.isNotEmpty) {
          await DatabaseHelper.instance.saveApiCache(
            cacheKey,
            {'translatedText': translated},
            'MyMemory Gratis',
          );
          return translated;
        }
      }
    } catch (_) {
      // Offline
    }
    return null;
  }

  List<DrugInteractionResult> _parseApiInteractions(List<dynamic> raw) {
    return raw.map((item) {
      final m = item as Map<String, dynamic>;
      return DrugInteractionResult(
        drugA: m['drugAName']?.toString() ?? m['drugA']?.toString() ?? '',
        drugB: m['drugBName']?.toString() ?? m['drugB']?.toString() ?? '',
        severity: m['severity']?.toString() ?? 'Tidak Diketahui',
        summaryId: m['summaryId']?.toString() ?? m['explanation']?.toString() ?? '',
        mechanismId: m['mechanismId']?.toString() ?? 'Label resmi openFDA',
        recommendationId:
            m['recommendationId']?.toString() ?? 'Konsultasikan dengan dokter/apoteker.',
        source: 'openFDA Drug Label API',
        rawSnippet: m['rawSnippet']?.toString(),
      );
    }).toList();
  }

  List<DrugInteractionResult> _mergeInteractions(
    List<DrugInteractionResult> localMatches,
    List<DrugInteractionResult> apiItems,
  ) {
    final combined = [...localMatches];
    for (final apiItem in apiItems) {
      final exists = combined.any((l) =>
          (l.drugA.toLowerCase().contains(apiItem.drugA.toLowerCase()) &&
              l.drugB.toLowerCase().contains(apiItem.drugB.toLowerCase())) ||
          (l.drugA.toLowerCase().contains(apiItem.drugB.toLowerCase()) &&
              l.drugB.toLowerCase().contains(apiItem.drugA.toLowerCase())));
      if (!exists) combined.add(apiItem);
    }
    return combined;
  }

  String _clip(String text, int maxLen) {
    final clean = text.replaceAll(RegExp(r'\s+'), ' ').trim();
    if (clean.length <= maxLen) return clean;
    return '${clean.substring(0, maxLen).trim()}...';
  }

  String _extractSnippet(String fullText, String target) {
    final clean = fullText.replaceAll(RegExp(r'\s+'), ' ');
    final idx = clean.toLowerCase().indexOf(target.toLowerCase());
    if (idx == -1) return '';
    final start = idx - 120 < 0 ? 0 : idx - 120;
    final end = idx + 240 > clean.length ? clean.length : idx + 240;
    return clean.substring(start, end).trim();
  }

  String _classifySeverity(String text) {
    final low = text.toLowerCase();
    if (low.contains('contraindicated') ||
        low.contains('fatal') ||
        low.contains('major bleeding') ||
        low.contains('avoid concomitant')) {
      return 'Berat';
    }
    if (low.contains('monitor') || low.contains('caution') || low.contains('adjust')) {
      return 'Sedang';
    }
    return 'Tidak Diketahui';
  }
}
