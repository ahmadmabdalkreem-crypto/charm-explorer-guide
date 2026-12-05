import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Heart } from "lucide-react";
import { getWishlist, toggleWishlist, addToCart } from "@/lib/cart.functions";
import { useLang, formatKWD } from "@/lib/i18n";
import { useAuth } from "@/hooks/use-auth";
import { img } from "@/lib/images";
import { toast } from "sonner";

export const Route = createFileRoute("/wishlist")({
  head: () => ({
    meta: [
      { title: "المفضلة · Wishlist — الروضتين" },
      { name: "description", content: "منتجاتك المحفوظة." },
      { property: "og:title", content: "المفضلة — الروضتين" },
      { property: "og:description", content: "منتجاتك المحفوظة في حسابك لدى الروضتين." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: WishlistPage,
});

function WishlistPage() {
  const { lang, t } = useLang();
  const { user, loading } = useAuth();
  const qc = useQueryClient();
  const getFn = useServerFn(getWishlist);
  const toggleFn = useServerFn(toggleWishlist);
  const addFn = useServerFn(addToCart);
  const { data: items } = useQuery({
    queryKey: ["wishlist", user?.id ?? "anon"],
    queryFn: () => getFn(),
    enabled: !!user,
  });

  if (!loading && !user) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="font-display text-3xl">{t("سجّل الدخول لعرض المفضلة", "Sign in to view your wishlist")}</h1>
        <Link to="/auth" className="mt-6 inline-block rounded-full bg-foreground px-6 py-3 text-sm font-semibold text-background">
          {t("تسجيل الدخول", "Sign in")}
        </Link>
      </div>
    );
  }

  return (
    <div className="container-page py-12">
      <h1 className="font-display text-4xl">{t("المفضلة", "Wishlist")}</h1>
      {!items?.length ? (
        <div className="mt-10 rounded-2xl border border-border p-10 text-center">
          <p className="text-muted-foreground">{t("المفضلة فارغة", "Your wishlist is empty")}</p>
          <Link to="/products" className="mt-6 inline-block rounded-full bg-foreground px-6 py-3 text-sm font-semibold text-background">
            {t("تسوّق الآن", "Shop now")}
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {items.map((w) => (
            <div key={w.id} className="rounded-2xl border border-border/60 bg-card/40 p-4">
              <Link to="/products/$slug" params={{ slug: w.product.slug }} className="block overflow-hidden rounded-xl bg-background">
                <img src={img(w.product.image_key)} alt="" className="aspect-square w-full object-cover" width={256} height={256} />
              </Link>
              <h3 className="mt-3 text-sm font-semibold">{lang === "ar" ? w.product.name_ar : w.product.name_en}</h3>
              <div className="mt-1 text-sm">{formatKWD(w.product.price_fils, lang)}</div>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={async () => {
                    try {
                      await addFn({ data: { product_id: w.product_id, quantity: 1 } });
                      qc.invalidateQueries({ queryKey: ["cart"] });
                      toast.success(t("أُضيف إلى السلة", "Added to cart"));
                    } catch (e: any) { toast.error(e.message); }
                  }}
                  className="flex-1 rounded-full bg-foreground px-3 py-2 text-xs font-semibold text-background"
                >
                  {t("للسلة", "To cart")}
                </button>
                <button
                  onClick={async () => {
                    await toggleFn({ data: { product_id: w.product_id } });
                    qc.invalidateQueries({ queryKey: ["wishlist"] });
                  }}
                  className="grid h-9 w-9 place-items-center rounded-full border border-border text-gold"
                  aria-label={t("حذف", "Remove")}
                >
                  <Heart className="h-4 w-4 fill-current" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
