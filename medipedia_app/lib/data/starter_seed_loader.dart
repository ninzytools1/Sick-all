import 'dart:convert';
import 'package:flutter/services.dart';
import 'database_helper.dart';

class StarterSeedLoader {
  static Future<void> ensureSeeded() async {
    final alreadySeeded = await DatabaseHelper.instance.hasSeededData();
    if (alreadySeeded) return;

    final raw = await rootBundle.loadString('assets/data/starter_dataset.json');
    final decoded = jsonDecode(raw) as Map<String, dynamic>;
    await DatabaseHelper.instance.upsertStarterPayload(decoded);
  }
}
