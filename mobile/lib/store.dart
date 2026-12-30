import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'models.dart';

/// Favourites live only on the device (no account), like the website.
class Favorites extends ChangeNotifier {
  static const _key = 'favorites_v1';
  final List<Article> items = [];

  Future<void> load() async {
    final prefs = await SharedPreferences.getInstance();
    final s = prefs.getString(_key);
    if (s == null) return;
    try {
      items
        ..clear()
        ..addAll((jsonDecode(s) as List).whereType<Map<String, dynamic>>().map(Article.fromJson));
      notifyListeners();
    } catch (_) {}
  }

  bool has(Article a) => items.any((e) => e.id == a.id);

  Future<void> toggle(Article a) async {
    if (has(a)) {
      items.removeWhere((e) => e.id == a.id);
    } else {
      items.insert(0, a);
    }
    notifyListeners();
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_key, jsonEncode(items.map((e) => e.raw).toList()));
  }
}

final Favorites favorites = Favorites();
