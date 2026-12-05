import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { listBrands, listProducts } from "@/lib/catalog.functions";
import { ProductCard } from "@/components/site/ProductCard";
import { useLang } from "@/lib/i18n";
import productsHero from "@/assets/products-hero.jpg";

const brandsQO = queryOptions({ queryKey: ["brands"], queryFn: () => listBrands() });
const productsQO = (brand?: string) =>
  queryOptions({
    queryKey: ["products", { brand: brand ?? null }],
    queryFn: () => listProducts({ data: brand ? { brand } : {} }),
  });

export const Route = createFileRoute("/products")({
  head: () => ({
    meta: [
      { title: "كل المنتجات · All Products — الروضتين" },
      { name: "description", content: "تشكيلة كاملة من مياه الروضتين وعلاماتها التجارية بأحجام متنوعة. الروضتين، أبيار، وطني، بلوم، ومشروب بارد." },
      { property: "og:title", content: "كل المنتجات · Rawdatain" },
      { property: "og:description", content: "Browse the full Rawdatain catalog: cases, singles, glass, and chilled drinks." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: (s) => z.object({ brand: z.string().optional() }).parse(s),
  loaderDeps: ({ search: { brand } }) => ({ brand }),
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(brandsQO),
      context.queryClient.ensureQueryData(productsQO(deps.brand)),
    ]);
  },
  component: ProductsPage,
  errorComponent: ({ error }) => <div className="container-page py-20 text-center text-muted-foreground">{error instanceof Error ? error.message : String(error)}</div>,
});

function ProductsPage() {
  const { lang, t } = useLang();
  const { brand } = Route.useSearch();
  const listBrandsFn = useServerFn(listBrands);
  const listProductsFn = useServerFn(listProducts);
  const { data: brands } = useSuspenseQuery({ ...brandsQO, queryFn: () => listBrandsFn() });
  const { data: products } = useSuspenseQuery({
    ...productsQO(brand),
    queryFn: () => listProductsFn({ data: brand ? { brand } : {} }),
  });

  return (
    <>
      <section className="relative overflow-hidden border-b border-border/60">
        <div className="absolute inset-0 -z-10">
          <img src={productsHero} alt="" className="h-full w-full object-cover opacity-40" width={1920} height={900} />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-background/40" />
        </div>
        <div className="container-page py-20">
          <div className="text-xs uppercase tracking-widest text-gold">{t("سلة التسوق", "Catalog")}</div>
          <h1 className="mt-2 font-display text-4xl md:text-6xl">{t("كل المنتجات", "All products")}</h1>
          <p className="mt-3 max-w-xl text-sm text-muted-foreground md:text-base">
            {t(
              "تشكيلة كاملة من مياه الروضتين وعلاماتها التجارية بأحجام متنوعة.",
              "The full Rawdatain range across every brand and size.",
            )}
          </p>
        </div>
      </section>

      <section className="container-page py-10">
        <div className="mb-6 flex flex-wrap items-center gap-2 overflow-x-auto">
          <Link
            to="/products"
            search={{ brand: undefined }}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition ${
              !brand ? "bg-foreground text-background" : "border border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            {t("كل المنتجات", "All")}
          </Link>
          {brands.map((b) => (
            <Link
              key={b.id}
              to="/products"
              search={{ brand: b.slug }}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition ${
                brand === b.slug ? "bg-foreground text-background" : "border border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {lang === "ar" ? b.name_ar : b.name_en}
            </Link>
          ))}
        </div>
        <div className="mb-6 text-sm text-muted-foreground">
          {products.length} {t("منتج", "products")}
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </>
  );
}
