import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:ould_yenge_info/api.dart';
import 'package:ould_yenge_info/models.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  HttpOverrides.global = null; // allow real network for the live API test
  SharedPreferences.setMockInitialValues({});

  test('parseKeys handles list, JSON string and null', () {
    expect(parseKeys(['a', 'b']), ['a', 'b']);
    expect(parseKeys('["x","y"]'), ['x', 'y']);
    expect(parseKeys(null), isEmpty);
    expect(parseKeys('not json'), isEmpty);
  });

  test('mediaUrl resolves keys like the website', () {
    Api.mediaBase = null;
    expect(Api.mediaUrl('https://x.test/a.jpg'), 'https://x.test/a.jpg');
    expect(Api.mediaUrl('/images/seed/a.jpg'), endsWith('/images/seed/a.jpg'));
    expect(Api.mediaUrl('articles/1.webp'), contains('/api/media/articles%2F1.webp'));
    Api.mediaBase = 'https://p.supabase.co/storage/v1/object/public/media';
    expect(Api.mediaUrl('articles/1.webp'), 'https://p.supabase.co/storage/v1/object/public/media/articles/1.webp');
    expect(Api.mediaUrl(''), isNull);
  });

  test('live API: feed, articles and one article parse', () async {
    final r = await Api.feed();
    expect(r.fromCache, isFalse);
    expect(r.feed.categories, isNotEmpty);
    final page = await Api.articles(page: 1);
    if (page.items.isNotEmpty) {
      final one = await Api.article(page.items.first.slug);
      expect(one.article.title, isNotEmpty);
    }
    final found = await Api.search('a');
    expect(found, isA<List<Article>>());
  });
}
