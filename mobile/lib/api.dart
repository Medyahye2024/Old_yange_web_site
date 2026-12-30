import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

import 'config.dart';
import 'models.dart';

class ApiException implements Exception {
  final String message;
  final int? status;
  ApiException(this.message, [this.status]);
  @override
  String toString() => message;
}

class Api {
  static const _feedKey = 'feed_cache_v1';
  static const _timeout = Duration(seconds: 20);
  static String? mediaBase;

  static Uri _u(String path, [Map<String, String>? q]) =>
      Uri.parse('${Config.site}$path').replace(queryParameters: q);

  static Future<dynamic> _get(String path, [Map<String, String>? q]) async {
    final res = await http.get(_u(path, q)).timeout(_timeout);
    if (res.statusCode != 200) throw ApiException('HTTP ${res.statusCode}', res.statusCode);
    return jsonDecode(utf8.decode(res.bodyBytes));
  }

  /// Image URL for a stored key (same rules as the website).
  static String? mediaUrl(String? key) {
    if (key == null || key.isEmpty) return null;
    if (key.startsWith('http://') || key.startsWith('https://')) return key;
    if (key.startsWith('/')) return '${Config.site}$key';
    final path = key.split('/').map(Uri.encodeComponent).join('/');
    if (mediaBase != null) return '$mediaBase/$path';
    return '${Config.site}/api/media/${Uri.encodeComponent(key)}';
  }

  /// Returns the live feed, or the last cached one with [fromCache] = true.
  static Future<({Feed feed, bool fromCache})> feed() async {
    final prefs = await SharedPreferences.getInstance();
    try {
      final json = await _get('/api/feed') as Map<String, dynamic>;
      await prefs.setString(_feedKey, jsonEncode(json));
      final f = Feed.fromJson(json);
      mediaBase = f.settings['media_base_url'];
      return (feed: f, fromCache: false);
    } catch (e) {
      final cached = prefs.getString(_feedKey);
      if (cached != null) {
        final f = Feed.fromJson(jsonDecode(cached) as Map<String, dynamic>);
        mediaBase = f.settings['media_base_url'];
        return (feed: f, fromCache: true);
      }
      rethrow;
    }
  }

  static Future<({Feed feed, bool fromCache})>? _memo;
  static DateTime? _memoAt;

  /// Same as [feed] but reuses a result younger than 30 s (many screens ask for the feed at launch).
  static Future<({Feed feed, bool fromCache})> feedShared() {
    final cached = _memo;
    final at = _memoAt;
    if (cached != null && at != null && DateTime.now().difference(at) < const Duration(seconds: 30)) {
      return cached;
    }
    final fresh = feed();
    _memo = fresh;
    _memoAt = DateTime.now();
    fresh.then((_) {}, onError: (_) {
      if (identical(_memo, fresh)) _memo = null;
    });
    return fresh;
  }

  static Future<ArticleList> articles({String? cat, String? kind, int page = 1}) async {
    final q = <String, String>{'page': '$page', 'limit': '20'};
    if (cat != null && cat != 'all') q['cat'] = cat;
    if (kind != null) q['kind'] = kind;
    final j = await _get('/api/articles', q) as Map<String, dynamic>;
    final items = (j['items'] as List).whereType<Map<String, dynamic>>().map(Article.fromJson).toList();
    return ArticleList(items, j['hasMore'] == true);
  }

  static Future<({Article article, List<Article> related})> article(String slug) async {
    final j = await _get('/api/articles/${Uri.encodeComponent(slug)}') as Map<String, dynamic>;
    return (
      article: Article.fromJson(j['article'] as Map<String, dynamic>),
      related: (j['related'] as List? ?? [])
          .whereType<Map<String, dynamic>>()
          .map(Article.fromJson)
          .toList(),
    );
  }

  static Future<List<Article>> search(String q) async {
    final j = await _get('/api/search', {'q': q}) as Map<String, dynamic>;
    return (j['items'] as List? ?? []).whereType<Map<String, dynamic>>().map(Article.fromJson).toList();
  }

  // ---- Citizen report: token -> image uploads -> report --------------------------------

  static Future<Map<String, dynamic>> _post(String path, Map<String, dynamic> body) async {
    final res = await http
        .post(_u(path), headers: {'Content-Type': 'application/json'}, body: jsonEncode(body))
        .timeout(_timeout);
    Map<String, dynamic> data = {};
    try {
      data = jsonDecode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    } catch (_) {}
    if (res.statusCode >= 400) {
      throw ApiException('${data['error'] ?? 'HTTP ${res.statusCode}'}', res.statusCode);
    }
    return data;
  }

  static Future<String> reportToken() async {
    final d = await _post('/api/uploads/report-token', {'turnstileToken': 'mobile-app'});
    return '${d['token']}';
  }

  static Future<String> uploadReportImage(Uint8List bytes, String token) async {
    final res = await http
        .put(_u('/api/uploads/report'),
            headers: {'Content-Type': 'image/jpeg', 'X-Report-Upload-Token': token}, body: bytes)
        .timeout(const Duration(seconds: 60));
    final data = jsonDecode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    if (res.statusCode != 200) throw ApiException('${data['error'] ?? 'HTTP ${res.statusCode}'}', res.statusCode);
    return '${data['key']}';
  }

  static Future<int> submitReport({
    required String description,
    String? placeText,
    String? name,
    String? contact,
    double? lat,
    double? lng,
    double? accuracy,
    List<String> mediaKeys = const [],
  }) async {
    final d = await _post('/api/reports', {
      'description': description,
      'place_text': placeText,
      'reporter_name': name,
      'reporter_contact': contact,
      'lat': lat,
      'lng': lng,
      'accuracy_m': accuracy,
      'location_source': lat != null ? 'auto' : (placeText?.isNotEmpty == true ? 'manual' : 'none'),
      'media_keys': mediaKeys,
      'turnstileToken': 'mobile-app',
      'acceptedTerms': true,
    });
    return (d['id'] as num?)?.toInt() ?? 0;
  }

  static bool isNetworkError(Object e) => e is SocketException || e is http.ClientException;
}
