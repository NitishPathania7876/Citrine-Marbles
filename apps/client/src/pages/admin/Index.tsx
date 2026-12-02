import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Boxes, CircleDollarSign, ExternalLink, FileText, ImagePlus, LayoutDashboard, Mail, Package, Plus, RotateCcw, Save, Settings, ShoppingBag, Sparkles, Tags, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { DEFAULT_SHIPPING_NOTE, parseShippingZones, type ShippingZone } from "@repo/shared/shipping";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { BrandLogo } from "@/components/store/BrandLogo";
import { authClient } from "@/lib/auth";
import {
  canvasToJpeg,
  DEFAULT_IMAGE_STUDIO_SETTINGS,
  drawSmartImage,
  IMAGE_STUDIO_BACKGROUNDS,
  IMAGE_STUDIO_PRESETS,
  interpretImageDescription,
  type ImageStudioBackground,
  type ImageStudioSettings
} from "@/lib/image-studio";
import {
  adminRequest,
  uploadStoreImage,
  type Category,
  type Order,
  type OrderStatus,
  type Product,
  type ProductSummary,
  type ProductVariant,
  type StoreSettings
} from "@/lib/storefront";
import { usePageMeta } from "@/lib/page-meta";
import { AnalyticsDashboardPanel } from "@/components/admin/AnalyticsDashboard";

type AdminTab = "dashboard" | "products" | "categories" | "orders" | "discounts" | "people" | "settings";
type BootstrapState = { hasAdmin: boolean; currentRole: "admin" | "user"; emailVerified: boolean };
type Discount = {
  id: string;
  name: string;
  code: string | null;
  kind: "code" | "automatic";
  valueType: "percentage" | "fixed";
  value: number;
  minimumSubtotalCents: number;
  startsAt: string | null;
  endsAt: string | null;
  maximumUses: number | null;
  perCustomerLimit: number | null;
  usedCount: number;
  targetType: "all" | "category" | "product";
  targetIds: string[];
  active: boolean;
};
type People = {
  customers: Array<{ id: string; name: string; email: string; emailVerified: boolean; role: string; createdAt: string }>;
  subscribers: Array<{ id: string; name: string; email: string; status: string; createdAt: string }>;
  inquiries: Array<{ id: string; name: string; email: string; phone: string; subject: string; message: string; status: "new" | "in_progress" | "resolved"; createdAt: string }>;
};

const tabs: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: "dashboard", label: "Analytics & insights", icon: LayoutDashboard },
  { id: "products", label: "Products", icon: Boxes },
  { id: "categories", label: "Categories", icon: Tags },
  { id: "orders", label: "Orders", icon: ShoppingBag },
  { id: "discounts", label: "Discounts", icon: CircleDollarSign },
  { id: "people", label: "Customers & messages", icon: Users },
  { id: "settings", label: "Site settings & SEO", icon: Settings }
];

function Field({ label, children, wide = false }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return <div className={wide ? "sm:col-span-2" : ""}><Label>{label}</Label><div className="mt-2">{children}</div></div>;
}

function adminShippingDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
}

function AdminBootstrap({ state, onReady }: { state: BootstrapState; onReady: () => void }) {
  const [claiming, setClaiming] = useState(false);
  if (state.currentRole === "admin") return null;
  if (state.hasAdmin) {
    return (
      <section className="admin-access-card">
        <h1 className="font-display text-5xl">Administrator access required</h1>
        <p className="mt-5 leading-8 text-muted-foreground">A Citrinemarbles administrator already exists. Sign in with that account to manage the store.</p>
        <Button asChild className="mt-7"><Link to="/">Return to storefront</Link></Button>
      </section>
    );
  }
  return (
    <section className="admin-access-card">
      <p className="eyebrow">First-time setup</p>
      <h1 className="mt-3 font-display text-5xl">Claim the owner account</h1>
      <p className="mt-5 leading-8 text-muted-foreground">The first verified account can become Citrinemarbles’ administrator. This one-time step protects products, inventory, orders and customer information.</p>
      {!state.emailVerified && <p className="sample-note mt-6">Verify this account’s email before claiming administration.</p>}
      <Button className="mt-7" disabled={!state.emailVerified || claiming} onClick={async () => {
        setClaiming(true);
        try {
          await adminRequest("/claim", { method: "POST" });
          await authClient.getSession({ query: { disableCookieCache: true } }).catch(() => undefined);
          toast.success("Owner administration is ready.");
          onReady();
        } catch (error) { toast.error(error instanceof Error ? error.message : "Could not claim administration"); }
        finally { setClaiming(false); }
      }}>{claiming ? "Claiming…" : "Claim administrator role"}</Button>
    </section>
  );
}

const emptyVariant = (): ProductVariant => ({
  id: "",
  name: "Standard",
  sku: "",
  priceCents: 0,
  compareAtPriceCents: null,
  stockMode: "tracked",
  quantityOnHand: 0,
  quantityReserved: 0,
  availableQuantity: 0,
  lowStockThreshold: 2,
  leadTimeDays: null,
  active: true
});

function productDraft(product?: Product): Product {
  return product ?? {
    id: "",
    categoryId: null,
    categoryName: "",
    categorySlug: "",
    name: "",
    slug: "",
    summary: "",
    description: "",
    material: "",
    dimensions: "",
    weightGrams: null,
    status: "draft",
    seoTitle: "",
    seoDescription: "",
    featured: false,
    isSample: false,
    revision: 0,
    coverImage: "",
    coverAlt: "",
    focalX: 50,
    focalY: 50,
    priceCents: 0,
    compareAtPriceCents: null,
    stockMode: "tracked",
    quantityOnHand: 0,
    quantityReserved: 0,
    availableQuantity: 0,
    leadTimeDays: null,
    variants: [emptyVariant()],
    images: []
  };
}

function StudioRange({ label, value, min, max, suffix = "%", onChange }: {
  label: string;
  value: number;
  min: number;
  max: number;
  suffix?: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="studio-control">
      <span><strong>{label}</strong><small>{value}{suffix}</small></span>
      <input type="range" min={min} max={max} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}

function SmartImageStudio({ file, productName, saving, onClose, onSave }: {
  file: File | null;
  productName: string;
  saving: boolean;
  onClose: () => void;
  onSave: (original: File, enhanced: Blob, makeCover: boolean) => Promise<void>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [sourceUrl, setSourceUrl] = useState("");
  const [sourceImage, setSourceImage] = useState<HTMLImageElement | null>(null);
  const [description, setDescription] = useState("Bright, warm luxury catalogue image. Show the full product with space around it.");
  const [interpretation, setInterpretation] = useState("Balanced natural enhancement");
  const [settings, setSettings] = useState<ImageStudioSettings>(DEFAULT_IMAGE_STUDIO_SETTINGS);
  const [makeCover, setMakeCover] = useState(true);

  useEffect(() => {
    if (!file) {
      setSourceUrl("");
      setSourceImage(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setSourceUrl(url);
    const image = new Image();
    image.onload = () => setSourceImage(image);
    image.onerror = () => toast.error("This photograph could not be opened.");
    image.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (canvasRef.current && sourceImage) {
      drawSmartImage(canvasRef.current, sourceImage, settings);
    }
  }, [settings, sourceImage]);

  const updateSetting = <K extends keyof ImageStudioSettings>(key: K, value: ImageStudioSettings[K]) => {
    setSettings((current) => ({ ...current, [key]: value }));
  };

  const applyDescription = () => {
    const result = interpretImageDescription(description);
    setSettings(result.settings);
    setInterpretation(result.notes.join(" · "));
  };

  const save = async () => {
    if (!file || !canvasRef.current || !sourceImage) return;
    const enhanced = await canvasToJpeg(canvasRef.current);
    await onSave(file, enhanced, makeCover);
  };

  return (
    <Dialog open={Boolean(file)} onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent className="studio-dialog" showCloseButton={!saving}>
        <DialogHeader className="studio-header">
          <div>
            <p className="eyebrow">Economical photo finishing</p>
            <DialogTitle className="mt-2 font-display text-4xl">Smart Image Studio</DialogTitle>
          </div>
          <DialogDescription>
            Describe the finish you want. This version makes product-safe adjustments in your browser and does not use paid generative AI.
          </DialogDescription>
        </DialogHeader>

        <div className="studio-layout">
          <section className="studio-preview-panel">
            <div className="studio-preview-labels"><span>Original</span><span>Enhanced preview</span></div>
            <div className="studio-preview-grid">
              <div className="studio-preview-frame">{sourceUrl && <img src={sourceUrl} alt={`Original ${productName || "product"} photograph`} />}</div>
              <div className="studio-preview-frame"><canvas ref={canvasRef} aria-label="Enhanced product photograph preview" /></div>
            </div>
            <div className="studio-preservation-note">
              <strong>Product-preservation lock is always on.</strong>
              <span>The tool changes presentation only. It does not redraw the marble, carving, veining, proportions or number of objects.</span>
            </div>
          </section>

          <section className="studio-tools">
            <div>
              <Label htmlFor="studio-description">Describe the finish</Label>
              <Textarea id="studio-description" className="mt-2" rows={3} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Example: clean bright ivory catalogue image, full product visible, gentle warmth" />
              <Button type="button" variant="outline" className="mt-3 w-full" onClick={applyDescription}><Sparkles className="h-4 w-4" /> Apply description</Button>
              <p className="studio-interpretation">Applied: {interpretation}</p>
            </div>

            <div>
              <p className="studio-tool-heading">Quick styles</p>
              <div className="studio-preset-grid">
                {IMAGE_STUDIO_PRESETS.map((preset) => (
                  <button type="button" key={preset.id} onClick={() => {
                    setSettings({ ...preset.settings });
                    setInterpretation(preset.description);
                  }}>
                    <strong>{preset.label}</strong>
                    <span>{preset.description}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="studio-tool-heading">Fine tune</p>
              <div className="studio-control-grid">
                <StudioRange label="Brightness" value={settings.brightness} min={85} max={115} onChange={(value) => updateSetting("brightness", value)} />
                <StudioRange label="Contrast" value={settings.contrast} min={85} max={120} onChange={(value) => updateSetting("contrast", value)} />
                <StudioRange label="Colour" value={settings.saturation} min={75} max={115} onChange={(value) => updateSetting("saturation", value)} />
                <StudioRange label="Warmth" value={settings.warmth} min={-10} max={12} onChange={(value) => updateSetting("warmth", value)} />
                <StudioRange label="Product size" value={settings.frameScale} min={72} max={102} onChange={(value) => updateSetting("frameScale", value)} />
                <StudioRange label="Depth" value={settings.vignette} min={0} max={22} onChange={(value) => updateSetting("vignette", value)} />
              </div>
            </div>

            <div>
              <p className="studio-tool-heading">Surround colour</p>
              <div className="studio-backgrounds">
                {(Object.keys(IMAGE_STUDIO_BACKGROUNDS) as ImageStudioBackground[]).map((background) => (
                  <button
                    aria-label={`Use ${background} surround`}
                    aria-pressed={settings.background === background}
                    type="button"
                    key={background}
                    className={settings.background === background ? "is-selected" : ""}
                    style={{ "--studio-swatch": IMAGE_STUDIO_BACKGROUNDS[background] } as CSSProperties}
                    onClick={() => updateSetting("background", background)}
                  >
                    <span />
                    {background}
                  </button>
                ))}
              </div>
            </div>

            <label className="studio-cover-choice">
              <Switch checked={makeCover} onCheckedChange={setMakeCover} />
              <span><strong>Make enhanced image the product cover</strong><small>The original will still be saved in the gallery.</small></span>
            </label>
          </section>
        </div>

        <DialogFooter className="studio-footer">
          <Button type="button" variant="ghost" disabled={saving} onClick={onClose}>Cancel</Button>
          <Button type="button" disabled={saving || !sourceImage} onClick={save}>{saving ? "Saving both images…" : "Save original & enhanced"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ProductEditor({ productId, categories, onSaved, onClose }: {
  productId: string;
  categories: Category[];
  onSaved: () => void;
  onClose: () => void;
}) {
  const query = useQuery({
    queryKey: ["admin", "product", productId],
    queryFn: () => adminRequest<{ product: Product }>(`/products/${productId}`),
    enabled: Boolean(productId)
  });
  const [draft, setDraft] = useState<Product>(() => productDraft());
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [studioFile, setStudioFile] = useState<File | null>(null);
  const [studioSaving, setStudioSaving] = useState(false);
  useEffect(() => { if (query.data?.product) setDraft(productDraft(query.data.product)); }, [query.data?.product]);
  const update = <K extends keyof Product>(key: K, value: Product[K]) => setDraft((current) => ({ ...current, [key]: value }));
  const updateVariant = (index: number, patch: Partial<ProductVariant>) => setDraft((current) => ({
    ...current,
    variants: current.variants.map((variant, variantIndex) => variantIndex === index ? { ...variant, ...patch } : variant)
  }));
  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const body = {
        categoryId: draft.categoryId || null,
        name: draft.name,
        slug: draft.slug || undefined,
        summary: draft.summary,
        description: draft.description,
        material: draft.material,
        dimensions: draft.dimensions,
        weightGrams: draft.weightGrams,
        status: draft.status,
        seoTitle: draft.seoTitle,
        seoDescription: draft.seoDescription,
        featured: draft.featured,
        isSample: draft.isSample,
        variants: draft.variants.map((variant) => ({
          id: variant.id || undefined,
          name: variant.name,
          sku: variant.sku,
          priceCents: variant.priceCents,
          compareAtPriceCents: variant.compareAtPriceCents,
          stockMode: variant.stockMode,
          quantityOnHand: variant.quantityOnHand,
          lowStockThreshold: variant.lowStockThreshold,
          leadTimeDays: variant.stockMode === "made_to_order" ? variant.leadTimeDays : null,
          active: variant.active
        }))
      };
      const result = await adminRequest<{ product: Product }>(draft.id ? `/products/${draft.id}` : "/products", {
        method: draft.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      setDraft(result.product);
      toast.success("Product saved.");
      onSaved();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Product could not be saved"); }
    finally { setSaving(false); }
  };
  const upload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !draft.id) return;
    setUploading(true);
    try {
      const stored = await uploadStoreImage(file);
      const result = await adminRequest<{ product: Product }>(`/products/${draft.id}/images`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageUrl: stored.file.downloadUrl,
          altText: draft.name,
          focalX: 50,
          focalY: 50,
          isCover: draft.images.length === 0
        })
      });
      setDraft(result.product);
      toast.success("Product image uploaded.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Image upload failed"); }
    finally { setUploading(false); event.target.value = ""; }
  };
  const startSmartUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !draft.id) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Choose a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      toast.error("Choose an image smaller than 20 MB.");
      return;
    }
    setStudioFile(file);
  };
  const saveSmartImages = async (original: File, enhanced: Blob, makeCover: boolean) => {
    if (!draft.id) return;
    setStudioSaving(true);
    let originalAttached = false;
    try {
      const originalStored = await uploadStoreImage(original);
      const originalResult = await adminRequest<{ product: Product }>(`/products/${draft.id}/images`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageUrl: originalStored.file.downloadUrl,
          altText: `${draft.name} handcrafted marble product`,
          focalX: 50,
          focalY: 50,
          isCover: draft.images.length === 0
        })
      });
      originalAttached = true;
      setDraft(originalResult.product);

      const originalBaseName = original.name.replace(/\.[^.]+$/, "") || "product";
      const enhancedFile = new File([enhanced], `${originalBaseName}-citrinemarbles-enhanced.jpg`, { type: "image/jpeg" });
      const enhancedStored = await uploadStoreImage(enhancedFile);
      const result = await adminRequest<{ product: Product }>(`/products/${draft.id}/images`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageUrl: enhancedStored.file.downloadUrl,
          altText: `${draft.name} styled handcrafted marble product`,
          focalX: 50,
          focalY: 50,
          isCover: makeCover
        })
      });
      setDraft(result.product);
      setStudioFile(null);
      toast.success("Original and enhanced images saved.");
    } catch (error) {
      if (originalAttached) {
        setStudioFile(null);
        toast.error("The original was saved, but the enhanced copy could not be added. You can try the smart upload again.");
      } else {
        toast.error(error instanceof Error ? error.message : "The enhanced image could not be saved");
      }
    } finally {
      setStudioSaving(false);
    }
  };

  if (productId && query.isPending) return <div className="empty-state">Loading product…</div>;
  return (
    <form onSubmit={save} className="admin-editor">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><p className="eyebrow">{draft.id ? "Edit product" : "New product"}</p><h2 className="mt-2 font-display text-4xl">{draft.name || "Untitled object"}</h2></div>
        <Button type="button" variant="ghost" onClick={onClose}>Close</Button>
      </div>
      <div className="form-grid mt-8">
        <Field label="Product name"><Input value={draft.name} onChange={(e) => update("name", e.target.value)} required /></Field>
        <Field label="URL slug"><Input value={draft.slug} onChange={(e) => update("slug", e.target.value)} placeholder="Generated from name if blank" /></Field>
        <Field label="Category"><select className="form-control" value={draft.categoryId || ""} onChange={(e) => update("categoryId", e.target.value || null)}><option value="">Uncategorised</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></Field>
        <Field label="Status"><select className="form-control" value={draft.status} onChange={(e) => update("status", e.target.value as Product["status"])}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></Field>
        <Field label="Short summary" wide><Textarea value={draft.summary} onChange={(e) => update("summary", e.target.value)} rows={2} required /></Field>
        <Field label="Full description" wide><Textarea value={draft.description} onChange={(e) => update("description", e.target.value)} rows={5} required /></Field>
        <Field label="Material"><Input value={draft.material} onChange={(e) => update("material", e.target.value)} /></Field>
        <Field label="Dimensions"><Input value={draft.dimensions} onChange={(e) => update("dimensions", e.target.value)} /></Field>
        <Field label="Weight (grams)"><Input type="number" min={0} value={draft.weightGrams ?? ""} onChange={(e) => update("weightGrams", e.target.value ? Number(e.target.value) : null)} /></Field>
        <Field label="Presentation">
          <div className="flex flex-wrap gap-5 pt-2">
            <label className="switch-label"><Switch checked={draft.featured} onCheckedChange={(value) => update("featured", value)} /> Featured</label>
            <label className="switch-label"><Switch checked={draft.isSample} onCheckedChange={(value) => update("isSample", value)} /> Sample details</label>
          </div>
        </Field>
        <Field label="SEO title" wide><Input value={draft.seoTitle} onChange={(e) => update("seoTitle", e.target.value)} /></Field>
        <Field label="SEO description" wide><Textarea value={draft.seoDescription} onChange={(e) => update("seoDescription", e.target.value)} rows={2} /></Field>
      </div>

      <div className="admin-subsection">
        <div className="flex items-center justify-between"><div><p className="eyebrow">Variants & SKUs</p><h3 className="mt-2 font-display text-3xl">Price and inventory</h3></div><Button type="button" variant="outline" onClick={() => update("variants", [...draft.variants, emptyVariant()])}>Add variant</Button></div>
        <div className="mt-6 space-y-5">
          {draft.variants.map((variant, index) => (
            <div key={variant.id || index} className="variant-editor">
              <div className="form-grid">
                <Field label="Option name"><Input value={variant.name} onChange={(e) => updateVariant(index, { name: e.target.value })} required /></Field>
                <Field label="SKU (stock-keeping unit)"><Input value={variant.sku} onChange={(e) => updateVariant(index, { sku: e.target.value })} required /></Field>
                <Field label="Base price"><Input type="number" min={0} step="0.01" value={(variant.priceCents / 100).toFixed(2)} onChange={(e) => updateVariant(index, { priceCents: Math.round(Number(e.target.value) * 100) })} /></Field>
                <Field label="Compare-at price"><Input type="number" min={0} step="0.01" value={variant.compareAtPriceCents === null ? "" : (variant.compareAtPriceCents / 100).toFixed(2)} onChange={(e) => updateVariant(index, { compareAtPriceCents: e.target.value ? Math.round(Number(e.target.value) * 100) : null })} /></Field>
                <Field label="Inventory mode"><select className="form-control" value={variant.stockMode} onChange={(e) => updateVariant(index, { stockMode: e.target.value as ProductVariant["stockMode"] })}><option value="tracked">Tracked quantity</option><option value="unique">Unique one-off</option><option value="made_to_order">Made to order</option></select></Field>
                <Field label="Quantity on hand"><Input type="number" min={0} max={variant.stockMode === "unique" ? 1 : undefined} disabled={variant.stockMode === "made_to_order"} value={variant.quantityOnHand} onChange={(e) => updateVariant(index, { quantityOnHand: Number(e.target.value) })} /></Field>
                <Field label="Low-stock threshold"><Input type="number" min={0} disabled={variant.stockMode === "made_to_order"} value={variant.lowStockThreshold} onChange={(e) => updateVariant(index, { lowStockThreshold: Number(e.target.value) })} /></Field>
                <Field label="Lead time (days)"><Input type="number" min={1} disabled={variant.stockMode !== "made_to_order"} value={variant.leadTimeDays ?? ""} onChange={(e) => updateVariant(index, { leadTimeDays: e.target.value ? Number(e.target.value) : null })} /></Field>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground"><span>{variant.quantityReserved} reserved · {variant.availableQuantity} currently available</span><div className="flex items-center gap-3"><label className="switch-label"><Switch checked={variant.active} onCheckedChange={(value) => updateVariant(index, { active: value })} /> Active</label>{draft.variants.length > 1 && <button type="button" onClick={() => update("variants", draft.variants.filter((_, itemIndex) => itemIndex !== index))}>Remove</button>}</div></div>
            </div>
          ))}
        </div>
      </div>

      <div className="admin-subsection">
        <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="eyebrow">Photography</p><h3 className="mt-2 font-display text-3xl">Gallery & crop focus</h3></div>
          {draft.id ? <div className="flex flex-wrap gap-2">
            <label className="button-file button-file-smart"><Sparkles className="h-4 w-4" />Smart enhance upload<input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading || studioSaving} onChange={startSmartUpload} /></label>
            <label className="button-file button-file-secondary"><ImagePlus className="h-4 w-4" />{uploading ? "Uploading…" : "Upload original only"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading || studioSaving} onChange={upload} /></label>
          </div> : <span className="text-xs text-muted-foreground">Save the product before adding photos.</span>}
        </div>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted-foreground">Use Smart enhance upload to describe a finish, preview it, and save both the untouched original and a polished square image. This economical version works locally and does not create or replace product details.</p>
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {draft.images.map((image) => (
            <article key={image.id} className="image-editor">
              <img src={image.url} alt={image.altText} style={{ objectPosition: `${image.focalX}% ${image.focalY}%` }} />
              <div className="space-y-3 p-4">
                <Input aria-label="Alternative text" value={image.altText} onChange={(e) => setDraft((current) => ({ ...current, images: current.images.map((item) => item.id === image.id ? { ...item, altText: e.target.value } : item) }))} />
                <div className="grid grid-cols-3 gap-2">
                  <Input aria-label="Horizontal focal point" type="number" min={0} max={100} value={image.focalX} onChange={(e) => setDraft((current) => ({ ...current, images: current.images.map((item) => item.id === image.id ? { ...item, focalX: Number(e.target.value) } : item) }))} />
                  <Input aria-label="Vertical focal point" type="number" min={0} max={100} value={image.focalY} onChange={(e) => setDraft((current) => ({ ...current, images: current.images.map((item) => item.id === image.id ? { ...item, focalY: Number(e.target.value) } : item) }))} />
                  <Input aria-label="Image order" type="number" min={0} value={image.sortOrder} onChange={(e) => setDraft((current) => ({ ...current, images: current.images.map((item) => item.id === image.id ? { ...item, sortOrder: Number(e.target.value) } : item) }))} />
                </div>
                <div className="flex justify-between gap-3">
                  <Button type="button" size="sm" variant="outline" onClick={async () => {
                    try {
                      const result = await adminRequest<{ product: Product }>(`/products/${draft.id}/images/${image.id}`, {
                        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ altText: image.altText, focalX: image.focalX, focalY: image.focalY, sortOrder: image.sortOrder, isCover: image.isCover })
                      }); setDraft(result.product); toast.success("Image display updated.");
                    } catch (error) { toast.error(error instanceof Error ? error.message : "Image update failed"); }
                  }}>{image.isCover ? "Save cover" : "Save image"}</Button>
                  {!image.isCover && <Button type="button" size="sm" variant="ghost" onClick={async () => {
                    const result = await adminRequest<{ product: Product }>(`/products/${draft.id}/images/${image.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ altText: image.altText, focalX: image.focalX, focalY: image.focalY, sortOrder: image.sortOrder, isCover: true }) }); setDraft(result.product);
                  }}>Make cover</Button>}
                  <Button type="button" size="sm" variant="ghost" onClick={async () => {
                    const result = await adminRequest<{ product: Product }>(`/products/${draft.id}/images/${image.id}`, { method: "DELETE" }); setDraft(result.product);
                  }}>Delete</Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
      <SmartImageStudio file={studioFile} productName={draft.name} saving={studioSaving} onClose={() => setStudioFile(null)} onSave={saveSmartImages} />
      <div className="sticky-save"><Button type="submit" size="lg" disabled={saving}>{saving ? "Saving…" : "Save product"}</Button></div>
    </form>
  );
}

function ProductsPanel() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["admin", "catalog"], queryFn: () => adminRequest<{ categories: Category[]; products: ProductSummary[] }>("/catalog") });
  const [editing, setEditing] = useState<string | null>(null);
  if (editing !== null) return <ProductEditor productId={editing} categories={query.data?.categories ?? []} onClose={() => setEditing(null)} onSaved={() => client.invalidateQueries({ queryKey: ["admin", "catalog"] })} />;
  return (
    <div>
      <div className="admin-heading"><div><p className="eyebrow">Catalog</p><h1 className="admin-title">Products & inventory</h1></div><Button onClick={() => setEditing("")}>New product</Button></div>
      <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Product</th><th>Status</th><th>Inventory</th><th>Price</th><th></th></tr></thead><tbody>
        {(query.data?.products ?? []).map((product) => <tr key={product.id}><td><button className="text-left" onClick={() => setEditing(product.id)}><strong>{product.name}</strong><span>{product.categoryName || "Uncategorised"} · {product.isSample ? "sample details" : "verified details"}</span></button></td><td><span className={`status-pill status-${product.status}`}>{product.status}</span></td><td>{product.stockMode === "made_to_order" ? `Made to order · ${product.leadTimeDays ?? "—"} days` : `${product.availableQuantity} available / ${product.quantityReserved} reserved`}</td><td>{(product.priceCents / 100).toFixed(2)}</td><td><Button size="sm" variant="ghost" onClick={() => setEditing(product.id)}>Edit</Button></td></tr>)}
      </tbody></table></div>
    </div>
  );
}

function CategoriesPanel() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["admin", "catalog"], queryFn: () => adminRequest<{ categories: Category[]; products: ProductSummary[] }>("/catalog") });
  const [draft, setDraft] = useState<Category>({ id: "", name: "", slug: "", description: "", seoTitle: "", seoDescription: "", sortOrder: 100, active: true });
  const save = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await adminRequest(draft.id ? `/categories/${draft.id}` : "/categories", { method: draft.id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...draft, id: undefined }) });
      toast.success("Category saved."); setDraft({ id: "", name: "", slug: "", description: "", seoTitle: "", seoDescription: "", sortOrder: 100, active: true }); await client.invalidateQueries({ queryKey: ["admin", "catalog"] });
    } catch (error) { toast.error(error instanceof Error ? error.message : "Category could not be saved"); }
  };
  return (
    <div><p className="eyebrow">Navigation & collections</p><h1 className="admin-title">Categories</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-[.9fr_1.1fr]">
        <div className="space-y-3">{(query.data?.categories ?? []).map((category) => <button key={category.id} onClick={() => setDraft(category)} className="category-admin-row"><span><strong>{category.name}</strong><small>/{category.slug}</small></span><span>{category.active ? "Active" : "Hidden"}</span></button>)}</div>
        <form onSubmit={save} className="admin-editor">
          <h2 className="font-display text-3xl">{draft.id ? "Edit category" : "New category"}</h2>
          <div className="form-grid mt-6">
            <Field label="Name"><Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required /></Field>
            <Field label="Slug"><Input value={draft.slug} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} /></Field>
            <Field label="Description" wide><Textarea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></Field>
            <Field label="SEO title" wide><Input value={draft.seoTitle} onChange={(e) => setDraft({ ...draft, seoTitle: e.target.value })} /></Field>
            <Field label="SEO description" wide><Textarea value={draft.seoDescription} onChange={(e) => setDraft({ ...draft, seoDescription: e.target.value })} /></Field>
            <Field label="Sort order"><Input type="number" min={0} value={draft.sortOrder} onChange={(e) => setDraft({ ...draft, sortOrder: Number(e.target.value) })} /></Field>
            <Field label="Visibility"><label className="switch-label pt-2"><Switch checked={draft.active} onCheckedChange={(active) => setDraft({ ...draft, active })} /> Active</label></Field>
          </div>
          <div className="mt-6 flex gap-3"><Button type="submit">Save category</Button>{draft.id && <Button type="button" variant="ghost" onClick={() => setDraft({ id: "", name: "", slug: "", description: "", seoTitle: "", seoDescription: "", sortOrder: 100, active: true })}>Cancel</Button>}</div>
        </form>
      </div>
    </div>
  );
}

function OrdersPanel() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["admin", "orders"], queryFn: () => adminRequest<{ orders: Order[] }>("/orders") });
  const statuses: OrderStatus[] = ["pending_payment", "confirmed", "processing", "shipped", "completed", "cancelled"];
  return (
    <div><p className="eyebrow">Fulfilment</p><h1 className="admin-title">Orders</h1>
      <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Delivery estimate</th><th>Rate snapshot</th><th>Status</th></tr></thead><tbody>
        {(query.data?.orders ?? []).map((order) => {
          const estimate = order.shippingAddress?.deliveryEstimate;
          return <tr key={order.id}><td><strong>{order.orderNumber}</strong><span>{new Date(order.createdAt).toLocaleString()}</span></td><td>{order.customerName}<span>{order.customerEmail}</span></td><td>{new Intl.NumberFormat(undefined, { style: "currency", currency: order.currency }).format(order.totalCents / 100)}</td><td>{estimate ? <><strong>{estimate.zoneLabel}</strong><span>{adminShippingDate(estimate.estimatedFrom)} – {adminShippingDate(estimate.estimatedTo)}</span></> : <span>Not calculated</span>}</td><td>{order.exchangeRate}<span>{order.baseCurrency} → {order.currency} · {order.rateAsOf}</span></td><td><select className="form-control min-w-44" value={order.status} onChange={async (e) => {
          try { await adminRequest(`/orders/${order.id}/status`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: e.target.value }) }); toast.success("Order status updated."); await client.invalidateQueries({ queryKey: ["admin", "orders"] }); } catch (error) { toast.error(error instanceof Error ? error.message : "Status update failed"); }
        }}>{statuses.map((status) => <option key={status} value={status}>{status.replace(/_/g, " ")}</option>)}</select></td></tr>;
        })}
      </tbody></table></div>
    </div>
  );
}

function DiscountsPanel() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["admin", "discounts"], queryFn: () => adminRequest<{ discounts: Discount[] }>("/discounts") });
  const empty: Discount = { id: "", name: "", code: "", kind: "code", valueType: "percentage", value: 10, minimumSubtotalCents: 0, startsAt: null, endsAt: null, maximumUses: null, perCustomerLimit: null, usedCount: 0, targetType: "all", targetIds: [], active: true };
  const [draft, setDraft] = useState<Discount>(empty);
  const save = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await adminRequest(draft.id ? `/discounts/${draft.id}` : "/discounts", { method: draft.id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...draft, id: undefined, code: draft.kind === "code" ? draft.code || null : null, startsAt: draft.startsAt || null, endsAt: draft.endsAt || null }) });
      toast.success("Discount saved."); setDraft(empty); await client.invalidateQueries({ queryKey: ["admin", "discounts"] });
    } catch (error) { toast.error(error instanceof Error ? error.message : "Discount could not be saved"); }
  };
  return (
    <div><p className="eyebrow">Promotions</p><h1 className="admin-title">Discounts</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-[.85fr_1.15fr]">
        <div className="space-y-3">{(query.data?.discounts ?? []).map((discount) => <button key={discount.id} className="category-admin-row" onClick={() => setDraft(discount)}><span><strong>{discount.name}</strong><small>{discount.kind === "code" ? discount.code : "Automatic"} · used {discount.usedCount}</small></span><span>{discount.active ? "Active" : "Paused"}</span></button>)}</div>
        <form onSubmit={save} className="admin-editor"><h2 className="font-display text-3xl">{draft.id ? "Edit promotion" : "New promotion"}</h2>
          <div className="form-grid mt-6">
            <Field label="Name"><Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required /></Field>
            <Field label="Type"><select className="form-control" value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as Discount["kind"] })}><option value="code">Discount code</option><option value="automatic">Automatic promotion</option></select></Field>
            <Field label="Code"><Input disabled={draft.kind !== "code"} value={draft.code || ""} onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })} /></Field>
            <Field label="Value type"><select className="form-control" value={draft.valueType} onChange={(e) => setDraft({ ...draft, valueType: e.target.value as Discount["valueType"] })}><option value="percentage">Percentage</option><option value="fixed">Fixed amount in base currency</option></select></Field>
            <Field label={draft.valueType === "percentage" ? "Percentage" : "Fixed value"}><Input type="number" min={1} value={draft.valueType === "fixed" ? draft.value / 100 : draft.value} onChange={(e) => setDraft({ ...draft, value: draft.valueType === "fixed" ? Math.round(Number(e.target.value) * 100) : Number(e.target.value) })} /></Field>
            <Field label="Minimum order value"><Input type="number" min={0} value={draft.minimumSubtotalCents / 100} onChange={(e) => setDraft({ ...draft, minimumSubtotalCents: Math.round(Number(e.target.value) * 100) })} /></Field>
            <Field label="Starts at"><Input type="datetime-local" value={draft.startsAt?.slice(0, 16) || ""} onChange={(e) => setDraft({ ...draft, startsAt: e.target.value ? new Date(e.target.value).toISOString() : null })} /></Field>
            <Field label="Ends at"><Input type="datetime-local" value={draft.endsAt?.slice(0, 16) || ""} onChange={(e) => setDraft({ ...draft, endsAt: e.target.value ? new Date(e.target.value).toISOString() : null })} /></Field>
            <Field label="Maximum uses"><Input type="number" min={1} value={draft.maximumUses ?? ""} onChange={(e) => setDraft({ ...draft, maximumUses: e.target.value ? Number(e.target.value) : null })} /></Field>
            <Field label="Limit per customer"><Input type="number" min={1} value={draft.perCustomerLimit ?? ""} onChange={(e) => setDraft({ ...draft, perCustomerLimit: e.target.value ? Number(e.target.value) : null })} /></Field>
            <Field label="Target"><select className="form-control" value={draft.targetType} onChange={(e) => setDraft({ ...draft, targetType: e.target.value as Discount["targetType"] })}><option value="all">All products</option><option value="category">Selected category IDs</option><option value="product">Selected product IDs</option></select></Field>
            <Field label="Target IDs"><Input disabled={draft.targetType === "all"} value={draft.targetIds.join(", ")} onChange={(e) => setDraft({ ...draft, targetIds: e.target.value.split(",").map((item) => item.trim()).filter(Boolean) })} placeholder="Comma-separated IDs" /></Field>
            <Field label="Availability"><label className="switch-label pt-2"><Switch checked={draft.active} onCheckedChange={(active) => setDraft({ ...draft, active })} /> Active</label></Field>
          </div>
          <div className="mt-6 flex gap-3"><Button type="submit">Save discount</Button>{draft.id && <Button type="button" variant="ghost" onClick={() => setDraft(empty)}>Cancel</Button>}</div>
        </form>
      </div>
    </div>
  );
}

function PeoplePanel() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["admin", "people"], queryFn: () => adminRequest<People>("/people") });
  const people = query.data;
  return (
    <div><p className="eyebrow">Relationships</p><h1 className="admin-title">Customers & messages</h1>
      <div className="admin-subsection"><h2 className="font-display text-3xl">Enquiries</h2><div className="mt-5 space-y-4">{(people?.inquiries ?? []).map((item) => <article key={item.id} className="message-card"><div className="flex flex-wrap justify-between gap-4"><div><strong>{item.subject}</strong><p className="mt-1 text-xs text-muted-foreground">{item.name} · {item.email}{item.phone ? ` · ${item.phone}` : ""}</p></div><select className="form-control" value={item.status} onChange={async (e) => { await adminRequest(`/inquiries/${item.id}/status`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: e.target.value }) }); await client.invalidateQueries({ queryKey: ["admin", "people"] }); }}><option value="new">New</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option></select></div><p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">{item.message}</p></article>)}</div></div>
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="admin-subsection"><h2 className="font-display text-3xl">Customer accounts</h2><div className="mt-5 space-y-3">{(people?.customers ?? []).map((item) => <div className="people-row" key={item.id}><span><strong>{item.name}</strong><small>{item.email}</small></span><span>{item.role} · {item.emailVerified ? "verified" : "unverified"}</span></div>)}</div></div>
        <div className="admin-subsection"><h2 className="font-display text-3xl">Newsletter</h2><div className="mt-5 space-y-3">{(people?.subscribers ?? []).map((item) => <div className="people-row" key={item.id}><span><strong>{item.name || "Subscriber"}</strong><small>{item.email}</small></span><span>{item.status}</span></div>)}</div></div>
      </div>
    </div>
  );
}

type SettingsSection = "general" | "homepage" | "shop" | "about" | "craftsmanship" | "contact" | "sections" | "shipping" | "policies" | "seo" | "design";
type SectionHeightSetting = "fit" | "balanced" | "full";
type SectionSpacingSetting = "tight" | "balanced" | "generous";
type ManagedSectionDefinition = {
  id: string;
  label: string;
  defaultHeight: SectionHeightSetting;
  defaultSpacing: SectionSpacingSetting;
};
type ManagedPageDefinition = {
  id: string;
  label: string;
  path: string;
  sections: ManagedSectionDefinition[];
};

const settingsSections: Array<{ id: SettingsSection; label: string; description: string }> = [
  { id: "general", label: "Store details", description: "Brand, contact, currency and menus" },
  { id: "homepage", label: "Homepage", description: "Hero, story, slider and testimonials" },
  { id: "shop", label: "Products page", description: "Collection introduction, image and button" },
  { id: "about", label: "About us", description: "Story, principles, vision and values" },
  { id: "craftsmanship", label: "Craftsmanship", description: "Process, imagery and closing call to action" },
  { id: "contact", label: "Contact", description: "Contact page, social links and location" },
  { id: "sections", label: "Page sections", description: "Section height, spacing and supporting page content" },
  { id: "shipping", label: "Shipping & delivery", description: "Preparation time, delivery zones and customer estimates" },
  { id: "policies", label: "Policies", description: "Shipping, terms and privacy templates" },
  { id: "seo", label: "SEO & sharing", description: "Search titles, descriptions and social previews" },
  { id: "design", label: "Design & preview", description: "Fonts, text size and section behavior" }
];

const managedPages: ManagedPageDefinition[] = [
  {
    id: "home",
    label: "Homepage",
    path: "/",
    sections: [
      { id: "hero", label: "Hero", defaultHeight: "full", defaultSpacing: "tight" },
      { id: "collections", label: "Featured collections", defaultHeight: "fit", defaultSpacing: "balanced" },
      { id: "why", label: "Why Citrinemarbles", defaultHeight: "fit", defaultSpacing: "balanced" },
      { id: "best", label: "Best sellers", defaultHeight: "fit", defaultSpacing: "balanced" },
      { id: "story", label: "Our story", defaultHeight: "balanced", defaultSpacing: "balanced" },
      { id: "craft-preview", label: "Craftsmanship preview", defaultHeight: "balanced", defaultSpacing: "balanced" },
      { id: "testimonials", label: "Testimonials", defaultHeight: "fit", defaultSpacing: "balanced" },
      { id: "newsletter", label: "Newsletter", defaultHeight: "fit", defaultSpacing: "balanced" }
    ]
  },
  {
    id: "shop",
    label: "Products",
    path: "/shop",
    sections: [
      { id: "intro", label: "Collection introduction", defaultHeight: "full", defaultSpacing: "tight" },
      { id: "catalog", label: "Product catalog", defaultHeight: "fit", defaultSpacing: "balanced" }
    ]
  },
  {
    id: "category",
    label: "Category pages",
    path: "/category/bowls",
    sections: [
      { id: "intro", label: "Category introduction", defaultHeight: "fit", defaultSpacing: "tight" },
      { id: "catalog", label: "Category products", defaultHeight: "fit", defaultSpacing: "tight" }
    ]
  },
  {
    id: "product",
    label: "Product pages",
    path: "/shop",
    sections: [
      { id: "overview", label: "Product overview", defaultHeight: "full", defaultSpacing: "tight" },
      { id: "details", label: "Details & specifications", defaultHeight: "fit", defaultSpacing: "balanced" },
      { id: "purchase", label: "Purchase actions", defaultHeight: "fit", defaultSpacing: "balanced" }
    ]
  },
  {
    id: "about",
    label: "About us",
    path: "/about",
    sections: [
      { id: "story", label: "About Citrinemarbles", defaultHeight: "fit", defaultSpacing: "tight" },
      { id: "principles", label: "What we stand for", defaultHeight: "fit", defaultSpacing: "balanced" },
      { id: "vision", label: "Vision", defaultHeight: "fit", defaultSpacing: "balanced" },
      { id: "values", label: "Values", defaultHeight: "fit", defaultSpacing: "balanced" },
      { id: "closing", label: "Closing statement", defaultHeight: "fit", defaultSpacing: "balanced" }
    ]
  },
  {
    id: "craftsmanship",
    label: "Craftsmanship",
    path: "/craftsmanship",
    sections: [
      { id: "intro", label: "Opening gallery & story", defaultHeight: "full", defaultSpacing: "tight" },
      { id: "process", label: "Marble-making process", defaultHeight: "fit", defaultSpacing: "balanced" },
      { id: "values", label: "Why it stands out", defaultHeight: "fit", defaultSpacing: "balanced" },
      { id: "worldwide", label: "Udaipur banner", defaultHeight: "balanced", defaultSpacing: "balanced" },
      { id: "closing", label: "Closing action", defaultHeight: "fit", defaultSpacing: "balanced" }
    ]
  },
  {
    id: "contact",
    label: "Contact",
    path: "/contact",
    sections: [{ id: "contact", label: "Details, form & map", defaultHeight: "full", defaultSpacing: "tight" }]
  },
  {
    id: "faq",
    label: "FAQ",
    path: "/faq",
    sections: [
      { id: "intro", label: "FAQ introduction", defaultHeight: "fit", defaultSpacing: "tight" },
      { id: "questions", label: "Questions", defaultHeight: "fit", defaultSpacing: "tight" }
    ]
  },
  {
    id: "care",
    label: "Marble care",
    path: "/care-guide",
    sections: [
      { id: "intro", label: "Care introduction", defaultHeight: "fit", defaultSpacing: "tight" },
      { id: "guidance", label: "Care guidance", defaultHeight: "fit", defaultSpacing: "tight" }
    ]
  },
  {
    id: "shipping",
    label: "Shipping & returns",
    path: "/shipping-returns",
    sections: [
      { id: "policy", label: "Shipping policy", defaultHeight: "fit", defaultSpacing: "balanced" },
      { id: "returns", label: "Returns & refunds", defaultHeight: "fit", defaultSpacing: "balanced" },
      { id: "support", label: "Customer support", defaultHeight: "fit", defaultSpacing: "balanced" }
    ]
  },
  {
    id: "terms",
    label: "Terms & conditions",
    path: "/terms",
    sections: [
      { id: "intro", label: "Terms introduction", defaultHeight: "fit", defaultSpacing: "tight" },
      { id: "content", label: "Terms content", defaultHeight: "fit", defaultSpacing: "balanced" }
    ]
  },
  {
    id: "privacy",
    label: "Privacy policy",
    path: "/privacy",
    sections: [
      { id: "intro", label: "Privacy introduction", defaultHeight: "fit", defaultSpacing: "tight" },
      { id: "content", label: "Privacy content", defaultHeight: "fit", defaultSpacing: "balanced" }
    ]
  }
];

const headingFonts: Record<string, string> = {
  "dm-serif-display": '"DM Serif Display", Georgia, serif',
  "playfair-display": '"Playfair Display", Georgia, serif',
  "cormorant-garamond": '"Cormorant Garamond", Georgia, serif',
  "libre-baskerville": '"Libre Baskerville", Georgia, serif'
};

const bodyFonts: Record<string, string> = {
  "fira-sans": '"Fira Sans", ui-sans-serif, system-ui, sans-serif',
  inter: '"Inter", ui-sans-serif, system-ui, sans-serif',
  "source-sans-3": '"Source Sans 3", ui-sans-serif, system-ui, sans-serif',
  lato: '"Lato", ui-sans-serif, system-ui, sans-serif'
};

function SettingsPreview({ settings, section }: { settings: StoreSettings; section: SettingsSection }) {
  const headingFont = headingFonts[settings.heading_font_family || "dm-serif-display"] || headingFonts["dm-serif-display"];
  const bodyFont = bodyFonts[settings.body_font_family || "fira-sans"] || bodyFonts["fira-sans"];
  const baseSize = Number(settings.base_font_size || "16");
  const headingScale = Number(settings.heading_scale || "1");
  const content: Record<SettingsSection, { eyebrow: string; heading: string; body: string }> = {
    general: {
      eyebrow: settings.brand_name || "Citrinemarbles",
      heading: settings.tagline || "Authentic. Elegant. Timeless.",
      body: settings.shipping_note || "Premium handcrafted marble décor from Udaipur, Rajasthan."
    },
    homepage: {
      eyebrow: "Homepage hero",
      heading: settings.home_hero_heading || "Premium Handcrafted Marble Décor from Udaipur",
      body: settings.home_hero_subheading || "Timeless marble creations crafted by skilled artisans."
    },
    shop: {
      eyebrow: settings.shop_hero_eyebrow || "The Citrinemarbles collection",
      heading: settings.shop_hero_heading || "Handcrafted marble, made for beautiful living.",
      body: settings.shop_hero_body || "Explore sculptural objects shaped by skilled artisans in Udaipur."
    },
    about: {
      eyebrow: "About us",
      heading: settings.about_story_heading || "About Citrinemarbles",
      body: settings.about_story_body || "Where Udaipur’s marble heritage meets modern living."
    },
    craftsmanship: {
      eyebrow: "Craftsmanship",
      heading: settings.craft_intro_heading || "Our Craftsmanship",
      body: settings.craft_intro_body || "Craftsmanship is the soul of every Citrinemarbles creation."
    },
    contact: {
      eyebrow: "Contact us",
      heading: settings.contact_heading || "Tell us what you are looking for.",
      body: settings.contact_intro || "For orders, bulk enquiries and custom designs, our team is ready to help."
    },
    sections: {
      eyebrow: "Page section preview",
      heading: "Give every story the right amount of space.",
      body: "Choose compact, balanced or full-screen presentation for each section without editing code."
    },
    shipping: {
      eyebrow: "Shipping & delivery",
      heading: "Clear delivery expectations.",
      body: settings.shipping_estimate_note || DEFAULT_SHIPPING_NOTE
    },
    policies: {
      eyebrow: "Customer information",
      heading: "Shipping & Returns",
      body: settings.shipping_policy_content || settings.shipping_returns_content || "Your policy text will appear here."
    },
    seo: {
      eyebrow: "Search preview",
      heading: settings.home_seo_title || settings.seo_title || "Premium Handcrafted Marble Décor from Udaipur | Citrinemarbles",
      body: settings.home_seo_description || settings.seo_description || "Discover timeless marble creations handcrafted in Udaipur."
    },
    design: {
      eyebrow: "Typography preview",
      heading: "Crafted with tradition. Designed for today.",
      body: "Use these safe design controls to keep every page readable, elegant and consistent."
    }
  };
  const preview = content[section];
  const previewImage = section === "homepage" ? settings.home_hero_image : section === "shop" ? settings.shop_hero_image : section === "about" ? settings.about_image : section === "craftsmanship" ? settings.craft_intro_image : "";
  const safePreviewImage = previewImage && (previewImage.startsWith("/") || previewImage.startsWith("https://")) ? previewImage : "";
  const previewStyle = {
    "--preview-heading-font": headingFont,
    "--preview-body-font": bodyFont,
    "--preview-base-size": `${Number.isFinite(baseSize) ? baseSize : 16}px`,
    "--preview-heading-scale": Number.isFinite(headingScale) ? headingScale : 1
  } as CSSProperties;

  return (
    <aside className="settings-preview">
      <div className="settings-preview-heading">
        <div><p className="eyebrow">Live editing preview</p><h2>See changes before saving</h2></div>
        <a href="https://web-091251uqyg96.skywork.website" target="_blank" rel="noreferrer">Open live site <ExternalLink className="h-3.5 w-3.5" /></a>
      </div>
      <div className={`settings-preview-canvas ${safePreviewImage ? "has-image" : ""}`} style={previewStyle}>
        {safePreviewImage && <img src={safePreviewImage} alt="" aria-hidden="true" />}
        <div className="settings-preview-shade" />
        <div className="settings-preview-copy">
          <p>{preview.eyebrow}</p>
          <h3>{preview.heading}</h3>
          <div>{preview.body}</div>
          {(section === "homepage" || section === "shop") && <span>{section === "shop" ? settings.shop_hero_button_label || "Browse all products" : settings.home_hero_primary_label || "Shop Now"}</span>}
        </div>
      </div>
      <p className="settings-preview-note">This preview updates immediately. Save your changes to update the public Website.</p>
    </aside>
  );
}

function SettingsPanel() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["admin", "settings"], queryFn: () => adminRequest<{ settings: StoreSettings }>("/settings") });
  const [settings, setSettings] = useState<StoreSettings>({});
  const [baseline, setBaseline] = useState<StoreSettings>({});
  const [section, setSection] = useState<SettingsSection>("general");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!query.data?.settings) return;
    setSettings(query.data.settings);
    setBaseline(query.data.settings);
  }, [query.data?.settings]);
  const dirty = useMemo(() => JSON.stringify(settings) !== JSON.stringify(baseline), [baseline, settings]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const set = (key: string, value: string) => setSettings((current) => ({ ...current, [key]: value }));
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!dirty || saving) return;
    setSaving(true);
    try {
      const result = await adminRequest<{ settings: StoreSettings }>("/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(settings) });
      setSettings(result.settings);
      setBaseline(result.settings);
      client.setQueryData(["admin", "settings"], result);
      toast.success("Website settings saved and ready for the storefront.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Settings could not be saved");
    } finally {
      setSaving(false);
    }
  };
  const active = settingsSections.find((item) => item.id === section) ?? settingsSections[0];
  const shippingZones = useMemo(
    () => parseShippingZones(settings.shipping_zones_json),
    [settings.shipping_zones_json]
  );
  const saveShippingZones = (zones: ShippingZone[]) => set("shipping_zones_json", JSON.stringify(zones));
  const updateShippingZone = (id: string, changes: Partial<ShippingZone>) => {
    saveShippingZones(shippingZones.map((zone) => zone.id === id ? { ...zone, ...changes } : zone));
  };

  return (
    <form onSubmit={save}>
      <div className="settings-page-heading">
        <div><p className="eyebrow">Website editor</p><h1 className="admin-title">Content, design &amp; SEO</h1><p>Choose a page below, make changes, review the preview, then save once.</p></div>
        <a className="settings-live-link" href="https://web-091251uqyg96.skywork.website" target="_blank" rel="noreferrer">View public Website <ExternalLink className="h-4 w-4" /></a>
      </div>

      <div className="settings-catalog-note">
        <strong>Looking for product or category content?</strong>
        <span>Use <button type="button" onClick={() => document.querySelector<HTMLButtonElement>(".admin-nav-item:nth-child(2)")?.click()}>Products</button> for prices, descriptions, images and product SEO, or <button type="button" onClick={() => document.querySelector<HTMLButtonElement>(".admin-nav-item:nth-child(3)")?.click()}>Categories</button> for collection descriptions and SEO.</span>
      </div>

      <div className="settings-tabs" role="tablist" aria-label="Website settings sections">
        {settingsSections.map((item) => (
          <button type="button" role="tab" aria-selected={section === item.id} className={section === item.id ? "active" : ""} key={item.id} onClick={() => setSection(item.id)}>
            <strong>{item.label}</strong><span>{item.description}</span>
          </button>
        ))}
      </div>

      <div className="settings-workspace">
        <div className="admin-editor settings-editor" role="tabpanel">
          <div className="settings-section-intro"><p className="eyebrow">{active.label}</p><h2>{active.description}</h2></div>

          {section === "general" && <div className="form-grid">
            <Field label="Brand name"><Input value={settings.brand_name || ""} onChange={(e) => set("brand_name", e.target.value)} /></Field>
            <Field label="Tagline"><Input value={settings.tagline || ""} onChange={(e) => set("tagline", e.target.value)} /></Field>
            <Field label="Contact email"><Input type="email" value={settings.contact_email || ""} onChange={(e) => set("contact_email", e.target.value)} /></Field>
            <Field label="Contact phone"><Input value={settings.contact_phone || ""} onChange={(e) => set("contact_phone", e.target.value)} /></Field>
            <Field label="Address" wide><Textarea value={settings.address || ""} onChange={(e) => set("address", e.target.value)} /></Field>
            <Field label="Base currency"><select className="form-control" value={settings.currency || "USD"} onChange={(e) => set("currency", e.target.value)}>{["USD","EUR","GBP","INR","AUD","CAD","SGD","AED","JPY"].map((code) => <option key={code}>{code}</option>)}</select></Field>
            <Field label="Customer display currencies"><Input value={settings.supported_currencies || ""} onChange={(e) => set("supported_currencies", e.target.value.toUpperCase())} placeholder="USD,EUR,GBP,INR" /></Field>
            <Field label="Main navigation links" wide><Textarea rows={7} value={settings.navigation_links || ""} onChange={(e) => set("navigation_links", e.target.value)} placeholder={"Home | /\nProducts | /shop\nAbout us | /about\nCraftsmanship | /craftsmanship\nContact us | /contact"} /></Field>
            <Field label="Footer quick links" wide><Textarea rows={6} value={settings.footer_links || ""} onChange={(e) => set("footer_links", e.target.value)} placeholder={"Products | /shop\nAbout us | /about\nMarble care | /care-guide\nFAQ | /faq"} /></Field>
            <Field label="Shipping note" wide><Textarea value={settings.shipping_note || ""} onChange={(e) => set("shipping_note", e.target.value)} /></Field>
          </div>}

          {section === "homepage" && <div className="form-grid">
            <Field label="Hero heading" wide><Input value={settings.home_hero_heading || ""} onChange={(e) => set("home_hero_heading", e.target.value)} placeholder="Premium Handcrafted Marble Décor from Udaipur" /></Field>
            <Field label="Hero subheading" wide><Textarea value={settings.home_hero_subheading || ""} onChange={(e) => set("home_hero_subheading", e.target.value)} /></Field>
            <Field label="Hero image URL" wide><Input value={settings.home_hero_image || ""} onChange={(e) => set("home_hero_image", e.target.value)} placeholder="/assets/slots/home.hero.jpg" /></Field>
            <Field label="Slider timing"><select className="form-control" value={settings.hero_slider_interval_seconds || "5"} onChange={(e) => set("hero_slider_interval_seconds", e.target.value)}><option value="5">Every 5 seconds</option><option value="10">Every 10 seconds</option><option value="15">Every 15 seconds</option><option value="30">Every 30 seconds</option></select></Field>
            <Field label="Primary button label"><Input value={settings.home_hero_primary_label || ""} onChange={(e) => set("home_hero_primary_label", e.target.value)} placeholder="Shop Now" /></Field>
            <Field label="Primary button link"><Input value={settings.home_hero_primary_link || ""} onChange={(e) => set("home_hero_primary_link", e.target.value)} placeholder="/shop" /></Field>
            <Field label="Secondary button label"><Input value={settings.home_hero_secondary_label || ""} onChange={(e) => set("home_hero_secondary_label", e.target.value)} placeholder="Explore Collections" /></Field>
            <Field label="Secondary button link"><Input value={settings.home_hero_secondary_link || ""} onChange={(e) => set("home_hero_secondary_link", e.target.value)} placeholder="#collections" /></Field>
            <Field label="Collections heading" wide><Input value={settings.home_collections_heading || ""} onChange={(e) => set("home_collections_heading", e.target.value)} placeholder="Shop Our Marble Collections" /></Field>
            <Field label="Collections introduction" wide><Textarea value={settings.home_collections_body || ""} onChange={(e) => set("home_collections_body", e.target.value)} /></Field>
            <Field label="Why Citrinemarbles heading" wide><Input value={settings.home_why_heading || ""} onChange={(e) => set("home_why_heading", e.target.value)} /></Field>
            <Field label="Best sellers heading"><Input value={settings.home_best_heading || ""} onChange={(e) => set("home_best_heading", e.target.value)} /></Field>
            <Field label="Best sellers introduction"><Input value={settings.home_best_body || ""} onChange={(e) => set("home_best_body", e.target.value)} /></Field>
            <Field label="Our Story heading" wide><Input value={settings.home_story_heading || ""} onChange={(e) => set("home_story_heading", e.target.value)} /></Field>
            <Field label="Our Story text" wide><Textarea rows={5} value={settings.home_story_body || ""} onChange={(e) => set("home_story_body", e.target.value)} /></Field>
            <Field label="Our Story image URL" wide><Input value={settings.home_story_image || ""} onChange={(e) => set("home_story_image", e.target.value)} /></Field>
            <Field label="Craftsmanship preview heading" wide><Input value={settings.craftsmanship_preview_heading || ""} onChange={(e) => set("craftsmanship_preview_heading", e.target.value)} /></Field>
            <Field label="Craftsmanship preview text" wide><Textarea value={settings.craftsmanship_preview_body || ""} onChange={(e) => set("craftsmanship_preview_body", e.target.value)} /></Field>
            <Field label="Testimonials heading"><Input value={settings.home_testimonials_heading || ""} onChange={(e) => set("home_testimonials_heading", e.target.value)} /></Field>
            <Field label="Testimonials introduction"><Input value={settings.home_testimonials_body || ""} onChange={(e) => set("home_testimonials_body", e.target.value)} /></Field>
            <Field label="Verified testimonials" wide><Textarea rows={6} value={settings.testimonials_content || ""} onChange={(e) => set("testimonials_content", e.target.value)} placeholder={"Customer name | Verified review\nCustomer name | Verified review"} /></Field>
            <Field label="Newsletter heading"><Input value={settings.home_newsletter_heading || ""} onChange={(e) => set("home_newsletter_heading", e.target.value)} /></Field>
            <Field label="Newsletter introduction"><Input value={settings.home_newsletter_body || ""} onChange={(e) => set("home_newsletter_body", e.target.value)} /></Field>
          </div>}

          {section === "shop" && <div className="form-grid">
            <Field label="Intro label" wide><Input value={settings.shop_hero_eyebrow || ""} onChange={(e) => set("shop_hero_eyebrow", e.target.value)} placeholder="The Citrinemarbles collection" /></Field>
            <Field label="Page heading" wide><Input value={settings.shop_hero_heading || ""} onChange={(e) => set("shop_hero_heading", e.target.value)} placeholder="Handcrafted marble, made for beautiful living." /></Field>
            <Field label="Introduction text" wide><Textarea rows={6} value={settings.shop_hero_body || ""} onChange={(e) => set("shop_hero_body", e.target.value)} /></Field>
            <Field label="Featured image URL" wide><Input value={settings.shop_hero_image || ""} onChange={(e) => set("shop_hero_image", e.target.value)} placeholder="Leave blank to use a product photograph automatically" /></Field>
            <Field label="Browse button label"><Input value={settings.shop_hero_button_label || ""} onChange={(e) => set("shop_hero_button_label", e.target.value)} placeholder="Browse all products" /></Field>
            <div className="settings-warning sm:col-span-2"><span>The two supporting photographs are selected automatically from published products, so this introduction never appears as an empty text-only section.</span></div>
          </div>}

          {section === "about" && <div className="form-grid">
            <Field label="Page heading" wide><Input value={settings.about_story_heading || ""} onChange={(e) => set("about_story_heading", e.target.value)} /></Field>
            <Field label="Story" wide><Textarea rows={7} value={settings.about_story_body || ""} onChange={(e) => set("about_story_body", e.target.value)} /></Field>
            <Field label="Image URL" wide><Input value={settings.about_image || ""} onChange={(e) => set("about_image", e.target.value)} /></Field>
            <Field label="Principles heading" wide><Input value={settings.about_principles_heading || ""} onChange={(e) => set("about_principles_heading", e.target.value)} placeholder="What We Stand For" /></Field>
            <Field label="Authenticity statement"><Input value={settings.about_authenticity || ""} onChange={(e) => set("about_authenticity", e.target.value)} /></Field>
            <Field label="Quality statement"><Input value={settings.about_quality || ""} onChange={(e) => set("about_quality", e.target.value)} /></Field>
            <Field label="Design statement"><Input value={settings.about_design || ""} onChange={(e) => set("about_design", e.target.value)} /></Field>
            <Field label="Trust statement"><Input value={settings.about_trust || ""} onChange={(e) => set("about_trust", e.target.value)} /></Field>
            <Field label="Vision heading" wide><Input value={settings.about_vision_heading || ""} onChange={(e) => set("about_vision_heading", e.target.value)} /></Field>
            <Field label="Vision text" wide><Textarea value={settings.about_vision_body || ""} onChange={(e) => set("about_vision_body", e.target.value)} /></Field>
            <Field label="Values heading" wide><Input value={settings.about_values_heading || ""} onChange={(e) => set("about_values_heading", e.target.value)} /></Field>
            <Field label="Values text" wide><Textarea value={settings.about_values_body || ""} onChange={(e) => set("about_values_body", e.target.value)} /></Field>
            <Field label="Closing text" wide><Textarea value={settings.about_closing_text || ""} onChange={(e) => set("about_closing_text", e.target.value)} /></Field>
          </div>}

          {section === "craftsmanship" && <div className="form-grid">
            <Field label="Introduction heading" wide><Input value={settings.craft_intro_heading || ""} onChange={(e) => set("craft_intro_heading", e.target.value)} /></Field>
            <Field label="Introduction" wide><Textarea rows={5} value={settings.craft_intro_body || ""} onChange={(e) => set("craft_intro_body", e.target.value)} /></Field>
            <Field label="Secondary introduction" wide><Textarea value={settings.craft_intro_secondary || ""} onChange={(e) => set("craft_intro_secondary", e.target.value)} /></Field>
            <Field label="Introduction image URL" wide><Input value={settings.craft_intro_image || ""} onChange={(e) => set("craft_intro_image", e.target.value)} /></Field>
            <Field label="Opening slider images" wide><Textarea rows={6} value={settings.craft_intro_gallery || ""} onChange={(e) => set("craft_intro_gallery", e.target.value)} placeholder={"One image per line:\n/image-url.jpg | Artisan carving marble"} /></Field>
            <Field label="Opening slider timing"><select className="form-control" value={settings.craft_slider_interval_seconds || "8"} onChange={(e) => set("craft_slider_interval_seconds", e.target.value)}><option value="5">Every 5 seconds</option><option value="8">Every 8 seconds</option><option value="10">Every 10 seconds</option><option value="15">Every 15 seconds</option><option value="30">Every 30 seconds</option></select></Field>
            <Field label="Process heading"><Input value={settings.craft_process_heading || ""} onChange={(e) => set("craft_process_heading", e.target.value)} placeholder="The Art of Marble Making" /></Field>
            <Field label="Process introduction" wide><Textarea value={settings.craft_process_body || ""} onChange={(e) => set("craft_process_body", e.target.value)} /></Field>
            {[1, 2, 3, 4].map((number) => <div className="contents" key={number}><Field label={`Process step ${number} title`}><Input value={settings[`craft_step_${number}_title`] || ""} onChange={(e) => set(`craft_step_${number}_title`, e.target.value)} /></Field><Field label={`Process step ${number} text`}><Textarea value={settings[`craft_step_${number}_body`] || ""} onChange={(e) => set(`craft_step_${number}_body`, e.target.value)} /></Field></div>)}
            <Field label="Craftsmanship highlights heading" wide><Input value={settings.craft_values_heading || ""} onChange={(e) => set("craft_values_heading", e.target.value)} placeholder="Why Our Craftsmanship Stands Out" /></Field>
            <Field label="Udaipur banner heading" wide><Input value={settings.craft_worldwide_heading || ""} onChange={(e) => set("craft_worldwide_heading", e.target.value)} /></Field>
            <Field label="Udaipur banner text" wide><Textarea value={settings.craft_worldwide_body || ""} onChange={(e) => set("craft_worldwide_body", e.target.value)} /></Field>
            <Field label="Udaipur banner image URL" wide><Input value={settings.craft_banner_image || ""} onChange={(e) => set("craft_banner_image", e.target.value)} /></Field>
            <Field label="Closing text" wide><Textarea value={settings.craft_closing_text || ""} onChange={(e) => set("craft_closing_text", e.target.value)} /></Field>
            <Field label="Button label"><Input value={settings.craft_cta_label || ""} onChange={(e) => set("craft_cta_label", e.target.value)} /></Field>
            <Field label="Button link"><Input value={settings.craft_cta_link || ""} onChange={(e) => set("craft_cta_link", e.target.value)} /></Field>
          </div>}

          {section === "contact" && <div className="form-grid">
            <Field label="Contact heading" wide><Input value={settings.contact_heading || ""} onChange={(e) => set("contact_heading", e.target.value)} /></Field>
            <Field label="Contact introduction" wide><Textarea value={settings.contact_intro || ""} onChange={(e) => set("contact_intro", e.target.value)} /></Field>
            <Field label="Form heading"><Input value={settings.contact_form_heading || ""} onChange={(e) => set("contact_form_heading", e.target.value)} placeholder="Send an enquiry" /></Field>
            <Field label="Form introduction"><Input value={settings.contact_form_body || ""} onChange={(e) => set("contact_form_body", e.target.value)} /></Field>
            <Field label="WhatsApp URL" wide><Input value={settings.whatsapp_url || ""} onChange={(e) => set("whatsapp_url", e.target.value)} placeholder="https://wa.me/..." /></Field>
            <Field label="Google Map embed URL" wide><Input value={settings.map_embed_url || ""} onChange={(e) => set("map_embed_url", e.target.value)} placeholder="https://www.google.com/maps?..." /></Field>
            <Field label="Instagram URL"><Input value={settings.instagram_url || ""} onChange={(e) => set("instagram_url", e.target.value)} /></Field>
            <Field label="Facebook URL"><Input value={settings.facebook_url || ""} onChange={(e) => set("facebook_url", e.target.value)} /></Field>
            <Field label="Shipping policy section" wide><Textarea rows={6} value={settings.shipping_policy_content || ""} onChange={(e) => set("shipping_policy_content", e.target.value)} /></Field>
            <Field label="Returns & refunds section" wide><Textarea rows={6} value={settings.returns_refunds_content || ""} onChange={(e) => set("returns_refunds_content", e.target.value)} /></Field>
            <Field label="Customer support section" wide><Textarea rows={6} value={settings.customer_support_content || ""} onChange={(e) => set("customer_support_content", e.target.value)} /></Field>
          </div>}

          {section === "sections" && <div className="space-y-8">
            <div className="settings-warning">
              <span><strong>Safe layout controls:</strong> “Fit content” removes unnecessary blank space, “Balanced” creates an editorial pause, and “Full screen” gives a feature section one complete viewport. Mobile pages may grow naturally when forms or accessibility require more room.</span>
            </div>
            <div className="section-control-groups">
              {managedPages.map((page) => (
                <section className="section-control-page" key={page.id}>
                  <div className="section-control-page-heading">
                    <div><p className="eyebrow">{page.label}</p><h3>Section size &amp; spacing</h3></div>
                    <a href={`https://web-091251uqyg96.skywork.website${page.path}`} target="_blank" rel="noreferrer">Preview page <ExternalLink className="h-3.5 w-3.5" /></a>
                  </div>
                  <div className="section-control-list">
                    {page.sections.map((pageSection) => {
                      const heightKey = `layout_${page.id}_${pageSection.id}_height`;
                      const spacingKey = `layout_${page.id}_${pageSection.id}_spacing`;
                      const height = (settings[heightKey] || pageSection.defaultHeight) as SectionHeightSetting;
                      const spacing = (settings[spacingKey] || pageSection.defaultSpacing) as SectionSpacingSetting;
                      return (
                        <article className="section-control-card" key={pageSection.id}>
                          <div className="section-control-card-heading">
                            <div><strong>{pageSection.label}</strong><small>{page.id}.{pageSection.id}</small></div>
                            <div className={`section-control-mini section-control-mini-${height} section-control-space-${spacing}`} aria-hidden="true"><span /><span /><span /></div>
                          </div>
                          <div className="section-control-fields">
                            <Field label="Height">
                              <select className="form-control" value={height} onChange={(e) => set(heightKey, e.target.value)}>
                                <option value="fit">Fit content</option>
                                <option value="balanced">Balanced</option>
                                <option value="full">Full screen</option>
                              </select>
                            </Field>
                            <Field label="Spacing">
                              <select className="form-control" value={spacing} onChange={(e) => set(spacingKey, e.target.value)}>
                                <option value="tight">Tight</option>
                                <option value="balanced">Balanced</option>
                                <option value="generous">Generous</option>
                              </select>
                            </Field>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>

            <section className="section-content-editor">
              <div className="settings-section-intro"><p className="eyebrow">Supporting pages &amp; galleries</p><h2>Content that previously required code</h2></div>
              <div className="form-grid">
                <Field label="Wedding & Event Gifts image bar" wide><Textarea rows={6} value={settings.wedding_event_image_bar || ""} onChange={(e) => set("wedding_event_image_bar", e.target.value)} placeholder={"One image per line:\n/image-url.jpg | Marble wedding return gift"} /></Field>
                <Field label="Wedding gift slider timing"><select className="form-control" value={settings.wedding_event_slider_interval_seconds || settings.craft_slider_interval_seconds || "8"} onChange={(e) => set("wedding_event_slider_interval_seconds", e.target.value)}><option value="5">Every 5 seconds</option><option value="8">Every 8 seconds</option><option value="10">Every 10 seconds</option><option value="15">Every 15 seconds</option><option value="30">Every 30 seconds</option></select></Field>
                <Field label="FAQ heading"><Input value={settings.faq_heading || ""} onChange={(e) => set("faq_heading", e.target.value)} placeholder="Frequently Asked Questions" /></Field>
                <Field label="FAQ introduction"><Input value={settings.faq_intro || ""} onChange={(e) => set("faq_intro", e.target.value)} /></Field>
                <Field label="FAQ questions & answers" wide><Textarea rows={8} value={settings.faq_items_content || ""} onChange={(e) => set("faq_items_content", e.target.value)} placeholder={"Question | Answer\nQuestion | Answer"} /></Field>
                <Field label="Care Guide heading"><Input value={settings.care_heading || ""} onChange={(e) => set("care_heading", e.target.value)} placeholder="Marble Care Guide" /></Field>
                <Field label="Care Guide introduction"><Input value={settings.care_intro || ""} onChange={(e) => set("care_intro", e.target.value)} /></Field>
                {[1, 2, 3].map((number) => <div className="contents" key={number}><Field label={`Care card ${number} title`}><Input value={settings[`care_card_${number}_title`] || ""} onChange={(e) => set(`care_card_${number}_title`, e.target.value)} /></Field><Field label={`Care card ${number} text`}><Textarea value={settings[`care_card_${number}_body`] || ""} onChange={(e) => set(`care_card_${number}_body`, e.target.value)} /></Field></div>)}
              </div>
            </section>
          </div>}

          {section === "shipping" && <div className="space-y-7">
            <div className="settings-warning">
              <Package className="h-5 w-5" />
              <span>These are editable starter estimates. Review them against your actual packing process and courier performance before treating them as a delivery promise.</span>
            </div>
            <div className="form-grid">
              <Field label="Show delivery estimates">
                <div className="settings-switch-row">
                  <Switch checked={settings.shipping_estimates_enabled !== "false"} onCheckedChange={(checked) => set("shipping_estimates_enabled", checked ? "true" : "false")} />
                  <span>{settings.shipping_estimates_enabled !== "false" ? "Enabled" : "Hidden from customers"}</span>
                </div>
              </Field>
              <Field label="Ready-stock preparation days">
                <Input type="number" min={0} max={365} value={settings.shipping_ready_handling_days || "3"} onChange={(e) => set("shipping_ready_handling_days", e.target.value)} />
              </Field>
              <Field label="Fragile-packing safety buffer">
                <Input type="number" min={0} max={30} value={settings.shipping_buffer_days || "2"} onChange={(e) => set("shipping_buffer_days", e.target.value)} />
              </Field>
              <Field label="Customer delivery note" wide>
                <Textarea rows={4} value={settings.shipping_estimate_note || DEFAULT_SHIPPING_NOTE} onChange={(e) => set("shipping_estimate_note", e.target.value)} />
              </Field>
            </div>
            <div className="shipping-zone-heading">
              <div><p className="eyebrow">Delivery zones</p><h3>Transit time by destination</h3></div>
              <Button type="button" variant="outline" onClick={() => saveShippingZones([
                ...shippingZones,
                {
                  id: `zone-${Date.now()}`,
                  label: `Zone ${shippingZones.length + 1}`,
                  countries: [],
                  transitMinDays: 5,
                  transitMaxDays: 10,
                  active: true
                }
              ])}><Plus className="h-4 w-4" />Add zone</Button>
            </div>
            <div className="shipping-zone-list">
              {shippingZones.map((zone) => (
                <article className="shipping-zone-card" key={zone.id}>
                  <div className="shipping-zone-card-heading">
                    <div className="settings-switch-row">
                      <Switch checked={zone.active} onCheckedChange={(checked) => updateShippingZone(zone.id, { active: checked })} />
                      <strong>{zone.active ? "Active" : "Hidden"}</strong>
                    </div>
                    <button type="button" aria-label={`Remove ${zone.label}`} disabled={shippingZones.length === 1} onClick={() => saveShippingZones(shippingZones.filter((item) => item.id !== zone.id))}><Trash2 className="h-4 w-4" /></button>
                  </div>
                  <div className="form-grid">
                    <Field label="Zone name"><Input value={zone.label} onChange={(e) => updateShippingZone(zone.id, { label: e.target.value })} /></Field>
                    <Field label="Countries or country codes"><Input value={zone.countries.join(", ")} onChange={(e) => updateShippingZone(zone.id, { countries: e.target.value.split(",").map((item) => item.trim()).filter(Boolean) })} placeholder="IN, India or * for all others" /></Field>
                    <Field label="Minimum transit days"><Input type="number" min={0} max={365} value={zone.transitMinDays} onChange={(e) => updateShippingZone(zone.id, { transitMinDays: Math.max(0, Number(e.target.value) || 0) })} /></Field>
                    <Field label="Maximum transit days"><Input type="number" min={0} max={365} value={zone.transitMaxDays} onChange={(e) => updateShippingZone(zone.id, { transitMaxDays: Math.max(zone.transitMinDays, Number(e.target.value) || 0) })} /></Field>
                  </div>
                </article>
              ))}
            </div>
            <p className="settings-preview-note"><strong>How the estimate works:</strong> the longest preparation time in the cart + the selected zone’s transit range + the fragile-packing buffer. Made-to-order preparation remains editable inside each product variant.</p>
          </div>}

          {section === "policies" && <div className="space-y-6">
            <div className="settings-warning"><FileText className="h-5 w-5" /><span>These are editable starter templates. Have the final wording reviewed for the countries where you sell.</span></div>
            <Field label="Shipping & returns"><Textarea rows={12} value={settings.shipping_returns_content || ""} onChange={(e) => set("shipping_returns_content", e.target.value)} /></Field>
            <Field label="Terms & conditions"><Textarea rows={12} value={settings.terms_content || ""} onChange={(e) => set("terms_content", e.target.value)} /></Field>
            <Field label="Privacy policy"><Textarea rows={12} value={settings.privacy_content || ""} onChange={(e) => set("privacy_content", e.target.value)} /></Field>
          </div>}

          {section === "seo" && <div>
            <div className="settings-warning"><span><strong>SEO</strong> means the title and summary shown in search engines. Product and category SEO stays inside the Products and Categories editors.</span></div>
            <div className="form-grid mt-6">
              <Field label="Default SEO title" wide><Input value={settings.seo_title || ""} onChange={(e) => set("seo_title", e.target.value)} /></Field>
              <Field label="Default SEO description" wide><Textarea value={settings.seo_description || ""} onChange={(e) => set("seo_description", e.target.value)} /></Field>
              <Field label="Homepage SEO title" wide><Input value={settings.home_seo_title || ""} onChange={(e) => set("home_seo_title", e.target.value)} placeholder="Premium Handcrafted Marble Décor from Udaipur | Citrinemarbles" /></Field>
              <Field label="Homepage SEO description" wide><Textarea value={settings.home_seo_description || ""} onChange={(e) => set("home_seo_description", e.target.value)} /></Field>
              <Field label="Products page SEO title" wide><Input value={settings.shop_seo_title || ""} onChange={(e) => set("shop_seo_title", e.target.value)} placeholder="Marble Home Décor Collection | Citrinemarbles" /></Field>
              <Field label="Products page SEO description" wide><Textarea value={settings.shop_seo_description || ""} onChange={(e) => set("shop_seo_description", e.target.value)} /></Field>
              <Field label="About SEO title" wide><Input value={settings.about_seo_title || ""} onChange={(e) => set("about_seo_title", e.target.value)} /></Field>
              <Field label="About SEO description" wide><Textarea value={settings.about_seo_description || ""} onChange={(e) => set("about_seo_description", e.target.value)} /></Field>
              <Field label="Craftsmanship SEO title" wide><Input value={settings.craft_seo_title || ""} onChange={(e) => set("craft_seo_title", e.target.value)} /></Field>
              <Field label="Craftsmanship SEO description" wide><Textarea value={settings.craft_seo_description || ""} onChange={(e) => set("craft_seo_description", e.target.value)} /></Field>
              <Field label="Contact SEO title" wide><Input value={settings.contact_seo_title || ""} onChange={(e) => set("contact_seo_title", e.target.value)} /></Field>
              <Field label="Contact SEO description" wide><Textarea value={settings.contact_seo_description || ""} onChange={(e) => set("contact_seo_description", e.target.value)} /></Field>
              <Field label="Shipping SEO title" wide><Input value={settings.shipping_seo_title || ""} onChange={(e) => set("shipping_seo_title", e.target.value)} /></Field>
              <Field label="Shipping SEO description" wide><Textarea value={settings.shipping_seo_description || ""} onChange={(e) => set("shipping_seo_description", e.target.value)} /></Field>
            </div>
          </div>}

          {section === "design" && <div className="form-grid">
            <Field label="Heading font"><select className="form-control" value={settings.heading_font_family || "dm-serif-display"} onChange={(e) => set("heading_font_family", e.target.value)}><option value="dm-serif-display">DM Serif Display</option><option value="playfair-display">Playfair Display</option><option value="cormorant-garamond">Cormorant Garamond</option><option value="libre-baskerville">Libre Baskerville</option></select></Field>
            <Field label="Body font"><select className="form-control" value={settings.body_font_family || "fira-sans"} onChange={(e) => set("body_font_family", e.target.value)}><option value="fira-sans">Fira Sans</option><option value="inter">Inter</option><option value="source-sans-3">Source Sans 3</option><option value="lato">Lato</option></select></Field>
            <Field label="Body text size"><select className="form-control" value={settings.base_font_size || "16"} onChange={(e) => set("base_font_size", e.target.value)}><option value="15">Compact · 15px</option><option value="16">Standard · 16px</option><option value="17">Comfortable · 17px</option><option value="18">Large · 18px</option></select></Field>
            <Field label="Heading size"><select className="form-control" value={settings.heading_scale || "1"} onChange={(e) => set("heading_scale", e.target.value)}><option value="0.9">Refined</option><option value="1">Balanced</option><option value="1.1">Editorial</option></select></Field>
            <Field label="Section scrolling"><select className="form-control" value={settings.section_scroll_mode || "snap"} onChange={(e) => set("section_scroll_mode", e.target.value)}><option value="snap">Smooth section snapping</option><option value="smooth">Smooth scrolling without snap</option><option value="standard">Standard scrolling</option></select></Field>
            <Field label="Section height"><select className="form-control" value={settings.section_height_mode || "full"} onChange={(e) => set("section_height_mode", e.target.value)}><option value="full">Full viewport sections</option><option value="compact">Content-height sections</option></select></Field>
            <div className="settings-warning sm:col-span-2"><span>Font choices are intentionally limited to tested combinations so the full-screen sections remain readable on desktop and mobile.</span></div>
          </div>}
        </div>

        <SettingsPreview settings={settings} section={section} />
      </div>

      <div className={`settings-savebar ${dirty ? "is-dirty" : ""}`}>
        <div><strong>{dirty ? "You have unsaved changes" : "All changes are saved"}</strong><span>{dirty ? "Your preview is current, but the public Website has not changed yet." : "Choose any page above to continue editing."}</span></div>
        <div className="flex gap-3">
          <Button type="button" variant="outline" disabled={!dirty || saving} onClick={() => setSettings(baseline)}><RotateCcw className="h-4 w-4" />Discard</Button>
          <Button type="submit" disabled={!dirty || saving}><Save className="h-4 w-4" />{saving ? "Saving…" : "Save Website changes"}</Button>
        </div>
      </div>
    </form>
  );
}

export default function AdminPage() {
  usePageMeta({ title: "Citrinemarbles Admin", description: "Manage the Citrinemarbles catalog, inventory, orders and site settings.", robots: "noindex,nofollow" });
  const [tab, setTab] = useState<AdminTab>("dashboard");
  const client = useQueryClient();
  const bootstrap = useQuery({ queryKey: ["admin", "bootstrap"], queryFn: () => adminRequest<BootstrapState>("/bootstrap-status") });
  const state = bootstrap.data;
  const panel = useMemo(() => {
    if (tab === "products") return <ProductsPanel />;
    if (tab === "categories") return <CategoriesPanel />;
    if (tab === "orders") return <OrdersPanel />;
    if (tab === "discounts") return <DiscountsPanel />;
    if (tab === "people") return <PeoplePanel />;
    if (tab === "settings") return <SettingsPanel />;
    return <AnalyticsDashboardPanel />;
  }, [tab]);

  if (bootstrap.isPending) return <div className="min-h-screen bg-stone p-8"><div className="empty-state mx-auto max-w-lg">Checking administrator access…</div></div>;
  if (!state) return <div className="min-h-screen bg-stone p-8"><div className="empty-state mx-auto max-w-lg">Administrator access could not be checked.</div></div>;
  if (state.currentRole !== "admin") return <div className="min-h-screen bg-stone p-8"><AdminBootstrap state={state} onReady={() => client.invalidateQueries({ queryKey: ["admin", "bootstrap"] })} /></div>;

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <Link to="/" className="admin-brand" aria-label="Citrinemarbles storefront"><BrandLogo /></Link>
        <p className="mt-2 text-xs uppercase tracking-[.2em] text-white/45">Administration</p>
        <nav className="mt-10 space-y-1">{tabs.map((item) => <button key={item.id} onClick={() => setTab(item.id)} className={`admin-nav-item ${tab === item.id ? "active" : ""}`}><item.icon className="h-4 w-4" />{item.label}</button>)}</nav>
        <div className="mt-auto pt-10"><Link className="admin-nav-item" to="/"><Mail className="h-4 w-4" />View storefront</Link></div>
      </aside>
      <main className="admin-main">{panel}</main>
    </div>
  );
}
