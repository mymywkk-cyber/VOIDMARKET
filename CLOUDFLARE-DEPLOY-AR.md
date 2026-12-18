# نشر VOIDMARKET على Cloudflare Workers

تم تجهيز المشروع ليستضيف تطبيق TanStack Start على **Cloudflare Workers** مع إبقاء ملفات التصميم والواجهات كما هي.

## 1) قبل النشر

- أنشئ Worker باسم `voidmarket-store` أو غيّر الاسم في `wrangler.jsonc`.
- جهّز مشروع Supabase المتوافق مع قاعدة البيانات الحالية. قيم `.env` الموجودة في نسخة Lovable ليست بديلاً عن مفتاح `service_role`.
- لا ترفع `.env` أو `.dev.vars` إلى GitHub.

## 2) إعداد أسرار Worker

من مجلد المشروع نفّذ الأوامر التالية، وأدخل القيمة عند طلبها:

```bash
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_PUBLISHABLE_KEY
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put CRYPTODAX_API_KEY
```

إذا وفّر CryptoDAX مفتاح توقيع Webhook، أضفه أيضاً:

```bash
npx wrangler secret put CRYPTODAX_WEBHOOK_SECRET
```

إشعارات Telegram اختيارية، ولا تعمل إلا بعد إضافة المتغيرات الثلاثة الخاصة بها.

## 3) إعداد واجهة المتصفح

قيم `VITE_SUPABASE_URL` و`VITE_SUPABASE_PUBLISHABLE_KEY` تُضمّن وقت البناء داخل الواجهة. حدّثهما في `.env` إلى رابط مشروع Supabase الحقيقي ومفتاحه العام قبل البناء. لا تضع `SUPABASE_SERVICE_ROLE_KEY` أو `CRYPTODAX_API_KEY` ضمن أي متغير يبدأ بـ `VITE_`.

## 4) قاعدة البيانات

طبّق ملفات SQL الموجودة في `drizzle/migrations/` على قاعدة بيانات المشروع بالترتيب، وتأكد من وجود bucket خاص باسم `product-files` في Supabase Storage. لا تجعل هذا الـ bucket عاماً.

## 5) البناء والنشر

```bash
npm install
npm run build
npx wrangler deploy
```

بعد النشر، اربط الدومين من Cloudflare Dashboard > Workers & Pages > voidmarket-store > Settings > Domains & Routes.

## 6) CryptoDAX

في لوحة CryptoDAX، أضف عنوان الدومين المنشور إلى الدومينات المسموح بها، واضبط Webhook URL على:

`https://YOUR-DOMAIN/api/public/cryptodax-webhook`

يُنشأ رابط الـ callback تلقائياً باستخدام الدومين الذي يفتح منه العميل صفحة الدفع. اختبر فاتورة فعلية صغيرة بعد التأكد من حد الدفع الأدنى الموجود في المتجر.

## ملاحظات مهمة

- لا يمكن إكمال مفاتيح Supabase وCryptoDAX تلقائياً؛ يجب إدخالها من حساباتك كـ Worker secrets.
- لا يمكن تأكيد نجاح الدفع أو تسليم المخزون قبل اختبار الاتصال الفعلي بقاعدة البيانات وبوابة CryptoDAX.
- قسم TikTok في هذا المشروع يعتمد على مخزون بيانات/حسابات يضيفها المدير، وليس اتصالاً تلقائياً بخدمة شحن TikTok الرسمية.
