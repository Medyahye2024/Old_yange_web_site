import 'package:flutter/material.dart';

import '../api.dart';
import '../config.dart';
import '../widgets.dart';

class MorePage extends StatefulWidget {
  const MorePage({super.key});
  @override
  State<MorePage> createState() => _MorePageState();
}

class _MorePageState extends State<MorePage> {
  Map<String, String> _s = {};

  @override
  void initState() {
    super.initState();
    Api.feedShared().then((r) {
      if (mounted) setState(() => _s = r.feed.settings);
    }).catchError((_) {});
  }

  @override
  Widget build(BuildContext context) {
    final email = _s['contact_email'];
    final phone = _s['contact_phone'];
    return ListView(
      padding: const EdgeInsets.all(14),
      children: [
        _card('من نحن', Icons.info_outline,
            Text(_s['about_text'] ?? 'موقع «ولد ينج إنفو» منصة إخبارية محلية مستقلة.', style: const TextStyle(height: 1.8))),
        _card(
          'اتصل بنا',
          Icons.mail_outline,
          Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            if (email != null && email.isNotEmpty)
              ListTile(contentPadding: EdgeInsets.zero, leading: const Icon(Icons.email, color: kGreen), title: Text(email), onTap: () => openUrl(context, 'mailto:$email')),
            if (phone != null && phone.isNotEmpty)
              ListTile(contentPadding: EdgeInsets.zero, leading: const Icon(Icons.phone, color: kGreen), title: Text(phone, textDirection: TextDirection.ltr), onTap: () => openUrl(context, 'tel:${phone.replaceAll(' ', '')}')),
          ]),
        ),
        _card(
          'فريق العمل',
          Icons.groups_outlined,
          const Text(
            'Mohamedyahye/didy/oubeid\nهاتف: 37439607\nمهندس برمجة وأمن سيبراني — عمل على تطوير هذا المشروع (الموقع والتطبيق والحماية)\n\nAbdellahi El housseine Ahmed Dekle\nالجانب القراري في المشروع',
            style: TextStyle(height: 1.8),
          ),
        ),
        _card(
          'سياسة الخصوصية',
          Icons.shield_outlined,
          const Text(
            'يحترم «ولد ينج إنفو» خصوصية زواره ومراسليه؛ لا تُنشر بيانات التواصل أو الإحداثيات الدقيقة للمبلّغين أبدًا، وتُحفظ قائمة المفضلة على جهازك فقط.',
            style: TextStyle(height: 1.8),
          ),
        ),
        Card(
          child: Column(children: [
            ListTile(leading: const Icon(Icons.language, color: kGreen), title: const Text('فتح الموقع في المتصفح'), onTap: () => openUrl(context, Config.site)),
            const Divider(height: 1),
            ListTile(leading: const Icon(Icons.admin_panel_settings_outlined, color: kGreen), title: const Text('لوحة الإدارة (للمدير)'), onTap: () => openUrl(context, '${Config.site}/admin')),
          ]),
        ),
        const SizedBox(height: 10),
        const Center(child: Text('الإصدار ${Config.appVersion}', style: TextStyle(color: Colors.grey, fontSize: 12))),
      ],
    );
  }

  Widget _card(String title, IconData icon, Widget child) => Card(
        margin: const EdgeInsets.only(bottom: 12),
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [Icon(icon, color: kGreen, size: 20), const SizedBox(width: 6), Text(title, style: const TextStyle(color: kGreen, fontWeight: FontWeight.w800))]),
            const SizedBox(height: 8),
            child,
          ]),
        ),
      );
}
