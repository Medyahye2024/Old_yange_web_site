import 'dart:convert';

import 'config.dart';

int _int(dynamic v) {
  if (v is int) return v;
  if (v is num) return v.toInt();
  return int.tryParse('$v') ?? 0;
}

String? _str(dynamic v) {
  if (v == null) return null;
  final s = '$v';
  return s.isEmpty ? null : s;
}

/// The API returns arrays parsed in some endpoints and as raw JSON strings in others.
List<String> parseKeys(dynamic v) {
  if (v is List) return v.map((e) => '$e').toList();
  if (v is String && v.isNotEmpty) {
    try {
      final d = jsonDecode(v);
      if (d is List) return d.map((e) => '$e').toList();
    } catch (_) {}
  }
  return const [];
}

class Category {
  final int id;
  final String slug;
  final String nameAr;
  Category({required this.id, required this.slug, required this.nameAr});

  factory Category.fromJson(Map<String, dynamic> j) =>
      Category(id: _int(j['id']), slug: '${j['slug']}', nameAr: '${j['name_ar']}');
}

class Article {
  final Map<String, dynamic> raw;
  final int id;
  final String slug;
  final String kind;
  final String title;
  final String summary;
  final String body;
  final String? categorySlug;
  final String? categoryName;
  final String? coverKey;
  final String? thumbKey;
  final List<String> gallery;
  final String? videoUrl;
  final String? author;
  final bool isBreaking;
  final int publishedAt;

  Article({
    required this.raw,
    required this.id,
    required this.slug,
    required this.kind,
    required this.title,
    required this.summary,
    required this.body,
    this.categorySlug,
    this.categoryName,
    this.coverKey,
    this.thumbKey,
    this.gallery = const [],
    this.videoUrl,
    this.author,
    this.isBreaking = false,
    required this.publishedAt,
  });

  factory Article.fromJson(Map<String, dynamic> j) => Article(
        raw: j,
        id: _int(j['id']),
        slug: '${j['slug']}',
        kind: _str(j['kind']) ?? 'news',
        title: '${j['title'] ?? ''}',
        summary: _str(j['summary']) ?? '',
        body: _str(j['body']) ?? '',
        categorySlug: _str(j['category_slug']),
        categoryName: _str(j['category_name_ar']),
        coverKey: _str(j['cover_key']),
        thumbKey: _str(j['thumb_key']),
        gallery: parseKeys(j['gallery_keys']),
        videoUrl: _str(j['video_url']),
        author: _str(j['author_name']),
        isBreaking: _int(j['is_breaking']) == 1,
        publishedAt: _int(j['published_at']),
      );

  String get shareUrl => '${Config.site}/n/${Uri.encodeComponent(slug)}';

  String? get youtubeId {
    final u = videoUrl;
    if (u == null) return null;
    final m = RegExp(r'(?:youtu\.be/|v=|embed/|shorts/)([A-Za-z0-9_-]{11})').firstMatch(u);
    return m?.group(1);
  }
}

class Ad {
  final String title;
  final String? imageKey;
  final String? link;
  Ad({required this.title, this.imageKey, this.link});
  factory Ad.fromJson(Map<String, dynamic> j) =>
      Ad(title: '${j['title'] ?? ''}', imageKey: _str(j['image_key']), link: _str(j['link_url']));
}

class Feed {
  final Article? hero;
  final List<Article> breaking;
  final List<Article> grid;
  final Article? video;
  final List<Article> opinions;
  final List<Category> categories;
  final List<Ad> ads;
  final Map<String, String> settings;

  Feed({
    this.hero,
    this.breaking = const [],
    this.grid = const [],
    this.video,
    this.opinions = const [],
    this.categories = const [],
    this.ads = const [],
    this.settings = const {},
  });

  bool get isEmpty => hero == null && grid.isEmpty && video == null && opinions.isEmpty;
  bool get liveOn => settings['live_on'] == '1';

  static Article? _a(dynamic v) => v is Map<String, dynamic> ? Article.fromJson(v) : null;
  static List<Article> _l(dynamic v) => v is List
      ? v.whereType<Map<String, dynamic>>().map(Article.fromJson).toList()
      : <Article>[];

  factory Feed.fromJson(Map<String, dynamic> j) => Feed(
        hero: _a(j['hero']),
        breaking: _l(j['breaking']),
        grid: _l(j['grid']),
        video: _a(j['video']),
        opinions: _l(j['opinions']),
        categories: (j['categories'] as List? ?? [])
            .whereType<Map<String, dynamic>>()
            .map(Category.fromJson)
            .toList(),
        ads: (j['ads'] as List? ?? [])
            .whereType<Map<String, dynamic>>()
            .map(Ad.fromJson)
            .toList(),
        settings: (j['settings'] as Map? ?? {}).map((k, v) => MapEntry('$k', '${v ?? ''}')),
      );
}

class ArticleList {
  final List<Article> items;
  final bool hasMore;
  ArticleList(this.items, this.hasMore);
}
