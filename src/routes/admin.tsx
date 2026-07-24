import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Package, Tag, ShoppingCart, Heart, Plus, Pencil, Trash2, LogOut, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useLang, formatKWD } from "@/lib/i18n";
import { listBrands, listProducts, type BrandDTO, type ProductDTO } from "@/lib/catalog.functions";
import {
  checkIsAdmin,
  upsertProduct,
  deleteProduct,
  upsertBrand,
  deleteBrand,
  adminStats,
} from "@/lib/admin.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "لوحة الإدارة — الروضتين" },
      { name: "description", content: "إدارة المنتجات والعلامات التجارية" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const { t } = useLang();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const checkFn = useServerFn(checkIsAdmin);

  const { data: adminCheck, isLoading: checking } = useQuery({
    queryKey: ["is-admin", user?.id],
    queryFn: () => checkFn(),
    enabled: !!user,
  });

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  if (loading || checking) {
    return (
      <div className="container-page py-24 text-center text-muted-foreground">
        {t("جارٍ التحقق…", "Checking…")}
      </div>
    );
  }
  if (!user) return null;
  if (!adminCheck?.isAdmin) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="font-display text-3xl mb-2">{t("غير مصرح", "Not authorized")}</h1>
        <p className="text-muted-foreground mb-6">
          {t("هذه الصفحة مخصصة للأدمن فقط.", "This page is for admins only.")}
        </p>
        <Link to="/" className="underline">{t("العودة للرئيسية", "Back home")}</Link>
      </div>
    );
  }

  return <AdminDashboard />;
}

function AdminDashboard() {
  const { t } = useLang();
  const navigate = useNavigate();
  const statsFn = useServerFn(adminStats);
  const { data: stats } = useQuery({ queryKey: ["admin-stats"], queryFn: () => statsFn() });

  async function signOut() {
    await supabase.auth.signOut();
    toast.success(t("تم تسجيل الخروج", "Signed out"));
    navigate({ to: "/" });
  }

  return (
    <div className="container-page py-8">
      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">{t("لوحة الإدارة", "Admin Dashboard")}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t("إدارة المنتجات والعلامات التجارية والمخزون", "Manage products, brands and inventory")}
          </p>
        </div>
        <Button variant="outline" onClick={signOut} className="gap-2">
          <LogOut className="h-4 w-4" /> {t("خروج", "Sign out")}
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard icon={Package} label={t("المنتجات", "Products")} value={stats?.products ?? 0} />
        <StatCard icon={Tag} label={t("العلامات", "Brands")} value={stats?.brands ?? 0} />
        <StatCard icon={ShoppingCart} label={t("عناصر السلة", "Cart items")} value={stats?.cartItems ?? 0} />
        <StatCard icon={Heart} label={t("المفضلة", "Wishlist")} value={stats?.wishlistItems ?? 0} />
      </div>

      <Tabs defaultValue="products" className="w-full">
        <TabsList>
          <TabsTrigger value="products">{t("المنتجات", "Products")}</TabsTrigger>
          <TabsTrigger value="brands">{t("العلامات التجارية", "Brands")}</TabsTrigger>
        </TabsList>
        <TabsContent value="products" className="mt-6">
          <ProductsPanel />
        </TabsContent>
        <TabsContent value="brands" className="mt-6">
          <BrandsPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function StatCard({ icon: Icon, label, value }: { icon: any; label: string; value: number }) {
  return (
    <Card className="p-4 flex items-center gap-3">
      <div className="grid h-10 w-10 place-items-center rounded-md bg-gold/15 text-gold">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <div className="text-2xl font-bold">{value}</div>
        <div className="text-xs text-muted-foreground">{label}</div>
      </div>
    </Card>
  );
}

/* ---------- Products ---------- */

const emptyProduct: any = {
  slug: "",
  brand_id: "",
  name_ar: "",
  name_en: "",
  description_ar: "",
  description_en: "",
  size_ar: "",
  size_en: "",
  price_fils: 0,
  compare_at_fils: null,
  image_key: "",
  is_featured: false,
  is_bestseller: false,
  sort_order: 0,
};

function ProductsPanel() {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const listFn = useServerFn(listProducts);
  const brandsFn = useServerFn(listBrands);
  const upsertFn = useServerFn(upsertProduct);
  const deleteFn = useServerFn(deleteProduct);

  const { data: products = [] } = useQuery({ queryKey: ["admin-products"], queryFn: () => listFn() });
  const { data: brands = [] } = useQuery({ queryKey: ["admin-brands"], queryFn: () => brandsFn() });

  const [editing, setEditing] = useState<any | null>(null);
  const [search, setSearch] = useState("");

  const filtered = products.filter((p) => {
    const q = search.toLowerCase();
    return !q || p.name_ar.toLowerCase().includes(q) || p.name_en.toLowerCase().includes(q) || p.slug.includes(q);
  });

  async function save(form: any) {
    try {
      const payload = {
        ...form,
        price_fils: Number(form.price_fils),
        compare_at_fils: form.compare_at_fils ? Number(form.compare_at_fils) : null,
        sort_order: Number(form.sort_order) || 0,
      };
      await upsertFn({ data: payload });
      toast.success(t("تم الحفظ", "Saved"));
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      qc.invalidateQueries({ queryKey: ["admin-stats"] });
    } catch (e: any) {
      toast.error(e.message);
    }
  }

  async function remove(id: string) {
    if (!confirm(t("حذف هذا المنتج؟", "Delete this product?"))) return;
    try {
      await deleteFn({ data: { id } });
      toast.success(t("تم الحذف", "Deleted"));
      qc.invalidateQueries({ queryKey: ["admin-products"] });
    } catch (e: any) {
      toast.error(e.message);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
        <Input
          placeholder={t("ابحث…", "Search…")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
        />
        <Button onClick={() => setEditing({ ...emptyProduct })} className="gap-2">
          <Plus className="h-4 w-4" /> {t("إضافة منتج", "Add product")}
        </Button>
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-card/60 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-3 text-start">{t("المنتج", "Product")}</th>
              <th className="p-3 text-start">{t("العلامة", "Brand")}</th>
              <th className="p-3 text-start">{t("السعر", "Price")}</th>
              <th className="p-3 text-start">{t("الحالة", "Status")}</th>
              <th className="p-3 text-end"></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id} className="border-t border-border/40 hover:bg-card/30">
                <td className="p-3">
                  <div className="font-medium">{lang === "ar" ? p.name_ar : p.name_en}</div>
                  <div className="text-xs text-muted-foreground">{p.slug}</div>
                </td>
                <td className="p-3">{lang === "ar" ? p.brand_name_ar : p.brand_name_en}</td>
                <td className="p-3">{formatKWD(p.price_fils, lang)}</td>
                <td className="p-3">
                  <div className="flex gap-1 flex-wrap">
                    {p.is_featured && <Badge variant="secondary">{t("مميز", "Featured")}</Badge>}
                    {p.is_bestseller && <Badge>{t("الأكثر مبيعًا", "Bestseller")}</Badge>}
                  </div>
                </td>
                <td className="p-3">
                  <div className="flex items-center justify-end gap-1">
                    <Button size="icon" variant="ghost" onClick={() => setEditing({ ...p })}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => remove(p.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="p-8 text-center text-muted-foreground">
                  {t("لا توجد منتجات", "No products")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>

      <ProductDialog
        open={!!editing}
        value={editing}
        brands={brands}
        onClose={() => setEditing(null)}
        onSave={save}
      />
    </div>
  );
}

function ProductDialog({
  open,
  value,
  brands,
  onClose,
  onSave,
}: {
  open: boolean;
  value: any;
  brands: BrandDTO[];
  onClose: () => void;
  onSave: (v: any) => void;
}) {
  const { t } = useLang();
  const [form, setForm] = useState<any>(value ?? emptyProduct);
  useEffect(() => setForm(value ?? emptyProduct), [value]);
  if (!open) return null;

  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{form.id ? t("تعديل منتج", "Edit product") : t("منتج جديد", "New product")}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label={t("الاسم بالعربي", "Name (AR)")}>
            <Input value={form.name_ar} onChange={(e) => set("name_ar", e.target.value)} />
          </Field>
          <Field label={t("الاسم بالإنجليزي", "Name (EN)")}>
            <Input value={form.name_en} onChange={(e) => set("name_en", e.target.value)} />
          </Field>
          <Field label={t("المعرّف (slug)", "Slug")}>
            <Input value={form.slug} onChange={(e) => set("slug", e.target.value)} />
          </Field>
          <Field label={t("العلامة التجارية", "Brand")}>
            <Select value={form.brand_id} onValueChange={(v) => set("brand_id", v)}>
              <SelectTrigger><SelectValue placeholder={t("اختر…", "Select…")} /></SelectTrigger>
              <SelectContent>
                {brands.map((b) => (
                  <SelectItem key={b.id} value={b.id}>{b.name_ar} · {b.name_en}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label={t("الحجم (AR)", "Size (AR)")}>
            <Input value={form.size_ar ?? ""} onChange={(e) => set("size_ar", e.target.value)} />
          </Field>
          <Field label={t("الحجم (EN)", "Size (EN)")}>
            <Input value={form.size_en ?? ""} onChange={(e) => set("size_en", e.target.value)} />
          </Field>
          <Field label={t("السعر (فلس)", "Price (fils)")}>
            <Input type="number" value={form.price_fils} onChange={(e) => set("price_fils", e.target.value)} />
          </Field>
          <Field label={t("السعر قبل الخصم (فلس)", "Compare-at (fils)")}>
            <Input
              type="number"
              value={form.compare_at_fils ?? ""}
              onChange={(e) => set("compare_at_fils", e.target.value || null)}
            />
          </Field>
          <Field label={t("مفتاح الصورة", "Image key")}>
            <Input value={form.image_key} onChange={(e) => set("image_key", e.target.value)} />
          </Field>
          <Field label={t("الترتيب", "Sort order")}>
            <Input type="number" value={form.sort_order ?? 0} onChange={(e) => set("sort_order", e.target.value)} />
          </Field>
          <Field label={t("الوصف (AR)", "Description (AR)")} full>
            <Textarea value={form.description_ar ?? ""} onChange={(e) => set("description_ar", e.target.value)} rows={2} />
          </Field>
          <Field label={t("الوصف (EN)", "Description (EN)")} full>
            <Textarea value={form.description_en ?? ""} onChange={(e) => set("description_en", e.target.value)} rows={2} />
          </Field>
          <div className="flex items-center gap-2">
            <Switch checked={!!form.is_featured} onCheckedChange={(v) => set("is_featured", v)} />
            <Label>{t("مميز", "Featured")}</Label>
          </div>
          <div className="flex items-center gap-2">
            <Switch checked={!!form.is_bestseller} onCheckedChange={(v) => set("is_bestseller", v)} />
            <Label>{t("الأكثر مبيعًا", "Bestseller")}</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{t("إلغاء", "Cancel")}</Button>
          <Button onClick={() => onSave(form)}>{t("حفظ", "Save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ---------- Brands ---------- */

const emptyBrand: any = {
  slug: "", name_ar: "", name_en: "",
  tagline_ar: "", tagline_en: "",
  description_ar: "", description_en: "",
  image_key: "", sort_order: 0,
};

function BrandsPanel() {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const listFn = useServerFn(listBrands);
  const upsertFn = useServerFn(upsertBrand);
  const deleteFn = useServerFn(deleteBrand);

  const { data: brands = [] } = useQuery({ queryKey: ["admin-brands"], queryFn: () => listFn() });
  const [editing, setEditing] = useState<any | null>(null);

  async function save(form: any) {
    try {
      await upsertFn({ data: { ...form, sort_order: Number(form.sort_order) || 0 } });
      toast.success(t("تم الحفظ", "Saved"));
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin-brands"] });
      qc.invalidateQueries({ queryKey: ["admin-stats"] });
    } catch (e: any) { toast.error(e.message); }
  }
  async function remove(id: string) {
    if (!confirm(t("حذف هذه العلامة؟", "Delete this brand?"))) return;
    try {
      await deleteFn({ data: { id } });
      toast.success(t("تم الحذف", "Deleted"));
      qc.invalidateQueries({ queryKey: ["admin-brands"] });
    } catch (e: any) { toast.error(e.message); }
  }

  return (
    <div>
      <div className="flex justify-end mb-4">
        <Button onClick={() => setEditing({ ...emptyBrand })} className="gap-2">
          <Plus className="h-4 w-4" /> {t("إضافة علامة", "Add brand")}
        </Button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {brands.map((b) => (
          <Card key={b.id} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-display text-lg font-bold">{lang === "ar" ? b.name_ar : b.name_en}</div>
                <div className="text-xs text-muted-foreground">{b.slug}</div>
              </div>
              <div className="flex gap-1">
                <Button size="icon" variant="ghost" onClick={() => setEditing({ ...b })}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button size="icon" variant="ghost" onClick={() => remove(b.id)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
            {(b.tagline_ar || b.tagline_en) && (
              <p className="text-sm text-muted-foreground mt-2">
                {lang === "ar" ? b.tagline_ar : b.tagline_en}
              </p>
            )}
          </Card>
        ))}
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing?.id ? t("تعديل علامة", "Edit brand") : t("علامة جديدة", "New brand")}</DialogTitle>
          </DialogHeader>
          {editing && <BrandForm value={editing} onChange={setEditing} />}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>{t("إلغاء", "Cancel")}</Button>
            <Button onClick={() => save(editing)}>{t("حفظ", "Save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function BrandForm({ value, onChange }: { value: any; onChange: (v: any) => void }) {
  const { t } = useLang();
  const set = (k: string, v: any) => onChange({ ...value, [k]: v });
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Field label={t("الاسم (AR)", "Name (AR)")}>
        <Input value={value.name_ar} onChange={(e) => set("name_ar", e.target.value)} />
      </Field>
      <Field label={t("الاسم (EN)", "Name (EN)")}>
        <Input value={value.name_en} onChange={(e) => set("name_en", e.target.value)} />
      </Field>
      <Field label={t("المعرّف (slug)", "Slug")}>
        <Input value={value.slug} onChange={(e) => set("slug", e.target.value)} />
      </Field>
      <Field label={t("مفتاح الصورة", "Image key")}>
        <Input value={value.image_key} onChange={(e) => set("image_key", e.target.value)} />
      </Field>
      <Field label={t("شعار قصير (AR)", "Tagline (AR)")}>
        <Input value={value.tagline_ar ?? ""} onChange={(e) => set("tagline_ar", e.target.value)} />
      </Field>
      <Field label={t("شعار قصير (EN)", "Tagline (EN)")}>
        <Input value={value.tagline_en ?? ""} onChange={(e) => set("tagline_en", e.target.value)} />
      </Field>
      <Field label={t("الوصف (AR)", "Description (AR)")} full>
        <Textarea value={value.description_ar ?? ""} onChange={(e) => set("description_ar", e.target.value)} rows={2} />
      </Field>
      <Field label={t("الوصف (EN)", "Description (EN)")} full>
        <Textarea value={value.description_en ?? ""} onChange={(e) => set("description_en", e.target.value)} rows={2} />
      </Field>
      <Field label={t("الترتيب", "Sort order")}>
        <Input type="number" value={value.sort_order ?? 0} onChange={(e) => set("sort_order", e.target.value)} />
      </Field>
    </div>
  );
}

function Field({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <div className={full ? "md:col-span-2" : ""}>
      <Label className="text-xs text-muted-foreground mb-1 block">{label}</Label>
      {children}
    </div>
  );
}
