export type Question = { q: string; a: string };
export type Faq = { buyers: Question[]; sellers: Question[] };

export const FAQ: { ar: Faq; fr: Faq } = {
  ar: {
    buyers: [
      { q: 'كيف أطلب قطعة؟', a: 'ابحث عن القطعة، اضغط زر السلة، ثم افتح «السلة» واكتب اسمك وهاتفك وعنوانك وأكد الطلب.' },
      { q: 'هل يجب أن أنشئ حساباً لأشتري؟', a: 'لا. يمكنك إكمال الطلب دون حساب. الحساب يسهل عليك متابعة طلباتك وطلب الإرجاع.' },
      { q: 'كيف أدفع؟', a: 'الدفع عند الاستلام.' },
      { q: 'كيف أعرف أن القطعة تناسب سيارتي أو دراجتي؟', a: 'اختر سيارتك من أعلى الصفحة أو ابحث برقم الهيكل VIN، وقارن رقم OEM المطبوع على قطعتك القديمة. معلومات التوافق مساعدة وليست ضماناً، فاسأل البائع قبل الشراء.' },
      { q: 'لم أجد القطعة التي أبحث عنها', a: 'افتح «اطلب قطعة» واكتب تفاصيلها ورقم هاتفك، فيطلع عليها التجار الموثقون.' },
      { q: 'كيف أتابع طلبي؟', a: 'من صفحة «تتبع طلبك» برمز الطلب الذي يظهر لك بعد التأكيد.' },
      { q: 'هل يمكنني إرجاع القطعة؟', a: 'عند الشراء من بائع محترف لك 7 أيام من الاستلام للتراجع حسب القانون 31-08، وقد تتحمل مصاريف الإرجاع، مع الاستثناءات التي ينص عليها القانون. التفاصيل في صفحة «الإرجاع والاسترداد».' },
      { q: 'ماذا تعني شارة «متجر موثوق»؟', a: 'أن وثائق التاجر التجارية تمت مراجعتها. وهي لا تعني أن كل قطعة تم فحصها.' },
    ],
    sellers: [
      { q: 'كيف أفتح متجراً؟', a: 'أنشئ حساباً، ثم افتح «متجري» واكتب اسم المتجر والمدينة والهاتف ورقم واتساب. الخطوات بالتفصيل في «دليل البائع».' },
      { q: 'كيف أضيف قطعة بالذكاء الاصطناعي؟', a: 'في «متجري» اضغط «إضافة قطعة»، صوّر القطعة ثم اضغط «تعبئة من الصور». ولعدة قطع دفعة واحدة استعمل «إضافة عدة قطع من الصور». راجع كل المعلومات قبل النشر.' },
      { q: 'هل معلومات الذكاء الاصطناعي مضمونة؟', a: 'لا. رقم OEM والسعر والسيارات المتوافقة اقتراحات تقريبية وقد تكون خاطئة. قارنها بالقطعة نفسها قبل النشر، فأنت المسؤول عن إعلانك.' },
      { q: 'لا أعرف رقم OEM', a: 'صوّر الرقم المطبوع على القطعة إن وجد. يمكن ترك الخانة فارغة.' },
      { q: 'عندي قطع كثيرة، هل أضيفها دفعة واحدة؟', a: 'نعم، من «إضافة قطع كثيرة من ملف Excel» في صفحة متجرك. يمكن وضع الصور داخل الملف، أو تصويرها بعد ذلك من قائمة «قطع تنتظر الصور».' },
      { q: 'كيف أحصل على شارة «متجر موثوق»؟', a: 'أرسل من صفحة متجرك رقم ICE ورقم السجل التجاري ووثيقة تثبتهما، وتراجعها الإدارة. التجار الموثقون يرون أيضاً طلبات الزبائن.' },
      { q: 'كيف أعرف أن عندي طلباً جديداً؟', a: 'فعّل التنبيهات من صفحة متجرك، وراجع تبويب «الطلبات».' },
      { q: 'هل لي رابط خاص بمتجري؟', a: 'نعم، من تبويب «إعدادات المتجر» ثم «رابط متجري و QR وبطاقة العمل»: رابط دائم ورمز QR وبطاقة عمل تطبعها أو ترسلها لزبائنك.' },
    ],
  },
  fr: {
    buyers: [
      { q: 'Comment commander une pièce ?', a: 'Trouvez la pièce, ajoutez-la au panier, puis indiquez nom, téléphone et adresse et confirmez.' },
      { q: 'Faut-il un compte pour acheter ?', a: 'Non, vous pouvez commander sans compte. Un compte facilite le suivi et les retours.' },
      { q: 'Comment payer ?', a: 'Paiement à la livraison.' },
      { q: 'La pièce est-elle compatible avec mon véhicule ?', a: 'Choisissez votre véhicule ou saisissez le VIN, et comparez la référence OEM de votre ancienne pièce. Ces indications ne sont pas une garantie : vérifiez avec le vendeur.' },
      { q: 'Je ne trouve pas ma pièce', a: 'Utilisez « Demander une pièce » : les vendeurs vérifiés verront votre demande.' },
      { q: 'Comment suivre ma commande ?', a: 'Sur la page de suivi, avec le code reçu à la confirmation.' },
      { q: 'Puis-je retourner une pièce ?', a: 'Auprès d’un vendeur professionnel, vous avez 7 jours après réception (loi 31-08). Les frais de retour peuvent être à votre charge et les exceptions légales s’appliquent. Voir « Retours et remboursement ».' },
      { q: 'Que veut dire « Boutique vérifiée » ?', a: 'Les documents commerciaux du vendeur ont été contrôlés, pas chaque pièce.' },
    ],
    sellers: [
      { q: 'Comment ouvrir une boutique ?', a: 'Créez un compte, ouvrez l’espace vendeur et indiquez nom, ville, téléphone et WhatsApp. Voir le guide vendeur.' },
      { q: 'Comment ajouter une pièce avec l’IA ?', a: 'Dans l’espace vendeur : « Ajouter », prenez des photos puis « Remplir avec les photos ». Vérifiez tout avant de publier.' },
      { q: 'Les informations de l’IA sont-elles fiables ?', a: 'Pas toujours. Référence, prix et véhicules compatibles sont des suggestions à vérifier. Vous restez responsable de l’annonce.' },
      { q: 'Je ne connais pas la référence OEM', a: 'Photographiez le numéro imprimé s’il existe. Le champ peut rester vide.' },
      { q: 'Puis-je ajouter beaucoup de pièces à la fois ?', a: 'Oui, avec un fichier Excel. Les photos peuvent être dans le fichier ou ajoutées ensuite.' },
      { q: 'Comment obtenir le badge « vérifiée » ?', a: 'Envoyez ICE, numéro du registre de commerce et un justificatif. Les vendeurs vérifiés voient aussi les demandes des clients.' },
      { q: 'Comment être averti d’une commande ?', a: 'Activez les notifications sur la page de votre boutique et consultez l’onglet des commandes.' },
      { q: 'Ai-je un lien pour ma boutique ?', a: 'Oui, dans l’onglet « Ma boutique » : lien permanent, code QR et carte de visite à imprimer ou partager.' },
    ],
  },
};
