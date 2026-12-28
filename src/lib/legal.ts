import { CHARTER } from './charter';

export type LegalPage = 'terms' | 'privacy' | 'returns' | 'charter';
export const LEGAL_LINKS: { page: LegalPage; ar: string; fr: string }[] = [
  { page: 'terms', ar: 'شروط الاستعمال', fr: "Conditions d'utilisation" },
  { page: 'privacy', ar: 'سياسة الخصوصية', fr: 'Confidentialité' },
  { page: 'returns', ar: 'الإرجاع والاسترداد', fr: 'Retours et remboursement' },
  { page: 'charter', ar: 'ميثاق الاستعمال', fr: 'Charte' },
];

type Section = { title: string; text: string };
export const LEGAL_TEXT: Record<LegalPage, { ar: Section[]; fr: Section[] }> = {
  terms: {
    ar: [
      { title: 'ما هو كراجي', text: 'كراجي سوق إلكتروني يجمع بائعين لقطع غيار السيارات والدراجات في المغرب. كل قطعة يعرضها بائع، وهو المسؤول عن وصفها وحالتها وثمنها وتوفرها.' },
      { title: 'التوافق مع سيارتك', text: 'معلومات التوافق مساعدة على الاختيار وليست ضمانا. قارن رقم OEM المطبوع على قطعتك القديمة، واسأل البائع قبل الشراء، خاصة حسب السنة والمحرك.' },
      { title: 'شارة التوثيق', text: 'شارة «متجر موثوق» تعني أن وثائق التاجر التجارية تمت مراجعتها. وهي لا تعني أن كل قطعة تم فحصها.' },
      { title: 'الطلب والأداء', text: 'الأداء عند الاستلام. يمكن للبائع قبول الطلب أو رفضه، ويمكنك متابعة حالته من صفحة «تتبع طلبك».' },
      { title: 'الاستعمال الممنوع', text: 'يمنع عرض قطع مسروقة أو مقلدة أو معلومات مضللة. يحق للإدارة إخفاء أي إعلان أو متجر مخالف.' },
      { title: 'الملكية الفكرية', text: '© 2026 كراجي Garagi. جميع الحقوق محفوظة. اسم الموقع وشعاره وتصميمه ونصوصه وبرمجته محمية. وصور القطع ملك لأصحابها من البائعين. يمنع نسخها أو إعادة نشرها دون إذن مكتوب، ويسمح بمشاركة روابط الصفحات.' },
      { title: 'سحب البيانات', text: 'يمنع جمع محتوى الموقع أو أرقام البائعين بالبرامج والروبوتات، أو استعماله لبناء قاعدة بيانات أو موقع آخر أو لتدريب أنظمة الذكاء الاصطناعي. محركات البحث مسموح لها بفهرسة الصفحات.' },
      { title: 'القانون المطبق', text: 'تخضع هذه الشروط للقانون المغربي، ومنه القانون 31-08 المتعلق بحماية المستهلك.' },
    ],
    fr: [
      { title: 'Garagi', text: 'Garagi est une place de marché de pièces auto et moto au Maroc. Chaque pièce est proposée par un vendeur, responsable de sa description, de son état, de son prix et de sa disponibilité.' },
      { title: 'Compatibilité', text: "Les indications de compatibilité aident à choisir mais ne constituent pas une garantie. Comparez la référence OEM et vérifiez l'année et le moteur avec le vendeur." },
      { title: 'Boutique vérifiée', text: 'Ce badge signifie que les documents commerciaux du vendeur ont été contrôlés. Il ne signifie pas que chaque pièce a été inspectée.' },
      { title: 'Commande et paiement', text: 'Paiement à la livraison. Le vendeur peut accepter ou refuser la commande ; suivez son état sur la page de suivi.' },
      { title: 'Usages interdits', text: 'Pièces volées, contrefaites ou informations trompeuses sont interdites. Les annonces et boutiques en infraction peuvent être retirées.' },
      { title: 'Propriété intellectuelle', text: '© 2026 Garagi. Tous droits réservés. Le nom, le logo, le design, les textes et le code du site sont protégés. Les photos des pièces appartiennent à leurs vendeurs. Toute copie ou republication sans autorisation écrite est interdite ; le partage des liens est autorisé.' },
      { title: 'Extraction de données', text: "La collecte du contenu ou des numéros des vendeurs par des programmes ou robots est interdite, de même que leur usage pour créer une base de données, un autre site ou entraîner des systèmes d'intelligence artificielle. Les moteurs de recherche peuvent indexer les pages." },
      { title: 'Droit applicable', text: 'Ces conditions relèvent du droit marocain, notamment la loi 31-08 sur la protection du consommateur.' },
    ],
  },
  privacy: {
    ar: [
      { title: 'المعطيات التي نجمعها', text: 'الاسم والهاتف والبريد والعنوان لإتمام الطلب، والسيارات التي تحفظها، ورسائل الدعم وطلبات القطع. بالنسبة للبائعين: معلومات المتجر ووثائق التوثيق.' },
      { title: 'من يطلع عليها', text: 'بائع القطعة يرى المعلومات اللازمة لتوصيل طلبك، وإدارة الموقع. أرقام طلبات القطع لا تظهر إلا للتجار الموثقين والإدارة. وثائق التوثيق خاصة. لا نبيع معطياتك.' },
      { title: 'خدمات خارجية', text: 'تستضاف البيانات لدى Supabase ويمر الموقع عبر Cloudflare. صور القطع التي يحللها البائع بالذكاء الاصطناعي ترسل إلى Google، والبحث برقم الهيكل قد يستعمل خدمة NHTSA.' },
      { title: 'التخزين في جهازك', text: 'يحفظ المتصفح السلة واللغة وسيارتك المختارة وجلسة الدخول.' },
      { title: 'حقوقك', text: 'طبقا للقانون 09-08 يمكنك طلب الاطلاع على معطياتك أو تصحيحها أو حذفها أو التعرض على معالجتها، عبر رسالة الدعم في الموقع.' },
    ],
    fr: [
      { title: 'Données collectées', text: 'Nom, téléphone, e-mail et adresse pour la commande, véhicules enregistrés, messages au support et demandes de pièces. Pour les vendeurs : informations de boutique et documents de vérification.' },
      { title: 'Accès', text: "Le vendeur de la pièce voit ce qui est nécessaire à la livraison, ainsi que l'administration. Les téléphones des demandes de pièces ne sont visibles que des vendeurs vérifiés et de l'administration. Les documents restent privés. Vos données ne sont pas vendues." },
      { title: 'Prestataires', text: "Données hébergées par Supabase, site servi via Cloudflare. Les photos analysées par l'IA à la demande du vendeur sont envoyées à Google ; la recherche par VIN peut utiliser le service NHTSA." },
      { title: 'Sur votre appareil', text: 'Le navigateur conserve le panier, la langue, le véhicule choisi et la session.' },
      { title: 'Vos droits', text: "Conformément à la loi 09-08, vous pouvez accéder à vos données, les rectifier, les faire supprimer ou vous opposer à leur traitement via le support du site." },
    ],
  },
  charter: CHARTER,
  returns: {
    ar: [
      { title: 'مهلة التراجع', text: 'عند الشراء عن بعد من بائع محترف، لك 7 أيام من استلام القطعة للتراجع دون تبرير، طبقا للقانون 31-08. قد تتحمل مصاريف الإرجاع. تطبق الاستثناءات التي ينص عليها القانون.' },
      { title: 'الاسترداد', text: 'يرد المبلغ في أجل لا يتعدى 15 يوما من ممارسة حق التراجع.' },
      { title: 'قطعة غير مطابقة أو معيبة', text: 'إذا كانت القطعة معيبة أو مختلفة عن الوصف، اطلب الإرجاع مباشرة وأرفق صورا في رسالتك.' },
      { title: 'كيف تطلب الإرجاع', text: 'إذا طلبت بحسابك: من «حسابي» ثم «المرتجعات». وإذا طلبت دون حساب: راسل الدعم أو البائع مع رقم الطلب.' },
      { title: 'نصيحة', text: 'احتفظ بالقطعة وتغليفها كما استلمتها، ولا تركبها قبل التأكد من مطابقتها.' },
    ],
    fr: [
      { title: 'Délai de rétractation', text: "Pour un achat à distance auprès d'un vendeur professionnel, vous avez 7 jours à compter de la réception pour vous rétracter sans justification (loi 31-08). Les frais de retour peuvent rester à votre charge. Les exceptions légales s'appliquent." },
      { title: 'Remboursement', text: "Le remboursement intervient au plus tard 15 jours après l'exercice du droit de rétractation." },
      { title: 'Pièce défectueuse ou non conforme', text: 'Demandez le retour sans attendre et joignez des photos.' },
      { title: 'Comment faire', text: 'Avec un compte : « Mon compte », puis « Retours ». Sans compte : contactez le support ou le vendeur avec le code de commande.' },
      { title: 'Conseil', text: "Conservez la pièce et son emballage, et ne la montez pas avant d'avoir vérifié qu'elle correspond." },
    ],
  },
};
