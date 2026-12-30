import 'package:flutter/material.dart';

import '../api.dart';
import '../models.dart';
import '../widgets.dart';

/// Category list with infinite scroll. Also used for the videos tab (kind = 'video').
class NewsPage extends StatefulWidget {
  final String? kind;
  final bool showCategories;
  const NewsPage({super.key, this.kind, this.showCategories = true});
  @override
  State<NewsPage> createState() => _NewsPageState();
}

class _NewsPageState extends State<NewsPage> {
  final _scroll = ScrollController();
  final List<Article> _items = [];
  List<Category> _cats = [];
  String _cat = 'all';
  int _page = 1;
  bool _more = false;
  bool _loading = true;
  bool _loadingMore = false;
  bool _failed = false;

  @override
  void initState() {
    super.initState();
    _scroll.addListener(() {
      if (_scroll.position.pixels > _scroll.position.maxScrollExtent - 300) _loadMore();
    });
    if (widget.showCategories) {
      Api.feedShared().then((r) {
        if (mounted) setState(() => _cats = r.feed.categories);
      }).catchError((_) {});
    }
    _load();
  }

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _failed = false;
      _page = 1;
    });
    try {
      final r = await Api.articles(cat: _cat, kind: widget.kind, page: 1);
      if (!mounted) return;
      setState(() {
        _items
          ..clear()
          ..addAll(r.items);
        _more = r.hasMore;
      });
    } catch (_) {
      if (mounted) setState(() => _failed = true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _loadMore() async {
    if (!_more || _loadingMore || _loading) return;
    setState(() => _loadingMore = true);
    try {
      final r = await Api.articles(cat: _cat, kind: widget.kind, page: _page + 1);
      if (!mounted) return;
      setState(() {
        _page++;
        _items.addAll(r.items);
        _more = r.hasMore;
      });
    } catch (_) {
      // keep what we have; the user can pull to refresh
    } finally {
      if (mounted) setState(() => _loadingMore = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Column(children: [
      if (widget.showCategories && _cats.isNotEmpty)
        SizedBox(
          height: 52,
          child: ListView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
            children: [
              _chip('الكل', 'all'),
              for (final c in _cats) _chip(c.nameAr, c.slug),
            ],
          ),
        ),
      Expanded(
        child: _loading
            ? const Center(child: CircularProgressIndicator(color: kGreen))
            : _failed
                ? EmptyView('تعذر تحميل الأخبار.', onRetry: _load)
                : _items.isEmpty
                    ? const EmptyView('لا توجد أخبار في هذا القسم.')
                    : RefreshIndicator(
                        color: kGreen,
                        onRefresh: _load,
                        child: ListView(
                          controller: _scroll,
                          physics: const AlwaysScrollableScrollPhysics(),
                          padding: const EdgeInsets.all(12),
                          children: [
                            NewsGrid(_items),
                            if (_loadingMore) const Padding(padding: EdgeInsets.all(16), child: Center(child: CircularProgressIndicator(color: kGreen))),
                          ],
                        ),
                      ),
      ),
    ]);
  }

  Widget _chip(String label, String slug) => Padding(
        padding: const EdgeInsetsDirectional.only(end: 6),
        child: ChoiceChip(
          label: Text(label),
          selected: _cat == slug,
          selectedColor: kGreen,
          labelStyle: TextStyle(color: _cat == slug ? Colors.white : null, fontWeight: FontWeight.w700),
          onSelected: (_) {
            _cat = slug;
            _load();
          },
        ),
      );
}
