# عهدنا

تطبيق ويب (PWA) خاص بشخصين يحسبون مع بعض **زيارة عاشوراء** و**دعاء العهد**. لكل واحد حساب وصورة شخصية، وكل قراءة توصل للثاني مباشرة.

**التقنيات:** Next.js 15 (تصدير ثابت) · TypeScript · Tailwind CSS v4 · Firebase (Google Sign-In + Firestore + Hosting)

**بدون SQL وبدون سيرفر:** البيانات مستندات في Firestore، والحماية ملف قواعد واحد (`firestore.rules`) فيه إيميلاتكم الاثنين. كل شي يشتغل على خطة Firebase المجانية (Spark).

## المميزات

- الدخول بحساب Google، والتطبيق مقفول على إيميلين بس.
- زر لكل واحد يسجّل فيه قراءته اليوم، ولو قرأ أكثر من مرة يقدر يزيد العدد.
- **مسبحة الأربعين:** ٤٠ خرزة لكل ورد. نصف الخرزة لك ونصفها لشريكك، والرقم في الوسط يوضح كم يوم قرأتوا فيه الاثنين.
- إحصائيات لكل شخص: مجموع القراءات، والأيام المتتالية، وجدول آخر أسبوعين.
- **عدّاد اللعن والسلام** (١٠٠ + ١٠٠) يحفظ التقدّم على الجهاز. لما يكتمل، تقدر تسجّل الزيارة منه مباشرة.
- **المناسبات الدينية:** مواليد ووفيات المعصومين عليهم السلام والأعياد وليالي القدر، مع عدّ تنازلي. التاريخ الميلادي ينحسب تلقائياً كل سنة.
- ضبط التاريخ الهجري حسب رؤية الهلال (±٢ يوم)، ويتشارك بينكم.
- صورة شخصية تتصغّر على الجهاز لـ 256px وتنحفظ داخل Firestore، فما يحتاج Firebase Storage (اللي يتطلب خطة مدفوعة).
- تحديث مباشر، ويشتغل بدون نت ويتزامن لما يرجع الاتصال (كاش Firestore).
- **تذكير دعاء العهد كل صبح:** إشعار على الجوال في الوقت اللي تختاره، وما يوصل إذا قد قرأته. وإذا شريكك قرأ قبلك، الرسالة تقول لك. وفيه بديل «إضافة للتقويم» لأي جوال.
- يتنزّل على الجوال مثل التطبيق، ويدعم الوضع الليلي.

## الإعداد (مرة وحدة، حوالي ١٠ دقائق)

1. **أنشئ مشروع** في [console.firebase.google.com](https://console.firebase.google.com) (Google Analytics مو ضروري).
2. **تسجيل الدخول:** Build → Authentication → Get started → Sign-in method → **Google** → Enable.
3. **قاعدة البيانات:** Build → Firestore Database → Create database → **Production mode** → اختر أقرب موقع لكم.
4. **قواعد الحماية:** افتح `firestore.rules` وغيّر الإيميلين `first.person@gmail.com` و`second.person@gmail.com` لإيميلاتكم (بحروف صغيرة). بعدها انسخ الملف كامل والصقه في Firestore → **Rules** → Publish.
5. **مفاتيح التطبيق:** Project settings → General → Your apps → أيقونة الويب `</>` → سجّل التطبيق → انسخ القيم:
   ```bash
   cp .env.example .env.local   # وعبّي القيم الأربع
   ```
6. **التشغيل محلياً:**
   ```bash
   npm install
   npm run dev                  # http://localhost:3000
   ```

## النشر على Firebase Hosting (مجاني)

```bash
npx firebase login
npx firebase use --add          # اختر مشروعك
npm run deploy                  # يبني الموقع وينشره مع قواعد الحماية
```

الرابط يكون `https://PROJECT-ID.web.app`. افتحه في الجوال ← مشاركة ← **إضافة إلى الشاشة الرئيسية**.

> لو نشرتوه على استضافة ثانية (Vercel مثلاً)، أضيفوا الدومين في Authentication → Settings → **Authorized domains**، وإلا ما يشتغل تسجيل الدخول.

## تذكير الصبح (اختياري، مجاني)

الإشعارات ترسلها **GitHub Actions** كل ٣٠ دقيقة (`.github/workflows/reminders.yml`) عن طريق Firebase Cloud Messaging. اخترنا هالطريقة لأن الدوال المجدولة في Firebase تحتاج الخطة المدفوعة.

1. **مفتاح الإشعارات:** Project settings → Cloud Messaging → Web Push certificates → **Generate key pair**. حط المفتاح في `NEXT_PUBLIC_FIREBASE_VAPID_KEY`، وحط `messagingSenderId` (من Project settings → General) في `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`، وبعدها انشر من جديد.
2. **حساب الخدمة:** Project settings → Service accounts → **Generate new private key**. ينزل ملف JSON، **لا ترفعه على GitHub**.
3. **ارفع المشروع على GitHub،** ومن الريبو: Settings → Secrets and variables → Actions → New repository secret. الاسم `FIREBASE_SERVICE_ACCOUNT`، والقيمة محتوى ملف JSON كامل.
4. **في التطبيق:** من «حسابي» ← تذكير الصبح، اختر الوقت واضغط «فعّل التذكير على هذا الجهاز». سوّها على جوالك وجوال شريكك.
   - **في الآيفون:** لازم تضيف التطبيق للشاشة الرئيسية أول (iOS 16.4 أو أحدث)، وتفتحه من الأيقونة، وبعدها تفعّل التذكير.
5. **للتجربة:** من الريبو: Actions → «تذكير دعاء العهد» → Run workflow.

ملاحظات:
- التذكير يوصل خلال نص ساعة من الوقت المختار، لأن GitHub يشغّل الجدولة كل ٣٠ دقيقة وأحياناً يتأخر شوي.
- في الريبو الخاص، GitHub يعطي ٢٠٠٠ دقيقة مجانية بالشهر، والتذكير يستهلك تقريباً ١٥٠٠. لو الريبو عام فهو بدون حد. ولو تبي تقلل الاستهلاك، غيّر الـ cron لأوقات الصبح بس، مثلاً: `7,37 0-4 * * *` بتوقيت UTC.
- السكربت بعد يحذف الأجهزة اللي ما عادت صالحة.
- تجربة بدون إرسال حقيقي: `cd reminders && npm i && DRY_RUN=1 NOW=2026-12-07T02:40:00Z FIREBASE_SERVICE_ACCOUNT="$(cat key.json)" node send.mjs`

## شكل البيانات (Firestore)

| المسار | المحتوى | مين يكتب |
|---|---|---|
| `users/{uid}` | `name`، `photo` (JPEG data URL)، `updatedAt` | صاحب الحساب بس |
| `readings/{uid}_{kind}_{day}` | `uid`، `kind` (`ashura`/`ahd`)، `day` (`YYYY-MM-DD`)، `count` (1-100) | صاحب القراءة بس |
| `settings/shared` | `cycleStart`، `hijriOffset` (-2..2) | أنتم الاثنين |
| `reminders/{uid}` | `enabled`، `time` (`HH:MM`)، `tz`، `tokens` (≤٥ أجهزة) | صاحبه بس (ومحد غيره يقرأه) |
| `reminderState/{uid}` | `lastSent` | سكربت التذكير بس |

القواعد تشيك على كل حقل: نوعه، حجمه، وإن معرّف المستند مطابق لمحتواه. أي حساب غير الإيميلين، أو إيميل غير مؤكّد، ما يقرأ ولا يكتب شي.

## الاختبار والتطوير المحلي

- **محاكي Firebase** (بدون ما تلمسون المشروع الحقيقي، يحتاج Java):
  ```bash
  npm run emulators                                # نافذة
  NEXT_PUBLIC_USE_EMULATORS=1 npm run dev          # نافذة ثانية
  ```
  في وضع المحاكي، استخدموا الإيميلات المكتوبة في `firestore.rules`.
- **اختبار قواعد الحماية:** `tests/rules.test.mjs` فيه 35 حالة، وطريقة تشغيله مكتوبة أول الملف.

## بنية المشروع

```
firestore.rules                     قواعد الحماية (إيميلاتكم هنا)
firebase.json                       إعداد Hosting و Rules و المحاكي
src/lib/firebase.ts                 تهيئة Firebase + المحاكي
src/lib/types.ts                    أنواع البيانات
src/lib/dates.ts                    أيام محلية YYYY-MM-DD + هجري
src/lib/stats.ts                    المجاميع والأيام المتتالية
src/lib/occasions.ts                قائمة المناسبات + تحويل هجري/ميلادي
src/app/globals.css                 الألوان والوضع الليلي والكلاسات المشتركة
src/components/AuthGate.tsx         صفحة الدخول بحساب Google
src/components/AppData.tsx          الاشتراك المباشر في Firestore + الكتابة
src/components/BeadRing.tsx         مسبحة الأربعين (SVG)
src/app/(app)/                      الرئيسية، المناسبات، العدّاد، حسابي
src/lib/reminders.ts                تفعيل الإشعارات + ملف التقويم
public/sw.js                        Service worker يعرض الإشعار
reminders/send.mjs                  سكربت الإرسال (GitHub Actions)
tests/rules.test.mjs                اختبار قواعد الحماية
```

## ملاحظات

- اليوم يُحسب حسب توقيت الجهاز، فالقراءة تنحسب على يومكم أنتم مهما كان توقيت السيرفر.
- التاريخ الهجري بتقويم أم القرى، وتقدرون تعدّلونه من صفحة المناسبات.
- تواريخ المناسبات على المشهور، والتواريخ اللي فيها أكثر من رواية مذكورة جنبها. للتعديل: `src/lib/occasions.ts`.
- نصوص الزيارة والدعاء مو داخل التطبيق. اقرؤوها من مفاتيح الجنان أو مصدر موثوق.
