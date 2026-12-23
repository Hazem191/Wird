# وِرد

تطبيق أندرويد عربي لحفظ القرآن الكريم ومراجعته: خطة يومية على الوقت المتاح، ومراجعة متباعدة (1·3·7·14·30·60 يومًا) يُحدّد موعدها التالي تقييمُ المستخدم بعد كل مراجعة. يعمل بالكامل بدون إنترنت، وكل بيانات الحفظ محفوظة على الجهاز.

## التقنيات

- **أندرويد أصلي بسيط**: نشاط واحد (`MainActivity`) يستضيف `WebView`، مع `ReminderReceiver` و`BootReceiver` للتذكيرات اليومية.
- **الواجهة**: HTML + CSS + JavaScript خام (بدون أي إطار عمل ولا خطوة بناء للواجهة) — تطبيق صفحة واحدة بتوجيه داخلي عبر الـhash.
- **بدون Gradle**: البناء عبر `aapt2` ثم `javac` ثم `d8` ثم `zipalign` ثم `apksigner` (سكربت `build.sh`).
- **التخزين**: `localStorage` داخل الـWebView — لا حسابات ولا سيرفرات ولا تتبّع.
- **نص المصحف**: النص العثماني مضمَّن داخل `data/quran.js` (6236 آية) ليعمل دون اتصال.

## هيكل المشروع

```
android/
  AndroidManifest.xml        إعدادات التطبيق والصلاحيات (إشعارات، إعادة التشغيل، wake lock)
  java/com/wird/app/
    MainActivity.java        الـWebView + جسر التذكيرات
    ReminderReceiver.java    استقبال تنبيهات التذكير
    BootReceiver.java        إعادة جدولة التذكيرات بعد إعادة التشغيل
  res/                       الأيقونة (adaptive icon) والألوان والسمات
  assets/www/                الواجهة كاملة
    index.html
    css/app.css
    js/core.js               أدوات مساعدة + التخزين
    js/engine.js             محرّك الحفظ والمراجعة (الجدولة، التقييم، الموازنة)
    js/views.js              الشاشات الأساسية
    js/views2.js             الشاشات المتقدمة (التقدم، الإعدادات، المتشابهات…)
    js/app.js                التوجيه والأحداث
    js/dev.js                بيانات تجريبية للعرض فقط (?demo=1) — لا تُستخدم في الإصدار
    data/quran.js            نص المصحف (6236 آية)
    fonts/                   Amiri + Noto Sans Arabic
build.sh                     سكربت البناء والتوقيع
design-icon-master.png       المصدر الأصلي لأيقونة التطبيق
```

## البناء

المتطلبات: JDK 11+، وAndroid SDK build-tools (فيه `aapt2`, `d8`, `zipalign`, `apksigner`)، و`android.jar` لـAPI 33.

```bash
export JAVA_HOME=/path/to/jdk
export BT=/path/to/sdk/build-tools/33.0.0
export PLAT=/path/to/sdk/platforms/android-33/android.jar
export KS_FILE=/path/to/your-release.jks
export KS_PASS='***'
export KEY_PASS='***'          # اختياري إن كان نفسه
./build.sh 2 1.1.0             # versionCode ثم versionName
```

الناتج: `wird-1.1.0.apk` موقَّع وجاهز للتثبيت.

## التوقيع

الـkeystore غير مضمَّن في المستودع. أنشئ واحدًا خاصًا بك:

```bash
keytool -genkeypair -v -keystore release.jks -keyalg RSA -keysize 2048 \
        -validity 10000 -alias wird
```

واحتفظ به: تحديثات التطبيق بعد النشر لازم تكون موقَّعة بنفس المفتاح.

## ملاحظات

- التطبيق لا يطلب أي صلاحية شبكة، ولا يرسل أي بيانات خارج الجهاز.
- `dev.js` ملف تجريبي لتوليد شاشات مليانة بيانات (`index.html?demo=1`)؛ يمكن حذفه من نسخة الإنتاج دون أثر على بقية الكود.

## المصادر والشكر

- نص القرآن الكريم: مشروع **Tanzil** (tanzil.net) — راجع شروط الاستخدام على موقعهم قبل إعادة التوزيع.
- الخطوط: **Amiri** و**Noto Sans Arabic**، كلاهما برخصة SIL Open Font License.
