import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../core/constants/app_constants.dart';
import '../data/database_helper.dart';
import '../data/starter_seed_loader.dart';
import '../models/models.dart';
import '../services/api_service.dart';

class AppState extends ChangeNotifier {
  bool isInitialized = false;
  bool disclaimerAccepted = false;
  bool isDarkMode = false;
  double textScale = 1.0;
  String proxyUrl = AppConstants.defaultProxyUrl;
  String connectionStatus = 'Cache Offline';
  int apiCacheCount = 0;

  List<IcdChapter> chapters = [];
  List<DiseaseModel> diseases = [];
  List<DrugModel> drugs = [];
  List<String> allSymptoms = [];
  List<BookmarkModel> bookmarks = [];
  List<SearchHistoryModel> searchHistory = [];

  late ApiService apiService;

  Future<void> initialize() async {
    final prefs = await SharedPreferences.getInstance();
    disclaimerAccepted = prefs.getBool('disclaimer_accepted') ?? false;
    isDarkMode = prefs.getBool('dark_mode') ?? false;
    textScale = prefs.getDouble('text_scale') ?? 1.0;
    proxyUrl = prefs.getString('proxy_url') ?? AppConstants.defaultProxyUrl;
    apiService = ApiService(baseUrl: proxyUrl);

    await StarterSeedLoader.ensureSeeded();
    await reloadLocalData();
    isInitialized = true;
    notifyListeners();
  }

  Future<void> reloadLocalData() async {
    chapters = await DatabaseHelper.instance.getAllChapters();
    diseases = await DatabaseHelper.instance.getAllDiseases();
    drugs = await DatabaseHelper.instance.getAllDrugs();
    allSymptoms = await DatabaseHelper.instance.getAllSymptoms();
    bookmarks = await DatabaseHelper.instance.getBookmarks();
    searchHistory = await DatabaseHelper.instance.getSearchHistory();
    apiCacheCount = await DatabaseHelper.instance.getApiCacheCount();
    notifyListeners();
  }

  Future<void> acceptDisclaimer() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool('disclaimer_accepted', true);
    disclaimerAccepted = true;
    notifyListeners();
  }

  Future<void> toggleDarkMode(bool value) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool('dark_mode', value);
    isDarkMode = value;
    notifyListeners();
  }

  Future<void> setTextScale(double value) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setDouble('text_scale', value);
    textScale = value;
    notifyListeners();
  }

  Future<void> updateProxyUrl(String url) async {
    final clean = url.trim();
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('proxy_url', clean);
    proxyUrl = clean;
    apiService = ApiService(baseUrl: clean);
    notifyListeners();
  }

  bool isBookmarked(String id, String type) {
    return bookmarks.any((b) => b.id == id && b.type == type);
  }

  Future<void> toggleBookmark({
    required String id,
    required String type,
    required String title,
    required String subtitle,
  }) async {
    await DatabaseHelper.instance.toggleBookmark(
      BookmarkModel(
        id: id,
        type: type,
        title: title,
        subtitle: subtitle,
        savedAt: DateTime.now().toIso8601String(),
      ),
    );
    bookmarks = await DatabaseHelper.instance.getBookmarks();
    notifyListeners();
  }

  Future<void> recordSearch(String query, String scope) async {
    await DatabaseHelper.instance.addSearchHistory(query, scope);
    searchHistory = await DatabaseHelper.instance.getSearchHistory();
    notifyListeners();
  }

  Future<void> clearHistory() async {
    await DatabaseHelper.instance.clearSearchHistory();
    searchHistory = [];
    notifyListeners();
  }

  Future<void> clearCache() async {
    await DatabaseHelper.instance.clearApiCache();
    apiCacheCount = 0;
    notifyListeners();
  }
}
