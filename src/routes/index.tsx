import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Truck, ShieldCheck, Recycle } from "lucide-react";
import { listBrands, listProducts } from "@/lib/catalog.functions";
import { ProductCard } from "@/components/site/ProductCard";
import { useLang } from "@/lib/i18n";
import { img } from "@/lib/images";
import heroBottle from "@/assets/hero-bottle.jpg";

const brandsQO = queryOptions({ queryKey: ["brands"], queryFn: () => listBrands() });
const bestsellersQO = queryOptions({
  queryKey: ["products", { bestseller: true, limit: 8 }],
  queryFn: () => listProducts({ data: { bestseller: true, limit: 8 } }),
});

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "الروضتين · Rawdatain — مياه طبيعية من قلب الكويت" },
      { name: "description", content: "تسوّق مياه الروضتين وعلاماتها التجارية: أبيار، وطني، بلوم الزجاجية، ومشروب بارد. توصيل مجاني في جميع مناطق الكويت." },
      { property: "og:title", content: "الروضتين · Rawdatain — مياه طبيعية من قلب الكويت" },
      { property: "og:description", content: "تسوّق مياه الروضتين وعلاماتها التجارية: أبيار، وطني، بلوم الزجاجية، ومشروب بارد. توصيل مجاني في جميع مناطق الكويت." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(brandsQO),
      context.queryClient.ensureQueryData(bestsellersQO),
    ]);
  },
  component: HomePage,
  errorComponent: ({ error, reset }) => (
    <div className="container-page py-20 text-center">
      <h1 className="text-2xl">تعذر تحميل الصفحة · Could not load this page</h1>
      <p className="mt-2 text-sm text-muted-foreground">{error instanceof Error ? error.message : String(error)}</p>
      <button onClick={reset} className="mt-5 rounded-full border border-gold/50 px-6 py-2.5 text-sm text-gold hover:bg-gold/10">
        إعادة المحاولة · Try again
      </button>
    </div>
  ),
});

function HomePage() {
  const { lang, t } = useLang();
  const listBrandsFn = useServerFn(listBrands);
  const listProductsFn = useServerFn(listProducts);
  const { data: brands } = useSuspenseQuery({ ...brandsQO, queryFn: () => listBrandsFn() });
  const { data: bestsellers } = useSuspenseQuery({
    ...bestsellersQO,
    queryFn: () => listProductsFn({ data: { bestseller: true, limit: 8 } }),
  });

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <img src={heroBottle} alt="" className="h-full w-full object-cover opacity-70" width={1920} height={1280} />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-background/40" />
        </div>
        <div className="container-page relative flex min-h-[85vh] flex-col justify-between py-10">
          <div className="flex justify-between text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
            <span>{lang === "ar" ? "مياه معدنية طبيعية · 430 مل · 3°C" : "NATURAL MINERAL WATER · 430ML · 3°C"}</span>
            <span>{lang === "ar" ? "الروضتين · تأسست 1980 · الكويت" : "RAWDATAIN · EST. 1980 · KUWAIT"}</span>
          </div>
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 text-xs text-muted-foreground">
              <span className="h-px w-8 bg-gold" />
              {t("توصيل في جميع مناطق الكويت منذ 1980", "Delivering across Kuwait since 1980")}
              <span className="h-px w-8 bg-gold" />
            </div>
            <h1 className="font-display text-4xl leading-tight md:text-6xl lg:text-7xl">
              {lang === "ar" ? (
                <>مياه من باطن الكويت الجوفي،<br /><em className="text-gold not-italic">تُعبَّأ بعناية.</em></>
              ) : (
                <>Water from Kuwait&apos;s deep aquifer,<br /><em className="text-gold not-italic">bottled with care.</em></>
              )}
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-sm text-muted-foreground md:text-base">
              {t(
                "مستخرجة من حقل الروضتين على بُعد 100 كم شمال مدينة الكويت، مياه شكّلتها ملايين السنين من أمطار الصحراء والمعادن.",
                "Drawn from the Rawdatain field 100km north of Kuwait City — shaped over millions of years by desert rainfall and minerals.",
              )}
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-sm font-semibold text-background transition hover:bg-gold hover:text-gold-foreground"
              >
                {t("تسوّق الآن", "Shop now")}
                <ArrowLeft className={"h-4 w-4 " + (lang === "en" ? "rotate-180" : "")} />
              </Link>
              <Link to="/story" className="inline-flex items-center rounded-full border border-border px-6 py-3 text-sm font-semibold hover:bg-card">
                {t("قصتنا", "Our story")}
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap justify-center gap-6 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-gold" /> NSF</span>
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-gold" /> ISO 22000</span>
              <span className="inline-flex items-center gap-1.5"><Recycle className="h-4 w-4 text-gold" /> {t("PET قابل للتدوير 100%", "100% recyclable PET")}</span>
            </div>
          </div>
          <div className="flex justify-between text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
            <span>29.8°N 48.1°E · N. KUWAIT</span>
            <span>{t("توصيل مجاني +20 د.ك", "FREE DELIVERY +20 KWD")}</span>
          </div>
        </div>
      </section>

      {/* Brands */}
      <section className="container-page py-20">
        <div className="mb-10 flex items-end justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-widest text-gold">{t("تسوّق حسب العلامة", "Shop by brand")}</div>
            <h2 className="mt-2 text-3xl md:text-4xl">{t("استعرض علاماتنا التجارية", "Explore our brands")}</h2>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              {t(
                "من الزجاج الفاخر لاحتياجات الضيافة إلى عبوات الاستخدام اليومي، لكل علامة تجارية لحظتها الخاصة.",
                "From premium glass for hospitality to everyday bottles — every brand has its moment.",
              )}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
          {brands.map((b) => (
            <Link
              key={b.id}
              to="/brands/$brand"
              params={{ brand: b.slug }}
              className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card/50 transition hover:border-gold/50"
            >
              <div className="aspect-[3/4] overflow-hidden">
                <img
                  src={img(b.image_key)}
                  alt={lang === "ar" ? b.name_ar : b.name_en}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  loading="lazy"
                  width={512}
                  height={683}
                />
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background via-background/70 to-transparent p-4">
                <div className="text-[10px] uppercase tracking-widest text-gold">
                  {(lang === "ar" ? b.name_ar : b.name_en).slice(0, 2)}
                </div>
                <div className="mt-1 font-display text-lg font-bold">{lang === "ar" ? b.name_ar : b.name_en}</div>
                <div className="text-xs text-muted-foreground">{lang === "ar" ? b.tagline_ar : b.tagline_en}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Bestsellers */}
      <section className="container-page py-10">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-widest text-gold">{t("الأكثر طلبًا الآن", "Trending now")}</div>
            <h2 className="mt-2 text-3xl md:text-4xl">{t("الأكثر مبيعًا هذا الأسبوع.", "Bestsellers this week.")}</h2>
          </div>
          <Link to="/products" className="text-sm text-muted-foreground hover:text-foreground">
            {t("عرض جميع المنتجات →", "View all products →")}
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {bestsellers.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* Delivery banner */}
      <section className="container-page py-20">
        <div className="grid gap-6 rounded-3xl border border-border/60 bg-card/50 p-8 md:grid-cols-3 md:p-12">
          <div className="flex items-start gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-full bg-gold text-gold-foreground">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <div className="font-semibold">{t("توصيل مجاني", "Free delivery")}</div>
              <div className="mt-1 text-sm text-muted-foreground">{t("للطلبات فوق 20 د.ك في جميع مناطق الكويت", "On orders over 20 KWD, everywhere in Kuwait")}</div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-full bg-gold text-gold-foreground">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="font-semibold">{t("جودة معتمدة", "Certified quality")}</div>
              <div className="mt-1 text-sm text-muted-foreground">NSF · ISO 22000</div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-full bg-gold text-gold-foreground">
              <Recycle className="h-5 w-5" />
            </div>
            <div>
              <div className="font-semibold">{t("عبوات مستدامة", "Sustainable packaging")}</div>
              <div className="mt-1 text-sm text-muted-foreground">{t("PET قابل للتدوير 100%", "100% recyclable PET")}</div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
