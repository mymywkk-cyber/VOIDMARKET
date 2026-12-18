import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Product } from "./products";
import { EXTRA, type ExtraLang } from "./i18n-extra";

export type Lang = "en" | "ar" | ExtraLang;

/** Languages in the switcher, each named in its own language. English is the default. */
export const LANGS: { id: Lang; label: string }[] = [
  { id: "en", label: "English" },
  { id: "ar", label: "العربية" },
  { id: "ku", label: "کوردی" },
  { id: "tr", label: "Türkçe" },
  { id: "fr", label: "Français" },
  { id: "fa", label: "فارسی" },
];
const RTL: readonly Lang[] = ["ar", "ku", "fa"];

export function isLang(value: unknown): value is Lang {
  return LANGS.some((l) => l.id === value);
}
export function langDir(lang: Lang): "ltr" | "rtl" {
  return RTL.includes(lang) ? "rtl" : "ltr";
}
const STORAGE_KEY = "voidmarket-lang";

type Entry = { en: string; ar: string };

/** Every visitor-facing text in English (the default) and Arabic. Other languages: i18n-extra.ts. */
const D = {
  "nav.home": { en: "Home", ar: "الرئيسية" },
  "nav.products": { en: "Products", ar: "المنتجات" },
  "nav.login": { en: "Log in", ar: "دخول" },
  "nav.logout": { en: "Log out", ar: "خروج" },
  "nav.cart": { en: "Cart ({n})", ar: "السلة ({n})" },
  "nav.tiktok": { en: "TikTok", ar: "تيك توك" },
  "nav.langAria": { en: "Language", ar: "اللغة" },

  "tiktok.title": { en: "TikTok coin top-up", ar: "شحن عملات تيك توك" },
  "tiktok.sub": { en: "Pick a coin pack, pay with crypto and get your top-up right on the order page.", ar: "اختار باقة العملات، ادفع بالعملات الرقمية، واستلم الشحن مباشرة بصفحة الطلب." },
  "tiktok.packs": { en: "Coin packs", ar: "باقات العملات" },
  "tiktok.coins": { en: "coins", ar: "عملة" },
  "tiktok.empty": { en: "No coin packs are available right now. Check back soon.", ar: "ماكو باقات متوفرة هسه. ارجع بعد شوية." },
  "tiktok.f1.t": { en: "Fast delivery", ar: "تسليم سريع" },
  "tiktok.f1.d": { en: "Your top-up details show up as soon as the payment is confirmed.", ar: "بيانات الشحن تظهرلك أول ما يتأكد الدفع." },
  "tiktok.f2.t": { en: "Safe payment", ar: "دفع آمن" },
  "tiktok.f2.d": { en: "Pay with crypto through CryptoDAX. Prices are in US dollars.", ar: "ادفع بالعملات الرقمية عبر CryptoDAX، والأسعار بالدولار." },
  "tiktok.f3.t": { en: "Packs for every budget", ar: "باقات لكل ميزانية" },
  "tiktok.f3.d": { en: "From a small pack to try gifts up to big packs for live streams.", ar: "من باقة صغيرة للتجربة لحد الباقات الكبيرة للبثوث." },
  "home.tiktok.t": { en: "Top up TikTok coins", ar: "اشحن عملات تيك توك" },
  "home.tiktok.d": { en: "Coin packs for gifts and live streams, delivered fast.", ar: "باقات عملات للهدايا والبثوث، وتسليم سريع." },
  "home.tiktok.cta": { en: "See coin packs", ar: "شوف الباقات" },

  "store.tagline": { en: "Prepaid cards, Python tools and TikTok top-ups", ar: "بطاقات فيزا وماستر وأدوات بايثون وشحن تيك توك" },
  "store.description": {
    en: "A store for prepaid Visa and Mastercard cards, ready-made Python tools and TikTok top-ups.",
    ar: "متجر لبيع بطاقات فيزا وماستر مسبقة الدفع وأدوات بايثون الجاهزة وشحن تيك توك.",
  },

  "cat.cards.name": { en: "Visa & Mastercard", ar: "بطاقات فيزا وماستر" },
  "cat.cards.desc": { en: "Prepaid Visa and Mastercard cards for online shopping.", ar: "بطاقات فيزا وماستر كارد مسبقة الدفع للشراء من الإنترنت." },
  "cat.tools.name": { en: "Python tools", ar: "أدوات بايثون" },
  "cat.tools.desc": { en: "Ready-to-run scripts and tools with usage instructions.", ar: "سكربتات وأدوات جاهزة للتشغيل مع شرح الاستخدام." },
  "cat.tiktok.name": { en: "TikTok top-up", ar: "شحن تيك توك" },
  "cat.tiktok.desc": { en: "Top up your TikTok coins quickly.", ar: "اشحن عملات تيك توك بسرعة." },

  "home.chip": { en: '>>> print("Welcome")', ar: '>>> print("أهلاً بيك")' },
  "home.h1a": { en: "Visa & Mastercard, ", ar: "بطاقات فيزا وماستر و" },
  "home.h1b": { en: "Python tools", ar: "أدوات بايثون" },
  "home.h1c": { en: " and TikTok top-ups, ready to use", ar: " وشحن تيك توك جاهزة" },
  "home.sub": {
    en: "Prepaid cards for online shopping, ready-to-run Python tools with full instructions, and fast TikTok top-ups.",
    ar: "بطاقات مسبقة الدفع للشراء من الإنترنت، وأدوات بايثون جاهزة للتشغيل مع شرح كامل، وشحن تيك توك سريع.",
  },
  "home.browse": { en: "Browse products", ar: "تصفّح المنتجات" },
  "home.python": { en: "Python tools", ar: "أدوات بايثون" },
  "home.categories": { en: "Categories", ar: "الأقسام" },
  "home.featured": { en: "Featured products", ar: "منتجات مختارة" },
  "home.viewAll": { en: "View all", ar: "عرض الكل" },
  "home.how": { en: "How to order", ar: "شلون تطلب؟" },
  "home.step1.t": { en: "Pick a product", ar: "اختار المنتج" },
  "home.step1.d": { en: "Browse the cards, tools and top-ups and choose what suits you.", ar: "تصفّح البطاقات والأدوات واختار اللي يناسبك." },
  "home.step2.t": { en: "Add it to your cart", ar: "أضفه للسلة" },
  "home.step2.d": { en: "Collect your order in the cart and confirm it in one click.", ar: "جمّع طلبك بالسلة وأكّده بضغطة وحدة." },
  "home.step3.t": { en: "Get it fast", ar: "استلم بسرعة" },
  "home.step3.d": { en: "Your order details appear on the order page right after payment.", ar: "تظهرلك بيانات طلبك بصفحة الطلب مباشرة بعد الدفع." },
  "faq.title": { en: "Frequently asked questions", ar: "أسئلة شائعة" },
  "faq.1.q": { en: "Do I need an account?", ar: "لازم أسجّل حساب؟" },
  "faq.1.a": { en: "Yes, you need an account to complete a purchase. Your cart is kept after you log in.", ar: "إي، تحتاج حساب حتى تكمل الشراء. السلة تبقى محفوظة بعد ما تسجّل دخول." },
  "faq.2.q": { en: "How do I pay?", ar: "شلون ادفع؟" },
  "faq.2.a": { en: "Pay with crypto (such as USDT) through CryptoDAX. All prices are in US dollars.", ar: "الدفع بالعملات الرقمية (مثل USDT) عبر بوابة CryptoDAX، والأسعار كلها بالدولار." },
  "faq.3.q": { en: "When do I get my order?", ar: "متى استلم طلبي؟" },
  "faq.3.a": { en: "Once payment is confirmed, your card, file or top-up details show up on the order page.", ar: "بعد تأكيد الدفع تظهرلك بيانات البطاقة أو ملفات الأداة أو الشحن مباشرة بصفحة الطلب." },
  "faq.4.q": { en: "What if my order does not show up?", ar: "شنو أسوي إذا طلبي ما ظهر؟" },
  "faq.4.a": { en: "Keep the link to your order page. Your order details stay saved there.", ar: "احتفظ برابط صفحة الطلب، وبيانات طلبك تبقى محفوظة فيها." },
  "faq.5.q": { en: "Do the tools need programming experience?", ar: "الأدوات تحتاج خبرة برمجية؟" },
  "faq.5.a": { en: "No, every tool comes with step-by-step instructions.", ar: "لا، كل أداة تجي مع شرح تشغيل خطوة بخطوة." },

  "products.all": { en: "All products", ar: "كل المنتجات" },
  "products.allDesc": { en: "Browse cards, Python tools and TikTok top-ups and add what you need to your cart.", ar: "تصفّح بطاقات فيزا وماستر وأدوات بايثون وشحن تيك توك وأضف اللي يناسبك للسلة." },
  "products.filterAll": { en: "All", ar: "الكل" },
  "product.details": { en: "Details", ar: "التفاصيل" },
  "product.add": { en: "Add to cart", ar: "أضف للسلة" },
  "product.buy": { en: "Buy now", ar: "اشترِ الآن" },
  "product.added": { en: "Added to cart", ar: "تمت الإضافة للسلة" },
  "product.viewCart": { en: "View cart", ar: "عرض السلة" },
  "product.related": { en: "Related products", ar: "منتجات مشابهة" },
  "product.nf.t": { en: "Product not found", ar: "المنتج غير موجود" },
  "product.nf.d": { en: "It may have been removed, or the link is wrong.", ar: "يمكن تم حذفه أو الرابط غير صحيح." },
  "product.err": { en: "Could not load the product", ar: "تعذّر تحميل المنتج" },
  "product.viewAll": { en: "View all products", ar: "عرض كل المنتجات" },

  "cart.title": { en: "Shopping cart", ar: "سلة المشتريات" },
  "cart.empty": { en: "Your cart is empty", ar: "السلة فارغة" },
  "cart.emptyD": { en: "You have not added any product yet.", ar: "ما ضفت أي منتج بعد." },
  "cart.inc": { en: "Increase quantity", ar: "زيادة الكمية" },
  "cart.dec": { en: "Decrease quantity", ar: "تقليل الكمية" },
  "cart.qty": { en: "Quantity", ar: "الكمية" },
  "cart.remove": { en: "Remove {name}", ar: "حذف {name}" },
  "cart.summary": { en: "Order summary", ar: "ملخص الطلب" },
  "cart.total": { en: "Total", ar: "المجموع" },
  "cart.pay": { en: "Pay now with CryptoDAX", ar: "ادفع الآن عبر CryptoDAX" },
  "cart.redirect": { en: "Redirecting to payment…", ar: "جاري التحويل لصفحة الدفع…" },
  "cart.note": {
    en: "Pay with crypto (such as USDT) through CryptoDAX. Once payment is confirmed, your order details appear on the order page.",
    ar: "الدفع بالعملات الرقمية (مثل USDT) عبر بوابة CryptoDAX. بعد تأكيد الدفع تظهرلك بيانات طلبك مباشرة بصفحة الطلب.",
  },
  "cart.min": { en: "The smallest order you can pay for is {min}. Add more to your cart.", ar: "أقل مبلغ للدفع هو {min}. ضيف منتجات أكثر للسلة." },
  "cart.clear": { en: "Empty cart", ar: "إفراغ السلة" },
  "cart.login": { en: "Log in to complete your purchase", ar: "سجّل دخول لإتمام الشراء" },
  "cart.loginNote": { en: "You need an account to buy. Your cart is kept after you log in.", ar: "لازم يكون عندك حساب حتى تشتري. السلة تبقى محفوظة بعد الدخول." },
  "cart.loginFirst": { en: "Log in first to complete your purchase.", ar: "سجّل دخول أول حتى تكمل الشراء." },
  "cart.checkData": { en: "Please check your order", ar: "تأكد من البيانات" },
  "cart.payFail": { en: "Could not start the payment", ar: "تعذّر بدء الدفع" },

  "order.title": { en: "Order status", ar: "حالة الطلب" },
  "order.watch": { en: "Follow the payment status of your order.", ar: "تابع حالة الدفع لطلبك." },
  "order.nf.t": { en: "Order not found", ar: "الطلب غير موجود" },
  "order.nf.d": { en: "Check the link or go back to the store.", ar: "تأكد من الرابط أو ارجع للمتجر." },
  "order.err": { en: "Could not load the order", ar: "تعذّر تحميل الطلب" },
  "order.errD": { en: "Refresh the page in a moment.", ar: "حدّث الصفحة بعد شوية." },
  "order.paid": { en: "Payment successful", ar: "تم الدفع بنجاح" },
  "order.ready": { en: "Your order details are ready below. Save them, and keep the link to this page.", ar: "بيانات طلبك جاهزة جوّه. احفظها عندك، واحتفظ برابط هاي الصفحة." },
  "order.partial": { en: "Your payment arrived. Part of the order is being prepared and will appear here by itself. Keep the link to this page.", ar: "دفعك واصل. جزء من الطلب يجهز بعد شوية ويظهر هنا لوحده، احتفظ برابط هاي الصفحة." },
  "order.expired": { en: "Payment window ended", ar: "انتهت مدة الدفع" },
  "order.expiredD": { en: "We did not receive a payment for this order. You can order again from the cart.", ar: "ما وصلنا دفع لهذا الطلب. تكدر تطلب من جديد من السلة." },
  "order.waiting": { en: "Waiting for payment", ar: "بانتظار الدفع" },
  "order.waitingD": { en: "This page updates by itself once the payment is confirmed. Confirmation can take a few minutes.", ar: "أول ما يتأكد الدفع تتحدث هاي الصفحة لوحدها. التأكيد ياخذ دقايق أحياناً." },
  "order.details": { en: "Your order details", ar: "بيانات طلبك" },
  "order.share": { en: "Do not share this page link with anyone. Anyone with the link can see these details.", ar: "لا تشارك رابط هاي الصفحة ويا أحد، أي شخص عنده الرابط يشوف هاي البيانات." },
  "order.pending": { en: "{n} still being prepared. They will appear here by themselves.", ar: "باقي {n} قيد التجهيز، تظهر هنا لوحدها أول ما تجهز." },
  "order.complete": { en: "Complete payment", ar: "أكمل الدفع" },
  "order.backCart": { en: "Back to cart", ar: "الرجوع للسلة" },
  "order.copy": { en: "Copy", ar: "نسخ" },
  "order.download": { en: "Download file", ar: "تحميل الملف" },
  "order.copied": { en: "Copied", ar: "تم النسخ" },

  "auth.title": { en: "Log in", ar: "تسجيل الدخول" },
  "auth.signup": { en: "Create an account", ar: "إنشاء حساب جديد" },
  "auth.forgot": { en: "Forgot your password", ar: "نسيت كلمة السر" },
  "auth.intro": { en: "Log in so you can buy and receive your order.", ar: "سجّل دخولك حتى تكدر تشتري وتستلم طلبك." },
  "auth.email": { en: "Email", ar: "الإيميل" },
  "auth.password": { en: "Password", ar: "كلمة السر" },
  "auth.btnSignin": { en: "Log in", ar: "دخول" },
  "auth.btnSignup": { en: "Create account", ar: "إنشاء الحساب" },
  "auth.btnForgot": { en: "Send reset link", ar: "أرسل رابط التغيير" },
  "auth.haveAccount": { en: "I have an account, log in", ar: "عندي حساب، دخول" },
  "auth.newAccount": { en: "Create a new account", ar: "إنشاء حساب جديد" },
  "auth.forgotLink": { en: "Forgot password", ar: "نسيت كلمة السر" },
  "auth.errConfirm": { en: "Please confirm your email first. Open the message we sent you and click the confirmation link.", ar: "لازم تأكد إيميلك أول. افتح الرسالة اللي وصلتك واضغط رابط التأكيد." },
  "auth.errBad": { en: "Wrong email or password.", ar: "الإيميل أو كلمة السر غير صحيحة." },
  "auth.errSignup": { en: "Could not create the account. Check the email and use a password of 6 characters or more.", ar: "ما كدرنا ننشئ الحساب. تأكد من الإيميل وخلي كلمة السر 6 أحرف أو أكثر." },
  "auth.noticeSignup": { en: "We sent you a confirmation email. Open it, click the link, then log in here.", ar: "دزينالك رسالة تأكيد على الإيميل. افتحها واضغط الرابط، وبعدها سجّل دخول من هنا." },
  "auth.errReset": { en: "Could not send the email. Try again in a moment.", ar: "ما كدرنا نرسل الرسالة. جرّب مرة ثانية بعد شوية." },
  "auth.noticeReset": { en: "If the email is registered, you will get a message with a link to change your password.", ar: "إذا الإيميل مسجّل، راح توصلك رسالة بيها رابط لتغيير كلمة السر." },

  "reset.title": { en: "Change password", ar: "تغيير كلمة السر" },
  "reset.label": { en: "New password", ar: "كلمة السر الجديدة" },
  "reset.save": { en: "Save password", ar: "حفظ كلمة السر" },
  "reset.hint": { en: "Open this page from the link we emailed you to change your password.", ar: "افتح هاي الصفحة من الرابط اللي وصلك بالإيميل حتى تغيّر كلمة السر." },
  "reset.back": { en: "Back to login", ar: "الرجوع لصفحة الدخول" },
  "reset.err": { en: "Password was not changed. Try another one with 6 characters or more.", ar: "ما تغيرت كلمة السر. جرّب كلمة ثانية من 6 أحرف أو أكثر." },

  "err.nf.t": { en: "Page not found", ar: "الصفحة غير موجودة" },
  "err.nf.d": { en: "The page you are looking for does not exist or has moved.", ar: "الصفحة اللي تدور عليها مو موجودة أو تم نقلها." },
  "err.home": { en: "Back to home", ar: "الرجوع للرئيسية" },
  "err.t": { en: "Could not load the page", ar: "تعذّر تحميل الصفحة" },
  "err.d": { en: "Something went wrong on our side. Try again or go back home.", ar: "صار خطأ من عندنا. جرّب مرة ثانية أو ارجع للرئيسية." },
  "err.retry": { en: "Try again", ar: "حاول مرة ثانية" },
} satisfies Record<string, Entry>;

export type TKey = keyof typeof D;

/** English versions of the catalog texts that the owner entered in Arabic. */
const PRODUCT_EN: Record<string, Partial<Pick<Product, "name" | "short" | "description" | "features">>> = {
  "visa-10": { name: "Prepaid Visa card $10", short: "A virtual Visa card for online purchases and subscriptions.", description: "A virtual prepaid Visa card with a $10 balance for online shopping and subscriptions. Card details are delivered after your order is confirmed.", features: ["Fast delivery of details", "Accepted by most websites", "Usage instructions included"] },
  "visa-25": { name: "Prepaid Visa card $25", short: "A bigger balance for subscriptions and online purchases.", description: "A virtual prepaid Visa card with a $25 balance, suited to app subscriptions and online purchases.", features: ["Fast delivery of details", "Accepted by most websites", "Usage instructions included"] },
  "mastercard-25": { name: "Prepaid Mastercard $25", short: "A virtual Mastercard for online payments.", description: "A virtual prepaid Mastercard with a $25 balance, for paying at online stores and services.", features: ["Fast delivery of details", "Accepted by most websites", "Usage instructions included"] },
  "mastercard-50": { name: "Prepaid Mastercard $50", short: "A $50 balance for purchases and subscriptions.", description: "A virtual prepaid Mastercard with a $50 balance, suited to larger purchases and yearly subscriptions.", features: ["Fast delivery of details", "Accepted by most websites", "Usage instructions included"] },
  "telegram-shop-bot": { name: "Telegram shop bot", short: "A ready bot that takes your customers' orders on Telegram.", description: "A Telegram bot written in Python that lists your products and sends you the orders it receives. Comes with a simple config file and setup instructions.", features: ["Full source code", "Step-by-step setup guide", "Easy to customize"] },
  "excel-automation": { name: "Excel automation tool", short: "Merge and clean Excel files in one click.", description: "A Python tool that merges several Excel files, removes duplicates, sorts the data and outputs a final ready file.", features: ["Works on Windows and Mac", "No programming experience needed", "Step-by-step setup guide"] },
  "pdf-report-generator": { name: "PDF report generator", short: "Turns your data into tidy PDF reports automatically.", description: "A Python script that reads your data from a table and produces neatly designed PDF reports, with Arabic language support.", features: ["Arabic supported", "Customizable templates", "Full source code"] },
  "tiktok-100": { name: "TikTok top-up 100 coins", short: "A small pack to try gifts and support creators.", description: "A 100-coin TikTok top-up. Your top-up details appear on the order page once payment is confirmed.", features: ["Fast delivery", "Safe top-up", "Usage instructions included"] },
  "tiktok-500": { name: "TikTok top-up 500 coins", short: "A good pack for supporting creators.", description: "A 500-coin TikTok top-up. Your top-up details appear on the order page once payment is confirmed.", features: ["Fast delivery", "Safe top-up", "Usage instructions included"] },
  "tiktok-1000": { name: "TikTok top-up 1,000 coins", short: "A thousand coins for gifts and live streams.", description: "A 1,000-coin TikTok top-up. Your top-up details appear on the order page once payment is confirmed.", features: ["Fast delivery", "Safe top-up", "Usage instructions included"] },
  "tiktok-5000": { name: "TikTok top-up 5,000 coins", short: "The biggest pack at the best price per coin.", description: "A 5,000-coin TikTok top-up. Your top-up details appear on the order page once payment is confirmed.", features: ["Fast delivery", "Safe top-up", "Usage instructions included"] },
  "file-organizer": { name: "File organizer tool", short: "Sorts your files by type and date.", description: "A light Python tool that sorts the files in any folder by type or date and renames them with one consistent pattern.", features: ["Light and fast", "Works on Windows and Mac", "Step-by-step setup guide"] },
};
const BADGE_EN: Record<string, string> = { "الأكثر طلباً": "Best seller", "جديد": "New" };

interface LangValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: TKey, vars?: Record<string, string | number>) => string;
  /** Product texts: Arabic comes straight from the catalog, every other language shows the English version. */
  lp: (p: Product) => Product;
  /** English name for an order item, or the stored one. */
  itemName: (id: string, stored: string) => string;
  dir: "ltr" | "rtl";
}

function translate(lang: Lang, key: TKey, vars?: Record<string, string | number>): string {
  let s: string = lang === "en" || lang === "ar" ? D[key][lang] : (EXTRA[lang][key] ?? D[key].en);
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
  return s;
}

const fallback: LangValue = {
  lang: "en",
  setLang: () => {},
  t: (key, vars) => translate("en", key, vars),
  lp: (p) => p,
  itemName: (_id, stored) => stored,
  dir: "ltr",
};

const LangContext = createContext<LangValue>(fallback);

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const [ready, setReady] = useState(false);

  // Read the saved choice after hydration so the server and browser render the same first frame.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (isLang(saved)) setLangState(saved);
    } catch {
      // storage unavailable: stay on English
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.lang = lang;
    document.documentElement.dir = langDir(lang);
  }, [lang, ready]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo<LangValue>(
    () => ({
      lang,
      setLang,
      t: (key, vars) => translate(lang, key, vars),
      lp: (p) => {
        if (lang === "ar") return p;
        const en = PRODUCT_EN[p.id];
        const out: Product = { ...p, ...en };
        if (p.badge) out.badge = BADGE_EN[p.badge] ?? p.badge;
        return out;
      },
      itemName: (id, stored) => (lang === "ar" ? stored : (PRODUCT_EN[id]?.name ?? stored)),
      dir: langDir(lang),
    }),
    [lang, setLang],
  );

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang(): LangValue {
  return useContext(LangContext);
}
