import 'package:flutter/material.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';

import 'api.dart';
import 'models.dart';
import 'pages/article_page.dart';
import 'store.dart';

const kGreen = Color(0xFF0A5C36);
const kRed = Color(0xFFD92D20);

String relativeTime(int ms) {
  if (ms <= 0) return '';
  final d = DateTime.now().difference(DateTime.fromMillisecondsSinceEpoch(ms));
  if (d.inMinutes < 1) return 'الآن';
  if (d.inMinutes < 60) return 'منذ ${d.inMinutes} دقيقة';
  if (d.inHours < 24) return d.inHours == 1 ? 'منذ ساعة' : (d.inHours == 2 ? 'منذ ساعتين' : 'منذ ${d.inHours} ساعات');
  if (d.inDays < 30) return d.inDays == 1 ? 'منذ يوم' : (d.inDays == 2 ? 'منذ يومين' : 'منذ ${d.inDays} أيام');
  final t = DateTime.fromMillisecondsSinceEpoch(ms);
  return '${t.day}/${t.month}/${t.year}';
}

Future<void> openUrl(BuildContext context, String url) async {
  final ok = await launchUrl(Uri.parse(url), mode: LaunchMode.externalApplication);
  if (!ok && context.mounted) {
    ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تعذر فتح الرابط')));
  }
}

void shareArticle(Article a) {
  SharePlus.instance.share(ShareParams(text: '${a.title}\n${a.shareUrl}', subject: a.title));
}

void openArticle(BuildContext context, Article a) {
  Navigator.of(context).push(MaterialPageRoute(builder: (_) => ArticlePage(article: a)));
}

class RemoteImage extends StatelessWidget {
  final String? imageKey;
  final BoxFit fit;
  const RemoteImage(this.imageKey, {super.key, this.fit = BoxFit.cover});

  @override
  Widget build(BuildContext context) {
    final url = Api.mediaUrl(imageKey);
    final placeholder = Container(
      color: const Color(0xFFE8F3EC),
      alignment: Alignment.center,
      child: const Icon(Icons.newspaper, color: kGreen, size: 36),
    );
    if (url == null) return placeholder;
    return Image.network(
      url,
      fit: fit,
      width: double.infinity,
      height: double.infinity,
      loadingBuilder: (c, child, p) => p == null ? child : placeholder,
      errorBuilder: (c, e, s) => placeholder,
    );
  }
}

class CategoryChip extends StatelessWidget {
  final String? name;
  const CategoryChip(this.name, {super.key});
  @override
  Widget build(BuildContext context) {
    if (name == null) return const SizedBox.shrink();
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.95), borderRadius: BorderRadius.circular(20)),
      child: Text(name!, style: const TextStyle(color: kGreen, fontSize: 11, fontWeight: FontWeight.w800)),
    );
  }
}

class SaveButton extends StatelessWidget {
  final Article article;
  final Color? color;
  const SaveButton(this.article, {super.key, this.color});
  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: favorites,
      builder: (context, _) {
        final saved = favorites.has(article);
        return IconButton(
          visualDensity: VisualDensity.compact,
          tooltip: saved ? 'إزالة من المفضلة' : 'حفظ',
          icon: Icon(saved ? Icons.bookmark : Icons.bookmark_border, color: saved ? const Color(0xFFFBBF24) : color),
          onPressed: () => favorites.toggle(article),
        );
      },
    );
  }
}

class HeroCard extends StatelessWidget {
  final Article article;
  const HeroCard(this.article, {super.key});
  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: () => openArticle(context, article),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(16),
        child: AspectRatio(
          aspectRatio: 16 / 11,
          child: Stack(fit: StackFit.expand, children: [
            RemoteImage(article.coverKey ?? article.thumbKey),
            const DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.bottomCenter,
                  end: Alignment.topCenter,
                  colors: [Color(0xE0000000), Color(0x70000000), Color(0x10000000)],
                ),
              ),
            ),
            Positioned(
              right: 14,
              left: 14,
              bottom: 8,
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
                CategoryChip(article.categoryName),
                const SizedBox(height: 6),
                Text(article.title,
                    maxLines: 3,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.w800, height: 1.4)),
                Row(children: [
                  Text(relativeTime(article.publishedAt), style: const TextStyle(color: Colors.white70, fontSize: 12)),
                  const Spacer(),
                  IconButton(
                    visualDensity: VisualDensity.compact,
                    tooltip: 'مشاركة',
                    icon: const Icon(Icons.share, color: Colors.white, size: 20),
                    onPressed: () => shareArticle(article),
                  ),
                  SaveButton(article, color: Colors.white),
                ]),
              ]),
            ),
          ]),
        ),
      ),
    );
  }
}

class NewsCard extends StatelessWidget {
  final Article article;
  final bool video;
  const NewsCard(this.article, {super.key, this.video = false});
  @override
  Widget build(BuildContext context) {
    return Card(
      clipBehavior: Clip.antiAlias,
      margin: EdgeInsets.zero,
      elevation: 0.5,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      child: InkWell(
        onTap: () => openArticle(context, article),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          AspectRatio(
            aspectRatio: 16 / 10,
            child: Stack(fit: StackFit.expand, children: [
              RemoteImage(article.thumbKey ?? article.coverKey),
              if (video)
                const Center(
                  child: CircleAvatar(backgroundColor: Colors.white70, child: Icon(Icons.play_arrow, color: Colors.black87)),
                ),
              Positioned(bottom: 6, right: 6, child: CategoryChip(article.categoryName)),
            ]),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(10, 8, 10, 0),
            child: Text(article.title,
                maxLines: 3, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700, height: 1.4, fontSize: 13.5)),
          ),
          const Spacer(),
          Padding(
            padding: const EdgeInsets.fromLTRB(10, 0, 4, 2),
            child: Row(children: [
              Expanded(
                child: Text(relativeTime(article.publishedAt),
                    maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.grey, fontSize: 11)),
              ),
              IconButton(
                visualDensity: VisualDensity.compact,
                tooltip: 'مشاركة',
                icon: const Icon(Icons.share_outlined, size: 18),
                onPressed: () => shareArticle(article),
              ),
              SaveButton(article),
            ]),
          ),
        ]),
      ),
    );
  }
}

/// Two-column grid that sizes rows to content.
class NewsGrid extends StatelessWidget {
  final List<Article> items;
  const NewsGrid(this.items, {super.key});
  @override
  Widget build(BuildContext context) {
    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      itemCount: items.length,
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2,
        crossAxisSpacing: 10,
        mainAxisSpacing: 10,
        childAspectRatio: 0.74,
      ),
      itemBuilder: (_, i) => NewsCard(items[i], video: items[i].kind == 'video'),
    );
  }
}

class EmptyView extends StatelessWidget {
  final String message;
  final VoidCallback? onRetry;
  const EmptyView(this.message, {super.key, this.onRetry});
  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          const Icon(Icons.inbox_outlined, size: 48, color: Colors.grey),
          const SizedBox(height: 12),
          Text(message, textAlign: TextAlign.center, style: const TextStyle(color: Colors.grey)),
          if (onRetry != null) ...[
            const SizedBox(height: 12),
            OutlinedButton.icon(onPressed: onRetry, icon: const Icon(Icons.refresh), label: const Text('إعادة المحاولة')),
          ],
        ]),
      ),
    );
  }
}
