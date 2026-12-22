import 'dart:convert';
import 'package:path/path.dart';
import 'package:sqflite/sqflite.dart';
import '../models/models.dart';

class DatabaseHelper {
  static final DatabaseHelper instance = DatabaseHelper._init();
  static Database? _database;

  DatabaseHelper._init();

  Future<Database> get database async {
    if (_database != null) return _database!;
    _database = await _initDB('medipedia_id.db');
    return _database!;
  }

  Future<Database> _initDB(String filePath) async {
    final dbPath = await getDatabasesPath();
    final fullPath = join(dbPath, filePath);
    return openDatabase(
      fullPath,
      version: 1,
      onConfigure: (db) async {
        await db.execute('PRAGMA foreign_keys = ON');
      },
      onCreate: _createDB,
    );
  }

  Future<void> _createDB(Database db, int version) async {
    await db.execute('''
      CREATE TABLE icd_chapters (
        code TEXT PRIMARY KEY,
        title_id TEXT NOT NULL,
        title_en TEXT NOT NULL,
        description_id TEXT NOT NULL,
        subcategories_json TEXT NOT NULL,
        who_uri TEXT NOT NULL
      );
    ''');

    await db.execute('''
      CREATE TABLE diseases (
        id TEXT PRIMARY KEY,
        icd11_code TEXT NOT NULL,
        chapter_code TEXT NOT NULL,
        subcategory TEXT NOT NULL,
        common_name_id TEXT NOT NULL,
        medical_name TEXT NOT NULL,
        summary_id TEXT NOT NULL,
        summary_en TEXT NOT NULL,
        red_flags_json TEXT NOT NULL,
        causes_json TEXT NOT NULL,
        home_care_json TEXT NOT NULL,
        sumber_referensi TEXT NOT NULL,
        tanggal_pembaruan TEXT NOT NULL,
        status_verifikasi TEXT NOT NULL DEFAULT 'perlu_tinjauan_medis',
        FOREIGN KEY (chapter_code) REFERENCES icd_chapters (code)
      );
    ''');

    await db.execute('''
      CREATE TABLE symptoms (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name_id TEXT NOT NULL UNIQUE
      );
    ''');

    await db.execute('''
      CREATE TABLE disease_symptoms (
        disease_id TEXT NOT NULL,
        symptom_id INTEGER NOT NULL,
        PRIMARY KEY (disease_id, symptom_id),
        FOREIGN KEY (disease_id) REFERENCES diseases (id) ON DELETE CASCADE,
        FOREIGN KEY (symptom_id) REFERENCES symptoms (id) ON DELETE CASCADE
      );
    ''');

    await db.execute('''
      CREATE TABLE drugs (
        id TEXT PRIMARY KEY,
        generic_name TEXT NOT NULL,
        active_ingredient TEXT NOT NULL,
        brands_json TEXT NOT NULL,
        drug_class TEXT NOT NULL,
        kfa_code TEXT NOT NULL,
        bpom_reg_no TEXT NOT NULL,
        indications_id TEXT NOT NULL,
        mechanism_id TEXT NOT NULL,
        dosage_forms_json TEXT NOT NULL,
        usage_reference TEXT NOT NULL,
        common_side_effects_json TEXT NOT NULL,
        serious_side_effects_json TEXT NOT NULL,
        boxed_warning TEXT,
        contraindications_json TEXT NOT NULL,
        special_populations_json TEXT NOT NULL,
        sumber_referensi TEXT NOT NULL,
        tanggal_pembaruan TEXT NOT NULL,
        status_verifikasi TEXT NOT NULL DEFAULT 'perlu_tinjauan_medis'
      );
    ''');

    await db.execute('''
      CREATE TABLE disease_drugs (
        disease_id TEXT NOT NULL,
        drug_id TEXT NOT NULL,
        PRIMARY KEY (disease_id, drug_id),
        FOREIGN KEY (disease_id) REFERENCES diseases (id) ON DELETE CASCADE,
        FOREIGN KEY (drug_id) REFERENCES drugs (id) ON DELETE CASCADE
      );
    ''');

    await db.execute('''
      CREATE TABLE drug_interactions (
        id TEXT PRIMARY KEY,
        ingredient_a TEXT NOT NULL,
        ingredient_b TEXT NOT NULL,
        severity TEXT NOT NULL,
        summary_id TEXT NOT NULL,
        mechanism_id TEXT NOT NULL,
        recommendation_id TEXT NOT NULL,
        sumber_referensi TEXT NOT NULL,
        tanggal_pembaruan TEXT NOT NULL,
        status_verifikasi TEXT NOT NULL DEFAULT 'perlu_tinjauan_medis'
      );
    ''');

    await db.execute('''
      CREATE TABLE local_drug_id_mapping (
        id TEXT PRIMARY KEY,
        brand_name TEXT NOT NULL,
        generic_name TEXT NOT NULL,
        active_ingredient TEXT NOT NULL,
        drug_class TEXT NOT NULL,
        kfa_code TEXT NOT NULL,
        bpom_reg_no TEXT NOT NULL,
        sumber_referensi TEXT NOT NULL,
        tanggal_pembaruan TEXT NOT NULL,
        status_verifikasi TEXT NOT NULL DEFAULT 'perlu_tinjauan_medis'
      );
    ''');

    await db.execute('''
      CREATE TABLE api_cache (
        cache_key TEXT PRIMARY KEY,
        payload_json TEXT NOT NULL,
        source TEXT NOT NULL,
        expires_at INTEGER NOT NULL,
        created_at INTEGER NOT NULL
      );
    ''');

    await db.execute('''
      CREATE TABLE bookmarks (
        item_id TEXT NOT NULL,
        item_type TEXT NOT NULL,
        title TEXT NOT NULL,
        subtitle TEXT NOT NULL,
        saved_at TEXT NOT NULL,
        PRIMARY KEY (item_id, item_type)
      );
    ''');

    await db.execute('''
      CREATE TABLE search_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        query TEXT NOT NULL,
        scope TEXT NOT NULL,
        searched_at TEXT NOT NULL
      );
    ''');

    await db.execute('CREATE INDEX idx_diseases_chapter ON diseases(chapter_code);');
    await db.execute('CREATE INDEX idx_diseases_code ON diseases(icd11_code);');
    await db.execute('CREATE INDEX idx_drugs_ingredient ON drugs(active_ingredient);');
    await db.execute('CREATE INDEX idx_mapping_kfa ON local_drug_id_mapping(kfa_code);');
  }

  Future<bool> hasSeededData() async {
    final db = await database;
    final res = await db.rawQuery('SELECT COUNT(*) as total FROM icd_chapters');
    final count = Sqflite.firstIntValue(res) ?? 0;
    return count > 0;
  }

  Future<void> upsertStarterPayload(Map<String, dynamic> payload) async {
    final db = await database;
    await db.transaction((txn) async {
      final chapters = payload['chapters'] as List<dynamic>? ?? [];
      for (final item in chapters) {
        final c = IcdChapter.fromJson(item as Map<String, dynamic>);
        await txn.insert(
          'icd_chapters',
          c.toDbMap(),
          conflictAlgorithm: ConflictAlgorithm.replace,
        );
      }

      final drugs = payload['drugs'] as List<dynamic>? ?? [];
      for (final item in drugs) {
        final d = DrugModel.fromJson(item as Map<String, dynamic>);
        await txn.insert(
          'drugs',
          {
            'id': d.id,
            'generic_name': d.genericName,
            'active_ingredient': d.activeIngredient,
            'brands_json': jsonEncode(d.indonesianBrands),
            'drug_class': d.drugClass,
            'kfa_code': d.kfaCode,
            'bpom_reg_no': d.bpomRegNo,
            'indications_id': d.indicationsId,
            'mechanism_id': d.mechanismId,
            'dosage_forms_json': jsonEncode(d.dosageForms),
            'usage_reference': d.usageReference,
            'common_side_effects_json': jsonEncode(d.commonSideEffects),
            'serious_side_effects_json': jsonEncode(d.seriousSideEffects),
            'boxed_warning': d.boxedWarning,
            'contraindications_json': jsonEncode(d.contraindications),
            'special_populations_json': jsonEncode(d.specialPopulations),
            'sumber_referensi': d.sumberReferensi,
            'tanggal_pembaruan': d.tanggalPembaruan,
            'status_verifikasi': d.statusVerifikasi,
          },
          conflictAlgorithm: ConflictAlgorithm.replace,
        );
      }

      final diseases = payload['diseases'] as List<dynamic>? ?? [];
      for (final item in diseases) {
        final dis = DiseaseModel.fromJson(item as Map<String, dynamic>);
        await txn.insert(
          'diseases',
          {
            'id': dis.id,
            'icd11_code': dis.icd11Code,
            'chapter_code': dis.chapterCode,
            'subcategory': dis.subcategory,
            'common_name_id': dis.commonNameId,
            'medical_name': dis.medicalName,
            'summary_id': dis.summaryId,
            'summary_en': dis.summaryEn,
            'red_flags_json': jsonEncode(dis.redFlags),
            'causes_json': jsonEncode(dis.causesRiskFactors),
            'home_care_json': jsonEncode(dis.homeCarePrevention),
            'sumber_referensi': dis.sumberReferensi,
            'tanggal_pembaruan': dis.tanggalPembaruan,
            'status_verifikasi': dis.statusVerifikasi,
          },
          conflictAlgorithm: ConflictAlgorithm.replace,
        );

        for (final sym in dis.symptoms) {
          await txn.insert(
            'symptoms',
            {'name_id': sym},
            conflictAlgorithm: ConflictAlgorithm.ignore,
          );
          final symRow = await txn.query(
            'symptoms',
            where: 'name_id = ?',
            whereArgs: [sym],
            limit: 1,
          );
          if (symRow.isNotEmpty) {
            await txn.insert(
              'disease_symptoms',
              {'disease_id': dis.id, 'symptom_id': symRow.first['id']},
              conflictAlgorithm: ConflictAlgorithm.ignore,
            );
          }
        }

        for (final drugId in dis.relatedDrugIds) {
          await txn.insert(
            'disease_drugs',
            {'disease_id': dis.id, 'drug_id': drugId},
            conflictAlgorithm: ConflictAlgorithm.ignore,
          );
        }
      }

      final interactions = payload['interactions'] as List<dynamic>? ?? [];
      for (final item in interactions) {
        final map = item as Map<String, dynamic>;
        await txn.insert(
          'drug_interactions',
          {
            'id': map['id'],
            'ingredient_a': map['ingredientA'],
            'ingredient_b': map['ingredientB'],
            'severity': map['severity'],
            'summary_id': map['summaryId'],
            'mechanism_id': map['mechanismId'],
            'recommendation_id': map['recommendationId'],
            'sumber_referensi': map['sumber_referensi'] ?? 'openFDA',
            'tanggal_pembaruan': map['tanggal_pembaruan'] ?? '',
            'status_verifikasi': map['status_verifikasi'] ?? 'perlu_tinjauan_medis',
          },
          conflictAlgorithm: ConflictAlgorithm.replace,
        );
      }

      final mappings = payload['localMappings'] as List<dynamic>? ?? [];
      for (final item in mappings) {
        final map = item as Map<String, dynamic>;
        await txn.insert(
          'local_drug_id_mapping',
          {
            'id': map['id'],
            'brand_name': map['brandName'],
            'generic_name': map['genericName'],
            'active_ingredient': map['activeIngredient'],
            'drug_class': map['drugClass'],
            'kfa_code': map['kfaCode'],
            'bpom_reg_no': map['bpomRegNo'],
            'sumber_referensi': map['sumber_referensi'] ?? 'BPOM / KFA SATUSEHAT',
            'tanggal_pembaruan': map['tanggal_pembaruan'] ?? '',
            'status_verifikasi': map['status_verifikasi'] ?? 'perlu_tinjauan_medis',
          },
          conflictAlgorithm: ConflictAlgorithm.replace,
        );
      }
    });
  }

  Future<List<IcdChapter>> getAllChapters() async {
    final db = await database;
    final rows = await db.query('icd_chapters');
    return rows
        .map((r) => IcdChapter(
              code: r['code'].toString(),
              titleId: r['title_id'].toString(),
              titleEn: r['title_en'].toString(),
              descriptionId: r['description_id'].toString(),
              subcategories: (jsonDecode(r['subcategories_json'].toString()) as List)
                  .map((e) => e.toString())
                  .toList(),
              whoUri: r['who_uri'].toString(),
            ))
        .toList();
  }

  Future<List<DiseaseModel>> getAllDiseases() async {
    final db = await database;
    final rows = await db.query('diseases', orderBy: 'common_name_id ASC');
    final List<DiseaseModel> list = [];
    for (final r in rows) {
      final symRows = await db.rawQuery('''
        SELECT s.name_id FROM symptoms s
        INNER JOIN disease_symptoms ds ON ds.symptom_id = s.id
        WHERE ds.disease_id = ?
      ''', [r['id']]);
      final drugRows = await db.query(
        'disease_drugs',
        columns: ['drug_id'],
        where: 'disease_id = ?',
        whereArgs: [r['id']],
      );
      list.add(DiseaseModel.fromJson({
        ...r,
        'symptoms': symRows.map((e) => e['name_id'].toString()).toList(),
        'relatedDrugIds': drugRows.map((e) => e['drug_id'].toString()).toList(),
      }));
    }
    return list;
  }

  Future<List<DrugModel>> getAllDrugs() async {
    final db = await database;
    final rows = await db.query('drugs', orderBy: 'generic_name ASC');
    return rows.map((r) => DrugModel.fromJson(r)).toList();
  }

  Future<List<String>> getAllSymptoms() async {
    final db = await database;
    final rows = await db.query('symptoms', orderBy: 'name_id ASC');
    return rows.map((r) => r['name_id'].toString()).toList();
  }

  Future<List<DrugInteractionResult>> checkLocalInteractions(List<DrugModel> selected) async {
    if (selected.length < 2) return [];
    final db = await database;
    final List<DrugInteractionResult> matches = [];
    for (int i = 0; i < selected.length; i++) {
      for (int j = i + 1; j < selected.length; j++) {
        final a = selected[i];
        final b = selected[j];
        final rows = await db.rawQuery('''
          SELECT * FROM drug_interactions
          WHERE (LOWER(ingredient_a) = LOWER(?) AND LOWER(ingredient_b) = LOWER(?))
             OR (LOWER(ingredient_a) = LOWER(?) AND LOWER(ingredient_b) = LOWER(?))
        ''', [a.activeIngredient, b.activeIngredient, b.activeIngredient, a.activeIngredient]);
        for (final r in rows) {
          matches.add(DrugInteractionResult(
            drugA: a.genericName,
            drugB: b.genericName,
            severity: r['severity'].toString(),
            summaryId: r['summary_id'].toString(),
            mechanismId: r['mechanism_id'].toString(),
            recommendationId: r['recommendation_id'].toString(),
            source: 'Tabel Interaksi Lokal SQLite',
          ));
        }
      }
    }
    return matches;
  }

  Future<void> saveApiCache(String key, Map<String, dynamic> payload, String source) async {
    final db = await database;
    final now = DateTime.now().millisecondsSinceEpoch;
    await db.insert(
      'api_cache',
      {
        'cache_key': key,
        'payload_json': jsonEncode(payload),
        'source': source,
        'created_at': now,
        'expires_at': now + const Duration(days: 7).inMilliseconds,
      },
      conflictAlgorithm: ConflictAlgorithm.replace,
    );
  }

  Future<Map<String, dynamic>?> getApiCache(String key) async {
    final db = await database;
    final rows = await db.query('api_cache', where: 'cache_key = ?', whereArgs: [key], limit: 1);
    if (rows.isEmpty) return null;
    final expiresAt = rows.first['expires_at'] as int;
    if (DateTime.now().millisecondsSinceEpoch > expiresAt) {
      await db.delete('api_cache', where: 'cache_key = ?', whereArgs: [key]);
      return null;
    }
    return jsonDecode(rows.first['payload_json'].toString()) as Map<String, dynamic>;
  }

  Future<int> getApiCacheCount() async {
    final db = await database;
    final res = await db.rawQuery('SELECT COUNT(*) FROM api_cache');
    return Sqflite.firstIntValue(res) ?? 0;
  }

  Future<void> clearApiCache() async {
    final db = await database;
    await db.delete('api_cache');
  }

  Future<List<BookmarkModel>> getBookmarks() async {
    final db = await database;
    final rows = await db.query('bookmarks', orderBy: 'saved_at DESC');
    return rows
        .map((r) => BookmarkModel(
              id: r['item_id'].toString(),
              type: r['item_type'].toString(),
              title: r['title'].toString(),
              subtitle: r['subtitle'].toString(),
              savedAt: r['saved_at'].toString(),
            ))
        .toList();
  }

  Future<void> toggleBookmark(BookmarkModel item) async {
    final db = await database;
    final existing = await db.query(
      'bookmarks',
      where: 'item_id = ? AND item_type = ?',
      whereArgs: [item.id, item.type],
    );
    if (existing.isNotEmpty) {
      await db.delete(
        'bookmarks',
        where: 'item_id = ? AND item_type = ?',
        whereArgs: [item.id, item.type],
      );
    } else {
      await db.insert('bookmarks', {
        'item_id': item.id,
        'item_type': item.type,
        'title': item.title,
        'subtitle': item.subtitle,
        'saved_at': item.savedAt,
      });
    }
  }

  Future<List<SearchHistoryModel>> getSearchHistory() async {
    final db = await database;
    final rows = await db.query('search_history', orderBy: 'id DESC', limit: 25);
    return rows
        .map((r) => SearchHistoryModel(
              id: r['id'] as int,
              query: r['query'].toString(),
              scope: r['scope'].toString(),
              searchedAt: r['searched_at'].toString(),
            ))
        .toList();
  }

  Future<void> addSearchHistory(String query, String scope) async {
    final clean = query.trim();
    if (clean.isEmpty) return;
    final db = await database;
    await db.insert('search_history', {
      'query': clean,
      'scope': scope,
      'searched_at': DateTime.now().toIso8601String(),
    });
  }

  Future<void> clearSearchHistory() async {
    final db = await database;
    await db.delete('search_history');
  }
}
