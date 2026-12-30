import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import 'package:image_picker/image_picker.dart';

import '../api.dart';
import '../config.dart';
import '../widgets.dart';

class ReportPage extends StatefulWidget {
  const ReportPage({super.key});
  @override
  State<ReportPage> createState() => _ReportPageState();
}

class _ReportPageState extends State<ReportPage> {
  final _desc = TextEditingController();
  final _place = TextEditingController();
  final _name = TextEditingController();
  final _contact = TextEditingController();
  final _picker = ImagePicker();
  final List<Uint8List> _photos = [];
  double? _lat, _lng, _acc;
  bool _locating = false;
  bool _terms = false;
  bool _sending = false;
  String? _error;
  int? _doneId;

  @override
  void dispose() {
    for (final c in [_desc, _place, _name, _contact]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _pick(ImageSource src) async {
    if (_photos.length >= 3) return;
    try {
      final f = await _picker.pickImage(source: src, maxWidth: 1280, imageQuality: 60);
      if (f == null) return;
      final bytes = await f.readAsBytes();
      if (bytes.length > 1024 * 1024) {
        setState(() => _error = 'الصورة كبيرة جدًا (أكثر من 1 MB). اختر صورة أصغر.');
        return;
      }
      setState(() {
        _photos.add(bytes);
        _error = null;
      });
    } catch (_) {
      setState(() => _error = 'تعذر الوصول إلى الصورة. تحقق من أذونات الكاميرا.');
    }
  }

  Future<void> _locate() async {
    setState(() {
      _locating = true;
      _error = null;
    });
    try {
      if (!await Geolocator.isLocationServiceEnabled()) throw 'خدمة الموقع مغلقة. فعّلها أو اكتب المكان يدويًا.';
      var p = await Geolocator.checkPermission();
      if (p == LocationPermission.denied) p = await Geolocator.requestPermission();
      if (p == LocationPermission.denied || p == LocationPermission.deniedForever) {
        throw 'لم يُمنح إذن الموقع. يمكنك كتابة المكان يدويًا.';
      }
      final pos = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(accuracy: LocationAccuracy.high, timeLimit: Duration(seconds: 15)),
      );
      setState(() {
        _lat = pos.latitude;
        _lng = pos.longitude;
        _acc = pos.accuracy;
      });
    } catch (e) {
      setState(() => _error = e is String ? e : 'تعذر تحديد الموقع. اكتب المكان يدويًا.');
    } finally {
      if (mounted) setState(() => _locating = false);
    }
  }

  Future<void> _submit() async {
    if (_desc.text.trim().length < 5) {
      setState(() => _error = 'يرجى كتابة وصف واضح للخبر (5 أحرف على الأقل).');
      return;
    }
    if (!_terms) {
      setState(() => _error = 'يرجى الموافقة على شروط الاستخدام.');
      return;
    }
    setState(() {
      _sending = true;
      _error = null;
    });
    try {
      final keys = <String>[];
      if (_photos.isNotEmpty) {
        final token = await Api.reportToken();
        for (final b in _photos) {
          keys.add(await Api.uploadReportImage(b, token));
        }
      }
      final id = await Api.submitReport(
        description: _desc.text.trim(),
        placeText: _place.text.trim().isEmpty ? null : _place.text.trim(),
        name: _name.text.trim().isEmpty ? null : _name.text.trim(),
        contact: _contact.text.trim().isEmpty ? null : _contact.text.trim(),
        lat: _lat,
        lng: _lng,
        accuracy: _acc,
        mediaKeys: keys,
      );
      setState(() => _doneId = id);
    } on ApiException catch (e) {
      if (e.status == 403) {
        // The site turned on its anti-spam check; the browser form can solve it.
        if (mounted) _askWeb();
      } else {
        setState(() => _error = e.message);
      }
    } catch (e) {
      setState(() => _error = Api.isNetworkError(e) ? 'لا يوجد اتصال بالإنترنت.' : 'حدث خطأ أثناء الإرسال. حاول مرة أخرى.');
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  void _askWeb() {
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('التحقق من الأمان'),
        content: const Text('يتطلب الموقع الآن تحققًا إضافيًا. أرسل بلاغك من نموذج الموقع في المتصفح.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إلغاء')),
          FilledButton(
            onPressed: () {
              Navigator.pop(ctx);
              openUrl(context, '${Config.site}/report');
            },
            child: const Text('فتح النموذج'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_doneId != null) {
      return Scaffold(
        appBar: AppBar(title: const Text('بلّغ عن خبر')),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(28),
            child: Column(mainAxisSize: MainAxisSize.min, children: [
              const Icon(Icons.check_circle, color: kGreen, size: 64),
              const SizedBox(height: 12),
              const Text('شكرًا، سنراجع بلاغك', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
              const SizedBox(height: 6),
              Text('رقم البلاغ #$_doneId', style: const TextStyle(color: Colors.grey)),
              const SizedBox(height: 20),
              FilledButton(onPressed: () => Navigator.pop(context), child: const Text('العودة للرئيسية')),
            ]),
          ),
        ),
      );
    }
    return Scaffold(
      appBar: AppBar(title: const Text('بلّغ عن خبر')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          const Text('الصور (حتى 3)', style: TextStyle(fontWeight: FontWeight.w800)),
          const SizedBox(height: 8),
          Wrap(spacing: 8, runSpacing: 8, children: [
            for (var i = 0; i < _photos.length; i++)
              Stack(children: [
                ClipRRect(borderRadius: BorderRadius.circular(10), child: Image.memory(_photos[i], width: 90, height: 90, fit: BoxFit.cover)),
                Positioned(
                  top: 0,
                  left: 0,
                  child: InkWell(
                    onTap: () => setState(() => _photos.removeAt(i)),
                    child: const CircleAvatar(radius: 11, backgroundColor: kRed, child: Icon(Icons.close, size: 14, color: Colors.white)),
                  ),
                ),
              ]),
            if (_photos.length < 3) ...[
              OutlinedButton.icon(onPressed: () => _pick(ImageSource.camera), icon: const Icon(Icons.photo_camera), label: const Text('كاميرا')),
              OutlinedButton.icon(onPressed: () => _pick(ImageSource.gallery), icon: const Icon(Icons.photo_library), label: const Text('المعرض')),
            ],
          ]),
          const SizedBox(height: 16),
          OutlinedButton.icon(
            onPressed: _locating ? null : _locate,
            icon: _locating ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2)) : const Icon(Icons.my_location),
            label: Text(_lat == null ? 'حدّد موقعي تلقائيًا' : 'تم تحديد موقعك (± ${_acc?.round()} م)'),
          ),
          const SizedBox(height: 10),
          TextField(controller: _place, decoration: const InputDecoration(labelText: 'القرية / الحي / المعلم (اختياري)', border: OutlineInputBorder())),
          const SizedBox(height: 12),
          TextField(
            controller: _desc,
            maxLines: 5,
            maxLength: 1000,
            decoration: const InputDecoration(labelText: 'وصف الخبر *', alignLabelWithHint: true, border: OutlineInputBorder()),
          ),
          const SizedBox(height: 4),
          const Text('بيانات التواصل (اختيارية — لن تُنشر)', style: TextStyle(fontWeight: FontWeight.w800)),
          const SizedBox(height: 8),
          TextField(controller: _name, decoration: const InputDecoration(labelText: 'الاسم', border: OutlineInputBorder())),
          const SizedBox(height: 10),
          TextField(controller: _contact, keyboardType: TextInputType.phone, decoration: const InputDecoration(labelText: 'رقم الهاتف', border: OutlineInputBorder())),
          CheckboxListTile(
            contentPadding: EdgeInsets.zero,
            controlAffinity: ListTileControlAffinity.leading,
            value: _terms,
            onChanged: (v) => setState(() => _terms = v ?? false),
            title: const Text('أوافق على شروط الاستخدام وأن البلاغ يخضع للمراجعة قبل أي نشر.', style: TextStyle(fontSize: 13)),
          ),
          if (_error != null) Padding(padding: const EdgeInsets.only(bottom: 8), child: Text(_error!, style: const TextStyle(color: kRed, fontWeight: FontWeight.w600))),
          FilledButton(
            style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(50)),
            onPressed: _sending ? null : _submit,
            child: _sending ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)) : const Text('إرسال البلاغ', style: TextStyle(fontWeight: FontWeight.w800)),
          ),
        ],
      ),
    );
  }
}
