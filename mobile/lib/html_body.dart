import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:html/dom.dart' as dom;
import 'package:html/parser.dart' as html_parser;

import 'api.dart';

const _blockTags = {
  'p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'blockquote', 'img', 'figure', 'section', 'article',
};

/// Small dependency-free renderer for the HTML our admin editor produces.
class HtmlBody extends StatelessWidget {
  final String html;
  final void Function(String url) onLink;
  const HtmlBody({super.key, required this.html, required this.onLink});

  @override
  Widget build(BuildContext context) {
    final base = DefaultTextStyle.of(context).style.copyWith(fontSize: 16, height: 1.9);
    final frag = html_parser.parseFragment(html);
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: _blocks(context, frag.nodes, base));
  }

  List<Widget> _blocks(BuildContext context, List<dom.Node> nodes, TextStyle style) {
    final out = <Widget>[];
    var spans = <InlineSpan>[];

    void flush() {
      final text = spans.map((s) => s.toPlainText()).join().trim();
      if (text.isNotEmpty) {
        out.add(Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: Text.rich(TextSpan(children: spans, style: style)),
        ));
      }
      spans = <InlineSpan>[];
    }

    for (final n in nodes) {
      if (n is dom.Element && _blockTags.contains(n.localName)) {
        flush();
        switch (n.localName) {
          case 'ul':
          case 'ol':
            var i = 0;
            for (final li in n.children.where((e) => e.localName == 'li')) {
              i++;
              out.add(Padding(
                padding: const EdgeInsetsDirectional.only(start: 8, bottom: 6),
                child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(n.localName == 'ol' ? '$i.' : '•', style: style),
                  const SizedBox(width: 8),
                  Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: _blocks(context, li.nodes, style))),
                ]),
              ));
            }
          case 'h1' || 'h2' || 'h3' || 'h4' || 'h5' || 'h6':
            out.add(Padding(
              padding: const EdgeInsets.only(top: 8, bottom: 8),
              child: Text.rich(TextSpan(
                children: _inlineAll(n.nodes, style.copyWith(fontWeight: FontWeight.w800, fontSize: 19, height: 1.5)),
              )),
            ));
          case 'blockquote':
            out.add(Container(
              margin: const EdgeInsets.only(bottom: 10),
              padding: const EdgeInsetsDirectional.only(start: 10),
              decoration: const BoxDecoration(border: BorderDirectional(start: BorderSide(color: Color(0xFF0A5C36), width: 3))),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: _blocks(context, n.nodes, style)),
            ));
          case 'img':
            final src = n.attributes['src'];
            final url = src == null ? null : Api.mediaUrl(src);
            if (url != null) {
              out.add(Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: ClipRRect(borderRadius: BorderRadius.circular(10), child: Image.network(url, errorBuilder: (_, _, _) => const SizedBox.shrink())),
              ));
            }
          default:
            out.addAll(_blocks(context, n.nodes, style));
        }
      } else {
        spans.addAll(_inline(n, style));
      }
    }
    flush();
    return out;
  }

  List<InlineSpan> _inlineAll(List<dom.Node> nodes, TextStyle style) => [for (final n in nodes) ..._inline(n, style)];

  List<InlineSpan> _inline(dom.Node n, TextStyle style) {
    if (n is dom.Text) {
      final t = n.text.replaceAll('\u00a0', ' ').replaceAll(RegExp(r'\s*\n\s*'), ' ');
      return t.isEmpty ? const [] : [TextSpan(text: t)];
    }
    if (n is! dom.Element) return const [];
    switch (n.localName) {
      case 'br':
        return const [TextSpan(text: '\n')];
      case 'b' || 'strong':
        return [TextSpan(style: style.copyWith(fontWeight: FontWeight.w800), children: _inlineAll(n.nodes, style))];
      case 'i' || 'em':
        return [TextSpan(style: style.copyWith(fontStyle: FontStyle.italic), children: _inlineAll(n.nodes, style))];
      case 'a':
        final href = n.attributes['href'];
        return [
          TextSpan(
            style: style.copyWith(color: const Color(0xFF0A5C36), decoration: TextDecoration.underline),
            recognizer: href == null ? null : (TapGestureRecognizer()..onTap = () => onLink(href)),
            children: _inlineAll(n.nodes, style),
          ),
        ];
      case 'script' || 'style':
        return const [];
      default:
        return _inlineAll(n.nodes, style);
    }
  }
}
