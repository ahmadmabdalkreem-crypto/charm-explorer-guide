import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Heart, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useLang, formatKWD } from "@/lib/i18n";
import { useAuth } from "@/hooks/use-auth";
import { img } from "@/lib/images";
import { addToCart, getWishlist, toggleWishlist } from "@/lib/cart.functions";
import type { ProductDTO } from "@/lib/catalog.functions";

export function ProductCard({ product }: { product: ProductDTO }) {
  const { lang, t } = useLang();
  const { user } = useAuth();
  const qc = useQueryClient();
  const addFn = useServerFn(addToCart);
  const wishFn = useServerFn(toggleWishlist);
  const getWishlistFn = useServerFn(getWishlist);
  const [wishBusy, setWishBusy] = useState(false);
  const { data: wishlist = [] } = useQuery({
    queryKey: ["wishlist", user?.id ?? "anon"],
    queryFn: () => getWishlistFn(),
    enabled: !!user,
  });
  const isSaved = wishlist.some((item) => item.product_id === product.id);

  const discount = product.compare_at_fils
    ? Math.round((1 - product.price_fils / product.compare_at_fils) * 100)
    : 0;

  async function onAdd(e: React.MouseEvent) {
    e.preventDefault();
    if (!user) {
      toast(t("سجّل دخولك لحفظ السلة", "Sign in to save your cart"));
      return;
    }
    try {
      await addFn({ data: { product_id: product.id, quantity: 1 } });
      qc.invalidateQueries({ queryKey: ["cart"] });
      toast.success(t("أُضيف إلى السلة", "Added to cart"));
    } catch (err: any) {
      toast.error(err.message ?? "Error");
    }
  }

  async function onWish(e: React.MouseEvent) {
    e.preventDefault();
    if (!user) {
      toast(t("سجّل دخولك لحفظ المنتج في المفضلة", "Sign in to save this product to your wishlist"));
      return;
    }
    if (wishBusy) return;
    setWishBusy(true);
    try {
      const result = await wishFn({ data: { product_id: product.id } });
      await qc.invalidateQueries({ queryKey: ["wishlist"] });
      toast.success(result.in ? t("تم الحفظ في المفضلة", "Saved to your wishlist") : t("تمت الإزالة من المفضلة", "Removed from your wishlist"));
    } catch (err: any) {
      toast.error(err.message ?? "Error");
    } finally {
      setWishBusy(false);
    }
  }

  return (
    <Link
      to="/products/$slug"
      params={{ slug: product.slug }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-lg"
    >
      <div className="relative aspect-square overflow-hidden bg-product-surface">
        <img
          src={img(product.image_key)}
          alt={lang === "ar" ? product.name_ar : product.name_en}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          loading="lazy"
          width={512}
          height={512}
        />
        {discount > 0 && (
          <span className="absolute top-3 start-3 rounded-md bg-gold px-2 py-1 text-xs font-bold text-gold-foreground">
            -{discount}%
          </span>
        )}
        {product.is_featured && (
          <span className="absolute top-3 end-3 rounded-md bg-background/80 px-2 py-1 text-[10px] font-medium uppercase tracking-wider backdrop-blur">
            {t("مميز", "Featured")}
          </span>
        )}
        <button
          onClick={onWish}
          disabled={wishBusy}
          aria-pressed={isSaved}
          className={`absolute bottom-3 end-3 grid h-11 w-11 place-items-center rounded-full backdrop-blur transition disabled:opacity-60 ${isSaved ? "bg-gold text-gold-foreground hover:bg-gold/90" : "bg-background/80 hover:bg-background"}`}
          aria-label={isSaved ? t("إزالة من المفضلة", "Remove from wishlist") : t("أضف للمفضلة", "Add to wishlist")}
        >
          <Heart className={"h-4 w-4 " + (isSaved ? "fill-current" : "")} />
        </button>
      </div>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <div className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
          {lang === "ar" ? product.brand_name_ar : product.brand_name_en}
        </div>
        <h3 className="mt-1 text-sm font-semibold leading-snug">
          {lang === "ar" ? product.name_ar : product.name_en}
        </h3>
        <div className="mt-3 flex flex-1 flex-col justify-end gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <div className="text-base font-bold text-foreground">{formatKWD(product.price_fils, lang)}</div>
            {product.compare_at_fils && (
              <div className="text-xs text-muted-foreground line-through">
                {formatKWD(product.compare_at_fils, lang)}
              </div>
            )}
          </div>
          <button
            onClick={onAdd}
            className="inline-flex min-h-11 w-full items-center justify-center gap-1 rounded-lg bg-foreground px-3 py-2 text-xs font-semibold text-background transition hover:bg-gold hover:text-gold-foreground sm:w-auto"
          >
            <Plus className="h-3.5 w-3.5" />
            {t("أضف", "Add")}
          </button>
        </div>
      </div>
    </Link>
  );
}
