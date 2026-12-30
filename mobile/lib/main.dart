import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';

import 'api.dart';
import 'models.dart';
import 'pages/favorites_page.dart';
import 'pages/home_page.dart';
import 'pages/more_page.dart';
import 'pages/news_page.dart';
import 'pages/report_page.dart';
import 'pages/search_page.dart';
import 'store.dart';
import 'widgets.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await favorites.load();
  runApp(const OuldYengeApp());
}

class OuldYengeApp extends StatelessWidget {
  const OuldYengeApp({super.key});

  @override
  Widget build(BuildContext context) {
    final scheme = ColorScheme.fromSeed(seedColor: kGreen, primary: kGreen);
    return MaterialApp(
      title: 'ولد ينج إنفو',
      debugShowCheckedModeBanner: false,
      locale: const Locale('ar'),
      supportedLocales: const [Locale('ar')],
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      theme: ThemeData(
        colorScheme: scheme,
        scaffoldBackgroundColor: const Color(0xFFF3F4F6),
        appBarTheme: const AppBarTheme(backgroundColor: Colors.white, foregroundColor: Colors.black87, elevation: 0.5, scrolledUnderElevation: 0.5),
        cardTheme: const CardThemeData(color: Colors.white),
        navigationBarTheme: NavigationBarThemeData(
          backgroundColor: Colors.white,
          indicatorColor: kGreen.withValues(alpha: 0.12),
          labelTextStyle: const WidgetStatePropertyAll(TextStyle(fontSize: 11, fontWeight: FontWeight.w700)),
        ),
      ),
      home: const Shell(),
    );
  }
}

class Shell extends StatefulWidget {
  const Shell({super.key});
  @override
  State<Shell> createState() => _ShellState();
}

class _ShellState extends State<Shell> {
  int _i = 0;
  late final Future<({Feed feed, bool fromCache})> _feedFuture = Api.feedShared();

  static const _titles = ['ولد ينج', 'الأخبار', 'فيديو', 'المفضلة', 'المزيد'];

  @override
  Widget build(BuildContext context) {
    final pages = <Widget>[
      const HomePage(),
      const NewsPage(),
      const NewsPage(kind: 'video', showCategories: false),
      const FavoritesPage(),
      const MorePage(),
    ];
    return Scaffold(
      appBar: AppBar(
        title: Text(_titles[_i], style: const TextStyle(color: kGreen, fontWeight: FontWeight.w900)),
        actions: [
          FutureBuilder(
            future: _feedFuture,
            builder: (context, snap) {
              final live = snap.data?.feed.liveOn ?? false;
              if (!live) return const SizedBox.shrink();
              final url = snap.data!.feed.settings['live_url'];
              return TextButton.icon(
                onPressed: () => openUrl(context, (url != null && url.isNotEmpty) ? url : 'https://ould-yenge.pages.dev/live'),
                icon: const Icon(Icons.circle, size: 10, color: kRed),
                label: const Text('مباشر', style: TextStyle(color: kRed, fontWeight: FontWeight.w800)),
              );
            },
          ),
          IconButton(
            tooltip: 'بحث',
            icon: const Icon(Icons.search),
            onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const SearchPage())),
          ),
        ],
      ),
      body: IndexedStack(index: _i, children: pages),
      floatingActionButton: _i == 0
          ? FloatingActionButton.extended(
              backgroundColor: kGreen,
              foregroundColor: Colors.white,
              onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const ReportPage())),
              icon: const Icon(Icons.photo_camera),
              label: const Text('بلّغ عن خبر', style: TextStyle(fontWeight: FontWeight.w800)),
            )
          : null,
      bottomNavigationBar: NavigationBar(
        selectedIndex: _i,
        onDestinationSelected: (v) => setState(() => _i = v),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.home_outlined), selectedIcon: Icon(Icons.home, color: kGreen), label: 'الرئيسية'),
          NavigationDestination(icon: Icon(Icons.newspaper_outlined), selectedIcon: Icon(Icons.newspaper, color: kGreen), label: 'الأخبار'),
          NavigationDestination(icon: Icon(Icons.play_circle_outline), selectedIcon: Icon(Icons.play_circle, color: kGreen), label: 'فيديو'),
          NavigationDestination(icon: Icon(Icons.star_border), selectedIcon: Icon(Icons.star, color: kGreen), label: 'المفضلة'),
          NavigationDestination(icon: Icon(Icons.more_horiz), selectedIcon: Icon(Icons.more_horiz, color: kGreen), label: 'المزيد'),
        ],
      ),
    );
  }
}
