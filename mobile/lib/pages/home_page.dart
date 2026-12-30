import 'package:flutter/material.dart';

import '../api.dart';
import '../config.dart';
import '../models.dart';
import '../widgets.dart';

class HomePage extends StatefulWidget {
  const HomePage({super.key});
  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  Feed? _feed;
  bool _offline = false;
  bool _failed = false;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final r = await Api.feed();
      if (!mounted) return;
      setState(() {
        _feed = r.feed;
        _offline = r.fromCache;
        _failed = false;
      });
    } catch (_) {
      if (mounted) setState(() => _failed = true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final f = _feed;
    if (f == null) {
      if (_loading) return const Center(child: CircularProgressIndicator(color: kGreen));
      return EmptyView(_failed ? 'تعذر تحميل الأخبار. تحقق من الإنترنت.' : 'لا توجد أخبار.', onRetry: _load);
    }
    return RefreshIndicator(
      color: kGreen,
      onRefresh: _load,
      child: ListView(
        padding: const EdgeInsets.all(12),
        children: [
          if (_offline)
            Container(
              margin: const EdgeInsets.only(bottom: 10),
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(color: const Color(0xFFFFF7E0), borderRadius: BorderRadius.circular(12)),
              child: const Row(children: [
                Icon(Icons.wifi_off, size: 18, color: Color(0xFF92400E)),
                SizedBox(width: 8),
                Expanded(child: Text('أنت تتصفح النسخة المحفوظة بدون اتصال', style: TextStyle(fontSize: 12, color: Color(0xFF92400E)))),
              ]),
            ),
          if (f.breaking.isNotEmpty) _Breaking(f.breaking.first),
          if (f.isEmpty)
            const Padding(padding: EdgeInsets.only(top: 80), child: EmptyView('لا توجد أخبار منشورة حاليًا. عُد قريبًا.'))
          else ...[
            if (f.hero != null) HeroCard(f.hero!),
            const SizedBox(height: 12),
            if (f.grid.isNotEmpty) NewsGrid(f.grid),
            if (f.video != null) ...[
              const _Title('فيديو ولد ينج', Icons.videocam_outlined, kGreen),
              SizedBox(height: 230, child: NewsCard(f.video!, video: true)),
            ],
            if (f.opinions.isNotEmpty) ...[
              const _Title('أقلام وآراء', Icons.local_fire_department, kRed),
              for (final o in f.opinions.take(4))
                Card(
                  elevation: 0.5,
                  child: ListTile(
                    onTap: () => openArticle(context, o),
                    title: Text(o.title, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700)),
                    subtitle: o.author == null ? null : Text(o.author!),
                  ),
                ),
            ],
            if (f.ads.isNotEmpty) _AdBanner(f.ads.first),
          ],
        ],
      ),
    );
  }
}

class _Title extends StatelessWidget {
  final String text;
  final IconData icon;
  final Color color;
  const _Title(this.text, this.icon, this.color);
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.fromLTRB(2, 18, 2, 8),
        child: Row(children: [
          Icon(icon, color: color, size: 20),
          const SizedBox(width: 6),
          Text(text, style: TextStyle(color: color, fontWeight: FontWeight.w800, fontSize: 15)),
        ]),
      );
}

class _Breaking extends StatelessWidget {
  final Article a;
  const _Breaking(this.a);
  @override
  Widget build(BuildContext context) => GestureDetector(
        onTap: () => openArticle(context, a),
        child: Container(
          margin: const EdgeInsets.only(bottom: 10),
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
          decoration: BoxDecoration(color: const Color(0xFFFDF0F0), borderRadius: BorderRadius.circular(12)),
          child: Row(children: [
            const Icon(Icons.campaign, color: kRed, size: 18),
            const SizedBox(width: 6),
            const Text('عاجل:', style: TextStyle(color: kRed, fontWeight: FontWeight.w800, fontSize: 13)),
            const SizedBox(width: 6),
            Expanded(child: Text(a.title, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Color(0xFF7F1D1D), fontWeight: FontWeight.w600, fontSize: 13))),
          ]),
        ),
      );
}

class _AdBanner extends StatelessWidget {
  final Ad ad;
  const _AdBanner(this.ad);
  @override
  Widget build(BuildContext context) {
    if (ad.imageKey == null) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(top: 14),
      child: GestureDetector(
        onTap: ad.link == null ? null : () => openUrl(context, ad.link!.startsWith('/') ? '${Config.site}${ad.link}' : ad.link!),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(16),
          child: SizedBox(height: 110, child: Stack(fit: StackFit.expand, children: [
            RemoteImage(ad.imageKey),
            Positioned(top: 6, right: 6, child: Container(padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1), color: Colors.white70, child: const Text('إعلان', style: TextStyle(fontSize: 10)))),
          ])),
        ),
      ),
    );
  }
}
