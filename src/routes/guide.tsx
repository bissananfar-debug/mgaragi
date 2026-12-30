import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { Camera, CheckCircle2, ClipboardCheck, IdCard, Monitor, Smartphone, Sparkles, Store, TriangleAlert, UserPlus, Car, Tag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SITE_URL } from '@/lib/site';
import { useStore } from '@/lib/store';

export const Route = createFileRoute('/guide')({
  head: () => ({
    meta: [
      { title: 'دليل البائع · Guide vendeur — Garagima' },
      { name: 'description', content: 'كيف تسجل في كراجي المغرب وتضيف قطع الغيار بالذكاء الاصطناعي من الهاتف أو الحاسوب.' },
    ],
    links: [{ rel: 'canonical', href: `${SITE_URL}/guide` }],
  }),
  component: Guide,
});

type Device = 'phone' | 'computer';

function steps(ar: boolean, phone: boolean) {
  const t = (a: string, f: string) => (ar ? a : f);
  return [
    { I: UserPlus, title: t('أنشئ حسابك', 'Créez votre compte'), lines: [
      phone ? t('افتح الموقع في هاتفك، واضغط «الدخول» في الشريط أسفل الشاشة، ثم «إنشاء حساب».', 'Sur le téléphone, touchez « Connexion » en bas de l’écran, puis « Créer mon compte ».') : t('اضغط أيقونة الشخص أعلى الصفحة، ثم «إنشاء حساب».', 'Cliquez sur l’icône du compte en haut, puis « Créer mon compte ».'),
      t('اكتب الاسم الكامل والبريد وكلمة مرور من 8 حروف أو أكثر، أو اضغط «المتابعة باستخدام Google».', 'Saisissez nom, e-mail et mot de passe (8 caractères au moins), ou « Continuer avec Google ».'),
      t('إن وصلتك رسالة تأكيد، افتح بريدك واضغط الرابط.', 'Si un e-mail de confirmation arrive, ouvrez le lien.'),
    ] },
    { I: Store, title: t('افتح متجرك', 'Ouvrez votre boutique'), lines: [
      phone ? t('اضغط «متجري» في الشريط الأسفل.', 'Touchez « Vendre » en bas de l’écran.') : t('اضغط أيقونة المتجر أعلى الصفحة.', 'Cliquez sur l’icône de la boutique en haut.'),
      t('اكتب اسم المتجر واختر المدينة، وأضف الهاتف ورقم واتساب، ثم «فتح المتجر».', 'Nom, ville, téléphone et WhatsApp, puis « Créer ma boutique ».'),
      t('بعدها أضف صورة المتجر وصورة الغلاف والوصف، واحفظ.', 'Ajoutez ensuite photo, couverture et description, puis enregistrez.'),
    ] },
    { I: IdCard, title: t('رابطك وبطاقة عملك (اختياري)', 'Lien et carte de visite (facultatif)'), lines: [
      t('في تبويب «إعدادات المتجر» افتح «رابط متجري و QR وبطاقة العمل»، واكتب اسم الرابط بحروف لاتينية، واختر تخصصك وشكل البطاقة، ثم «حفظ».', 'Dans l’onglet « Ma boutique », choisissez le nom du lien (lettres latines), la spécialité et le style, puis enregistrez.'),
      t('حمّل البطاقة أو رمز QR أو شارك الرابط مع زبائنك.', 'Téléchargez la carte ou le QR, ou partagez le lien.'),
    ] },
    { I: Camera, title: t('صوّر القطعة', 'Photographiez la pièce'), lines: [
      t('في تبويب «المخزون» اضغط «إضافة قطعة».', 'Dans l’onglet du stock, ajoutez une pièce.'),
      t('لعدة قطع دفعة واحدة: استعمل «إضافة عدة قطع من الصور»، واختر صورة لكل قطعة، ثم «تعرف على الكل»، وراجع كل قطعة وانشرها.', 'Plusieurs pièces à la fois : « Ajouter plusieurs pièces par photos », puis « Reconnaître tout », vérifiez et publiez.'),
      phone ? t('اضغط «صوّر القطعة الآن» لفتح الكاميرا، أو أضف صوراً من هاتفك (حتى 6).', 'Prenez la photo avec la caméra ou choisissez-la (6 au maximum).') : t('اضغط «إضافة الصور» واختر صور القطعة من حاسوبك (حتى 6).', 'Choisissez les photos sur votre ordinateur (6 au maximum).'),
      t('صوّر القطعة كاملة على خلفية واضحة، ثم صورة قريبة للرقم المطبوع عليها.', 'Une photo entière sur fond clair, puis une photo du numéro imprimé.'),
    ] },
    { I: Sparkles, title: t('اضغط «تعبئة من الصور»', 'Touchez « Remplir avec les photos »'), lines: [
      t('يقترح الذكاء الاصطناعي اسم القطعة بالعربية والفرنسية والماركة والوصف.', 'L’IA propose le nom, la marque et la description.'),
      t('وقد يقترح رقم OEM وثمناً تقريبياً في السوق المغربية: اضغط الاقتراح لاستعماله إن كان صحيحاً.', 'Elle peut proposer une référence OEM et un prix indicatif : ne les utilisez que s’ils sont justes.'),
    ] },
    { I: Car, title: t('أضف السيارات المتوافقة', 'Ajoutez les véhicules compatibles'), lines: [
      t('اضغط «اقترح السيارات من رقم OEM»، ثم «مراجعة» أمام كل سيارة قبل إضافتها.', 'Demandez les suggestions depuis la référence et vérifiez chaque véhicule avant de l’ajouter.'),
      t('لا تضف إلا ما أنت متأكد منه، أو اختر السيارة يدوياً.', 'N’ajoutez que ce dont vous êtes sûr, ou choisissez à la main.'),
    ] },
    { I: Tag, title: t('اكتب الثمن والكمية', 'Prix et quantité'), lines: [
      t('اكتب الثمن بالدرهم والكمية، واختر الحالة: أصلية أو بديلة أو مستعملة.', 'Indiquez le prix en dirhams, la quantité et l’état.'),
    ] },
    { I: ClipboardCheck, title: t('راجع ثم انشر', 'Vérifiez puis publiez'), lines: [
      t('اضغط «مراجعة القطعة» وتأكد من كل شيء، ثم أشّر على خانة التأكيد واضغط «نشر القطعة».', 'Ouvrez la vérification, cochez la confirmation et publiez.'),
      t('تظهر القطعة في «المخزون»، ومن هناك تغير الثمن أو الكمية أو تخفيها.', 'La pièce apparaît dans le stock, où vous changez prix, quantité ou visibilité.'),
    ] },
  ];
}

function Guide() {
  const ar = useStore().lang === 'ar';
  const [device, setDevice] = useState<Device>('computer');
  useEffect(() => { if (window.matchMedia?.('(max-width: 767px)').matches) setDevice('phone'); }, []);
  return <div className="mx-auto max-w-2xl px-4 py-8">
    <h1 className="font-display text-3xl font-extrabold">{ar ? 'دليل البائع' : 'Guide vendeur'}</h1>
    <p className="mt-2 text-muted-foreground">{ar ? 'من التسجيل إلى نشر أول قطعة بمساعدة الذكاء الاصطناعي.' : 'De l’inscription à la première pièce publiée avec l’aide de l’IA.'}</p>
    <div className="mt-4 grid grid-cols-2 gap-2" role="group">
      <Button size="lg" variant={device === 'phone' ? 'default' : 'outline'} aria-pressed={device === 'phone'} onClick={() => setDevice('phone')}><Smartphone />{ar ? 'على الهاتف' : 'Sur téléphone'}</Button>
      <Button size="lg" variant={device === 'computer' ? 'default' : 'outline'} aria-pressed={device === 'computer'} onClick={() => setDevice('computer')}><Monitor />{ar ? 'على الحاسوب' : 'Sur ordinateur'}</Button>
    </div>
    <ol className="mt-6 grid gap-4">
      {steps(ar, device === 'phone').map(({ I, title, lines }, i) => <li key={title} className="rounded-2xl border bg-card p-4">
        <h2 className="flex items-center gap-3 text-lg font-extrabold"><span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"><I aria-hidden className="size-5" /></span><span><bdi>{i + 1}</bdi>. {title}</span></h2>
        <ul className="mt-3 grid gap-2">{lines.map((line) => <li key={line} className="flex gap-2 leading-7"><CheckCircle2 aria-hidden className="mt-1.5 size-4 shrink-0 text-success" />{line}</li>)}</ul>
      </li>)}
    </ol>
    <p className="mt-5 flex gap-3 rounded-xl border-2 border-amber-500 p-4 text-sm font-semibold"><TriangleAlert aria-hidden className="size-5 shrink-0 text-amber-500" />{ar ? 'اقتراحات الذكاء الاصطناعي قد تخطئ. قارن رقم OEM والحالة والسيارات بالقطعة التي بين يديك قبل النشر.' : 'L’IA peut se tromper : comparez référence, état et véhicules avec la pièce avant de publier.'}</p>
    <div className="mt-5 flex flex-wrap gap-3">
      <Button asChild size="lg"><Link to="/vendor"><Store />{ar ? 'ابدأ الآن: متجري' : 'Ouvrir ma boutique'}</Link></Button>
      <Button asChild size="lg" variant="outline"><Link to="/faq">{ar ? 'الأسئلة الشائعة' : 'Questions fréquentes'}</Link></Button>
    </div>
  </div>;
}
