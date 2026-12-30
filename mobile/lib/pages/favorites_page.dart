import 'package:flutter/material.dart';

import '../store.dart';
import '../widgets.dart';

class FavoritesPage extends StatelessWidget {
  const FavoritesPage({super.key});
  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: favorites,
      builder: (context, _) {
        if (favorites.items.isEmpty) {
          return const EmptyView('لا توجد أخبار محفوظة.\nاضغط أيقونة الحفظ في أي خبر لقراءته لاحقًا.');
        }
        return ListView(padding: const EdgeInsets.all(12), children: [NewsGrid(favorites.items)]);
      },
    );
  }
}
