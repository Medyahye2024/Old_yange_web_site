import 'package:flutter/material.dart';

import '../api.dart';
import '../html_body.dart';
import '../models.dart';
import '../widgets.dart';

class ArticlePage extends StatefulWidget {
  final Article article;
  const ArticlePage({super.key, required this.article});
  @override
  State<ArticlePage> createState() => _ArticlePageState();
}

class _ArticlePageState extends State<ArticlePage> {
  late Article _a = widget.article;
  List<Article> _related = [];

  @override
  void initState() {
    super.initState();
    Api.article(widget.article.slug).then((r) {
      if (mounted) {
        setState(() {
          _a = r.article;
          _related = r.related;
        });
      }
    }).catchError((_) {});
  }

  @override
  Widget build(BuildContext context) {
    final yt = _a.youtubeId;
    final body = _a.body.isNotEmpty ? _a.body : (_a.summary.isNotEmpty ? '<p>${_a.summary}</p>' : '');
    return Scaffold(
      appBar: AppBar(
        actions: [
          IconButton(tooltip: 'مشاركة', icon: const Icon(Icons.share), onPressed: () => shareArticle(_a)),
          SaveButton(_a),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(14, 0, 14, 28),
        children: [
          if (yt != null)
            GestureDetector(
              onTap: () => openUrl(context, _a.videoUrl!),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(14),
                child: AspectRatio(
                  aspectRatio: 16 / 9,
                  child: Stack(fit: StackFit.expand, children: [
                    RemoteImage(_a.coverKey ?? 'https://i.ytimg.com/vi/$yt/hqdefault.jpg'),
                    const Center(child: CircleAvatar(radius: 28, backgroundColor: kRed, child: Icon(Icons.play_arrow, color: Colors.white, size: 34))),
                  ]),
                ),
              ),
            )
          else
            ClipRRect(
              borderRadius: BorderRadius.circular(14),
              child: AspectRatio(aspectRatio: 16 / 10, child: RemoteImage(_a.coverKey ?? _a.thumbKey)),
            ),
          const SizedBox(height: 12),
          Wrap(spacing: 8, runSpacing: 4, crossAxisAlignment: WrapCrossAlignment.center, children: [
            if (_a.categoryName != null)
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                decoration: BoxDecoration(color: kGreen.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(20)),
                child: Text(_a.categoryName!, style: const TextStyle(color: kGreen, fontWeight: FontWeight.w800, fontSize: 12)),
              ),
            if (_a.isBreaking) const Text('عاجل', style: TextStyle(color: kRed, fontWeight: FontWeight.w800, fontSize: 12)),
            Text(relativeTime(_a.publishedAt), style: const TextStyle(color: Colors.grey, fontSize: 12)),
            if (_a.author != null) Text('• ${_a.author}', style: const TextStyle(color: Colors.grey, fontSize: 12)),
          ]),
          const SizedBox(height: 10),
          Text(_a.title, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800, height: 1.45)),
          if (_a.summary.isNotEmpty && _a.body.isNotEmpty) ...[
            const SizedBox(height: 10),
            Container(
              padding: const EdgeInsetsDirectional.only(start: 10),
              decoration: const BoxDecoration(border: BorderDirectional(start: BorderSide(color: kGreen, width: 4))),
              child: Text(_a.summary, style: const TextStyle(fontSize: 15, height: 1.7, fontWeight: FontWeight.w600)),
            ),
          ],
          const SizedBox(height: 8),
          Row(children: [
            FilledButton.icon(
              style: FilledButton.styleFrom(backgroundColor: const Color(0xFF25D366)),
              onPressed: () => openUrl(context, 'https://wa.me/?text=${Uri.encodeComponent('${_a.title}\n${_a.shareUrl}')}'),
              icon: const Icon(Icons.chat, size: 18),
              label: const Text('واتساب'),
            ),
            const SizedBox(width: 8),
            OutlinedButton.icon(onPressed: () => shareArticle(_a), icon: const Icon(Icons.share, size: 18), label: const Text('مشاركة')),
          ]),
          if (body.isNotEmpty) HtmlBody(html: body, onLink: (url) => openUrl(context, url)),
          if (_a.gallery.length > 1) ...[
            const SizedBox(height: 8),
            const Text('معرض الصور', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15)),
            const SizedBox(height: 8),
            GridView.count(
              crossAxisCount: 2,
              crossAxisSpacing: 8,
              mainAxisSpacing: 8,
              childAspectRatio: 16 / 10,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              children: [
                for (final k in _a.gallery)
                  ClipRRect(borderRadius: BorderRadius.circular(10), child: RemoteImage(k)),
              ],
            ),
          ],
          if (_related.isNotEmpty) ...[
            const SizedBox(height: 20),
            const Text('أخبار ذات صلة', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
            const SizedBox(height: 8),
            NewsGrid(_related),
          ],
        ],
      ),
    );
  }
}
