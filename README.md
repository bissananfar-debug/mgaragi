# Mgaragi

قم بإنشاء منصة تجارة إلكترونية متعددة التجار (Multi-Vendor Marketplace) مخصصة لبيع قطع غيار السيارات والدراجات النارية في المغرب.

أريد أن تجمع المنصة بين دقة وتكامل البحث الهندسي لموقع RockAuto، وجمال وسلاسة وسهولة استخدام منصة Jumia، مع طابع مغربي محلي متكامل.

---

### 1. الهوية والتصميم العام (UI/UX)
* الواجهة: حديثة، بسيطة، وسريعة جداً (Mobile-First) تعتمد على ألوان متناسقة، أيقونات واضحة، وبطاقات منتجات منظمة.
* اللغات والدعم المحلي:
  - دعم زر التبديل بين الفرنسية (Français) والترجمة العربية/الدارجة.
  - العملة الأساسية: الدرهم المغربي (MAD / د.م.).

---

### 2. محرك البحث والتوافق (مستوحى من RockAuto)
* أداة اختيار المركبة (Fitment Selector): بارز في أعلى الموقع يسمح للمستخدم بتحديد سيارته عبر: [سنة الصنع ➔ الماركة (مثل Dacia, Renault, Peugeot, Yamaha) ➔ الموديل ➔ نوع المحرك].
* البحث برقم القطعة (OEM Number): حقل بحث سريع يدعم إدخال الرقم الأصلي للقطعة.
* شارات التوافق: ظهور إشارة خضراء "متوافق مع سيارتك" أو حمراء "غير متوافق" على كل قطعة بناءً على السيارة المحفوظة في حساب المستخدم.
* أقسام قطع الغيار:
  - قطع جديدة أصلية (Neuf d'origine).
  - قطع بديلة (Adaptable / Aftermarket).
  - قسم خاص لقطع الغيار المستعملة الموثوقة (La Casse / Occasion Certifiée).

---

### 3. تجربة التسوق والتجار (مستوحى من Jumia)
* الصفحة الرئيسية:
  - شريط بحث ذكي وشريط التوافق في الأعلى.
  - بنرات ترويجية لأبرز العروض والماركات (Bosch, Valeo, Michelin...).
  - شبكة تصنيفات مصورة (محركات، فرامل، كهرباء، إكسسوارات، قطع دراجات نارية).
* صفحة المنتج (Product Page):
  - صور عالية الجودة مع إمكانية التكبير.
  - تفاصيل المواصفات التقنية ورقم OEM.
  - اسم المجر/التجر البائع مع تقييمه وإشارة "تاجر موثوق".
  - زر إشعار التوافق مع مركبته.
* سلة التسوق وإتمام الشراء (Checkout):
  - خيارات دفع تناسب المغرب: الدفع عند الاستلام (COD)، الدفع بالبطاقة البنكية (CMI)، والدفع عبر المحافظ الإلكترونية.
  - تحديد المدن والأقاليم المغربية تلقائياً في خانة العنوان.

---

### 4. لوحات التحكم والصفحات الأساسية
* لوحة المشتري: كراجي (حفظ سياراتي)، تتبع الطلبات، وإدارة المرجعات.
* لوحة بائع قطع الغيار (Vendor Dashboard): رفع المنتجات، تحديد حالات القطع (جديدة/مستعملة)، إدارة المخزون والمبيعات.
* إضافة خيار "التوصيل + التركيب": إمكانية اختيار كراج/ميكانيكي شريك في المدينة لتوصيل القطعة إليه مباشرة للتركيب.

يرجى بناء الواجهات التفاعلية الكاملة مع المكونات الجاهزة وتوفير تجربة استعراض ممتعة وسلسة.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://mgaragi.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/03b5a828-7f83-429b-8aae-8b556bc4d98c).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
