-- Seed Categories matching the reference design tabs
INSERT OR IGNORE INTO categories (id, slug, name_ar, name_fr, name_snk, sort, active) VALUES
  (1, 'local', 'أخبار ولد ينج', 'Ould Yengé', 'Ould Yengé', 1, 1),
  (2, 'guidimakha', 'كيدي ماغا', 'Guidimakha', 'Gidimaxa', 2, 1),
  (3, 'reports', 'تقارير', 'Rapports', 'Kibaru', 3, 1),
  (4, 'society', 'مجتمع', 'Société', 'Jamaane', 4, 1),
  (5, 'culture', 'ثقافة', 'Culture', 'Taarixu', 5, 1),
  (6, 'video', 'فيديو', 'Vidéo', 'Widewo', 6, 1),
  (7, 'sports', 'رياضة', 'Sport', 'Sipoor', 7, 1),
  (8, 'environment', 'بيئة', 'Environnement', 'Gunnin', 8, 1),
  (9, 'development', 'تنمية', 'Développement', 'Tagaaxu', 9, 1);

-- Default site settings
INSERT OR IGNORE INTO settings (key, value) VALUES
  ('site_name', 'ولد ينج'),
  ('site_tagline', 'ولد ينج إنفو | نافذتك على كيدي ماغا'),
  ('live_on', '1'),
  ('live_title', 'تغطية مباشرة: متابعة ميدانية للأنشطة التنموية والبلدية في مقاطعة ولد ينج'),
  ('live_url', ''),
  ('about_text', 'موقع «ولد ينج إنفو» منصة إخبارية محلية مستقلة تسلط الضوء على أخبار مقاطعة ولد ينج وولاية كيدي ماغا، وتنقل هموم المواطنين وتطلعاتهم بمهنية ومصداقية، مع إتاحة نافذة تفاعلية للمواطنين للمساهمة في رصد الأحداث عبر خدمة «بلّغ عن خبر».'),
  ('contact_email', 'contact@ould-yenge.info'),
  ('contact_phone', '+222 00 00 00 00'),
  ('auto_delete_days', '0');
