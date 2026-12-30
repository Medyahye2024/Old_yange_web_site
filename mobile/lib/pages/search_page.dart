import 'dart:async';

import 'package:flutter/material.dart';

import '../api.dart';
import '../models.dart';
import '../widgets.dart';

class SearchPage extends StatefulWidget {
  const SearchPage({super.key});
  @override
  State<SearchPage> createState() => _SearchPageState();
}

class _SearchPageState extends State<SearchPage> {
  final _c = TextEditingController();
  Timer? _t;
  List<Article> _res = [];
  bool _loading = false;
  bool _failed = false;

  void _onChanged(String v) {
    _t?.cancel();
    final q = v.trim();
    if (q.isEmpty) {
      setState(() {
        _res = [];
        _failed = false;
      });
      return;
    }
    _t = Timer(const Duration(milliseconds: 350), () async {
      setState(() => _loading = true);
      try {
        final r = await Api.search(q);
        if (mounted && _c.text.trim() == q) {
          setState(() {
            _res = r;
            _failed = false;
          });
        }
      } catch (_) {
        if (mounted) setState(() => _failed = true);
      } finally {
        if (mounted) setState(() => _loading = false);
      }
    });
  }

  @override
  void dispose() {
    _t?.cancel();
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: TextField(
          controller: _c,
          autofocus: true,
          onChanged: _onChanged,
          textInputAction: TextInputAction.search,
          decoration: const InputDecoration(hintText: 'ابحث في الأخبار...', border: InputBorder.none),
        ),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: kGreen))
          : _failed
              ? const EmptyView('تعذر البحث. تحقق من الإنترنت.')
              : _res.isEmpty
                  ? EmptyView(_c.text.trim().isEmpty ? 'اكتب كلمة للبحث.' : 'لم يتم العثور على نتائج مطابقة.')
                  : ListView(padding: const EdgeInsets.all(12), children: [NewsGrid(_res)]),
    );
  }
}
