import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ShoppingCart, Heart, Search, User, LayoutDashboard } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { useAuth } from "@/hooks/use-auth";
import { getCart, getWishlist } from "@/lib/cart.functions";
import { checkIsAdmin } from "@/lib/admin.functions";

export function Header() {
  const { lang, setLang, t } = useLang();
  const { user } = useAuth();
  const getCartFn = useServerFn(getCart);
  const getWishlistFn = useServerFn(getWishlist);
  const checkAdminFn = useServerFn(checkIsAdmin);

  const { data: cart } = useQuery({
    queryKey: ["cart", user?.id ?? "anon"],
    queryFn: () => getCartFn(),
    enabled: !!user,
  });
  const { data: wishlist } = useQuery({
    queryKey: ["wishlist", user?.id ?? "anon"],
    queryFn: () => getWishlistFn(),
    enabled: !!user,
  });
  const { data: adminInfo } = useQuery({
    queryKey: ["is-admin", user?.id ?? "anon"],
    queryFn: () => checkAdminFn(),
    enabled: !!user,
  });
  const isAdmin = !!adminInfo?.isAdmin;

  const cartCount = cart?.reduce((n, l) => n + l.quantity, 0) ?? 0;
  const wishCount = wishlist?.length ?? 0;

  const navLinks = [
    { to: "/", label: t("الرئيسية", "Home") },
    { to: "/brands/rawdatain", label: t("الروضتين", "Rawdatain") },
    { to: "/brands/abyar", label: t("أبيار", "Abyar") },
    { to: "/brands/watani", label: t("وطني", "Watani") },
    { to: "/brands/bloom", label: t("بلوم", "Bloom") },
    { to: "/brands/bared", label: t("مشروب بارد", "Bared") },
    { to: "/products", label: t("كل المنتجات", "All Products") },
  ] as const;

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/85 backdrop-blur">
      <div className="border-b border-border/40 bg-card/40 text-xs text-muted-foreground">
        <div className="container-page flex items-center justify-between py-2">
          <span>{t("توصيل مجاني للطلبات بقيمة 20 د.ك أو أكثر", "Free delivery on orders over 20 KWD")}</span>
          <span className="hidden md:inline">{t("مرحبًا بك في الروضتين — مياه طبيعية نقية من قلب الكويت", "Welcome to Rawdatain — pure natural water from the heart of Kuwait")}</span>
        </div>
      </div>
      <div className="container-page flex items-center justify-between py-4 gap-4">
        <Link to="/" className="flex items-center gap-2">
          <div className="grid h-10 w-10 place-items-center rounded-md bg-gold text-gold-foreground font-bold">R</div>
          <div className="leading-tight">
            <div className="font-display text-lg font-bold">{t("الروضتين", "Rawdatain")}</div>
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{t("منذ 1980", "Since 1980")}</div>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {navLinks.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              activeOptions={{ exact: l.to === "/" }}
              className="px-3 py-2 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-card/60 transition"
              activeProps={{ className: "px-3 py-2 rounded-md text-sm bg-card text-foreground" }}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setLang(lang === "ar" ? "en" : "ar")}
            className="hidden sm:inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium hover:bg-card transition"
            aria-label="Toggle language"
          >
            <span className={lang === "en" ? "bg-foreground text-background px-1.5 rounded" : ""}>EN</span>
            <span className="text-muted-foreground">·</span>
            <span className={lang === "ar" ? "bg-foreground text-background px-1.5 rounded" : ""}>عربي</span>
          </button>
          <Link to="/products" className="p-2 hover:bg-card rounded-md" aria-label={t("بحث", "Search")}>
            <Search className="h-5 w-5" />
          </Link>
          <Link to={user ? "/wishlist" : "/auth"} className="relative p-2 hover:bg-card rounded-md" aria-label={t("المفضلة", "Wishlist")}>
            <Heart className="h-5 w-5" />
            {wishCount > 0 && (
              <span className="absolute -top-0.5 -end-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold text-gold-foreground">
                {wishCount}
              </span>
            )}
          </Link>
          <Link to={user ? "/cart" : "/auth"} className="relative p-2 hover:bg-card rounded-md" aria-label={t("السلة", "Cart")}>
            <ShoppingCart className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -end-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold text-gold-foreground">
                {cartCount}
              </span>
            )}
          </Link>
          {isAdmin && (
            <Link to="/admin" className="p-2 hover:bg-card rounded-md" aria-label="Admin">
              <LayoutDashboard className="h-5 w-5 text-gold" />
            </Link>
          )}
          <Link to="/auth" className="p-2 hover:bg-card rounded-md" aria-label={t("حسابي", "Account")}>
            <User className="h-5 w-5" />
          </Link>
        </div>
      </div>
      <div className="lg:hidden border-t border-border/40">
        <div className="container-page flex items-center gap-1 overflow-x-auto py-2 no-scrollbar">
          {navLinks.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              activeOptions={{ exact: l.to === "/" }}
              className="whitespace-nowrap px-3 py-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground"
              activeProps={{ className: "whitespace-nowrap px-3 py-1.5 rounded-md text-xs bg-card text-foreground" }}
            >
              {l.label}
            </Link>
          ))}
        </div>
      </div>
    </header>
  );
}
