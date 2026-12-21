import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { ArrowUpRight, Check, ShoppingBag, X } from "lucide-react";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { StorefrontPageRenderer } from "@/components/storefront/StorefrontPageRenderer";
import { TemplateSiteRenderer } from "@/components/TemplateMarketplace";
import type { MarketplaceTemplate } from "@/components/template/types";
import "./publicStorefront.css";

const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 });

function setMeta(name: string, content: string | null | undefined, attribute: "name" | "property" = "name") {
  if (!content) return;
  let tag = document.head.querySelector(`meta[${attribute}="${name}"]`);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attribute, name);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
}

export default function PublicStorefront() {
  const [location] = useLocation();
  const clean = location.split("?")[0];
  const parts = clean.split("/").filter(Boolean);
  const slug = parts[1] ?? "";
  const pageSlug = parts[2];
  const preview = new URLSearchParams(window.location.search).get("preview") ?? undefined;
  const storeQuery = trpc.storefront.get.useQuery({ slug, page: pageSlug, preview }, { enabled: Boolean(slug), retry: false });
  const snapshot = storeQuery.data?.settings.templateSnapshot as MarketplaceTemplate | undefined;
  const templateId = storeQuery.data?.settings.templateId ?? "";
  const templateQuery = trpc.templates.getPublished.useQuery({ id: templateId }, { enabled: Boolean(templateId) && !snapshot, retry: false });
  const template = (snapshot ?? templateQuery.data) as MarketplaceTemplate | undefined;
  const createOrder = trpc.storefront.createOrder.useMutation();
  const enquiry = trpc.storefront.submitEnquiry.useMutation();
  const [cart, setCart] = useState<Record<number, number>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [ordered, setOrdered] = useState<{ orderNumber: string; total: string } | null>(null);
  const [orderError, setOrderError] = useState("");
  const [fulfillment, setFulfillment] = useState<"pickup" | "delivery">("pickup");
  const [enquiryMessage, setEnquiryMessage] = useState("");

  const products = storeQuery.data?.products ?? [];
  const cartItems = useMemo(() => Object.entries(cart).map(([id, quantity]) => {
    const product = products.find(item => item.id === Number(id));
    return { product, quantity };
  }).filter((item): item is { product: typeof products[number]; quantity: number } => Boolean(item.product)), [cart, products]);
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cartItems.reduce((sum, item) => sum + Number(item.product.price) * item.quantity, 0);

  useEffect(() => {
    const data = storeQuery.data;
    if (!data) return;
    const seo = data.settings.seo;
    const page = data.page;
    document.title = page?.seoTitle || seo?.title || `${data.business.name} — ${data.business.businessType ?? "Nigeria"}`;
    setMeta("description", page?.seoDescription || seo?.description);
    setMeta("robots", seo?.robots);
    setMeta("og:title", page?.seoTitle || seo?.title, "property");
    setMeta("og:description", page?.seoDescription || seo?.description, "property");
    setMeta("og:image", seo?.ogImage, "property");
    if (seo?.favicon) {
      let icon = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (!icon) { icon = document.createElement("link"); icon.rel = "icon"; document.head.appendChild(icon); }
      icon.href = seo.favicon;
    }
    document.querySelectorAll("script[data-naijashop-analytics]").forEach(script => script.remove());
    if (seo?.analyticsProvider === "plausible" && seo.analyticsId) {
      const script = document.createElement("script");
      script.defer = true;
      script.dataset.naijashopAnalytics = "true";
      script.dataset.domain = seo.analyticsId;
      script.src = "https://plausible.io/js/script.js";
      document.head.appendChild(script);
    }
    if (seo?.analyticsProvider === "ga4" && seo.analyticsId) {
      const loader = document.createElement("script");
      loader.async = true;
      loader.dataset.naijashopAnalytics = "true";
      loader.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(seo.analyticsId)}`;
      document.head.appendChild(loader);
      const inline = document.createElement("script");
      inline.dataset.naijashopAnalytics = "true";
      inline.textContent = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(seo.analyticsId)});`;
      document.head.appendChild(inline);
    }
  }, [storeQuery.data]);

  if (storeQuery.isLoading) {
    return <div className="ps-loading"><span className="ps-spinner" /><p>Opening the website…</p></div>;
  }
  if (storeQuery.error || !storeQuery.data) {
    return <div className="ps-not-found">
      <span className="ps-eyebrow">NAIJASHOP</span>
      <h1>This page is not available.</h1>
      <p>{storeQuery.error?.message ?? "The website may have moved, been unpublished or never existed."}</p>
      <Link href="/" className="ps-button">Explore NaijaShop <ArrowUpRight size={15} /></Link>
    </div>;
  }

  const data = storeQuery.data;
  if (data.notFound) {
    const seo = data.settings.seo;
    return <div className="ps-not-found ps-themed" style={{ "--ps-accent": data.settings.theme?.accentColor ?? "#F05D45" } as React.CSSProperties}>
      <span className="ps-eyebrow">{data.business.name}</span>
      <h1>{seo?.notFoundTitle || "Page not found"}</h1>
      <p>{seo?.notFoundBody || "The page you are looking for may have moved or no longer exists."}</p>
      <a href={`/store/${data.business.slug}`} className="ps-button">Back to home <ArrowUpRight size={15} /></a>
    </div>;
  }
  const hasPages = data.pages.length > 0 && Boolean(data.page);
  const submitOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setOrderError("");
    const form = new FormData(event.currentTarget);
    try {
      const result = await createOrder.mutateAsync({
        slug,
        customerName: String(form.get("customerName") ?? ""),
        customerPhone: String(form.get("customerPhone") ?? ""),
        customerEmail: String(form.get("customerEmail") ?? ""),
        fulfillmentMethod: fulfillment,
        shippingAddress: fulfillment === "delivery" ? {
          recipientName: String(form.get("customerName") ?? ""),
          phone: String(form.get("customerPhone") ?? ""),
          email: String(form.get("customerEmail") ?? "") || null,
          address: String(form.get("address") ?? ""),
          city: String(form.get("city") ?? ""),
          state: String(form.get("state") ?? ""),
          postalCode: String(form.get("postalCode") ?? ""),
          country: "Nigeria",
        } : undefined,
        notes: String(form.get("notes") ?? ""),
        items: cartItems.map(item => ({ productId: item.product.id, quantity: item.quantity })),
      });
      setOrdered({ orderNumber: result.orderNumber, total: String(result.total) });
      setCart({});
      setCartOpen(true);
    } catch (caught) {
      setOrderError(caught instanceof Error ? caught.message : "The order could not be placed.");
    }
  };

  return <div className="ps-root">
    {data.isPreview && <div className="ps-preview-bar"><span>Preview mode</span><p>You are viewing an unpublished draft through a private link.</p></div>}
    {hasPages ? <StorefrontPageRenderer
      template={template}
      config={data.settings}
      pages={data.pages}
      page={data.page!}
      business={data.business}
      products={data.products}
      device="desktop"
      mode={data.isPreview ? "preview" : "live"}
      onAddToCart={productId => { setCart(current => ({ ...current, [productId]: (current[productId] ?? 0) + 1 })); setOrdered(null); setCartOpen(true); }}
      cartCount={cartCount}
      submitEnquiry={async payload => {
        setEnquiryMessage("");
        try {
          const result = await enquiry.mutateAsync({ slug, ...payload });
          setEnquiryMessage(result.message);
        } catch (caught) {
          setEnquiryMessage(caught instanceof Error ? caught.message : "The enquiry could not be sent.");
        }
      }}
      enquiryPending={enquiry.isPending}
      enquiryMessage={enquiryMessage}
    /> : template ? <TemplateSiteRenderer
      template={template}
      subcategories={template.industrySubcategories}
      device="desktop"
      live
      business={data.business}
      products={data.products}
      sections={data.settings.sections}
      hiddenSections={data.settings.hiddenSections}
      heroTitle={data.settings.heroTitle}
      heroSubtitle={data.settings.heroSubtitle}
      ctaLabel={data.settings.ctaLabel}
      primaryColor={data.settings.primaryColor}
      accentColor={data.settings.accentColor}
      fontFamily={data.settings.fontFamily}
      heroLayout={data.settings.heroLayout}
      showAnnouncement={data.settings.showAnnouncement}
    /> : <div className="ps-not-found"><h1>This website is being prepared.</h1><p>Publish a template to bring it online.</p></div>}

    {hasPages && cartCount > 0 && <button type="button" className="ps-cart-fab" onClick={() => setCartOpen(true)} aria-label={`Open basket with ${cartCount} items`}>
      <ShoppingBag size={18} /><span>{cartCount}</span><strong>{naira.format(cartTotal)}</strong>
    </button>}

    {cartOpen && <div className="ps-drawer-overlay" onClick={() => setCartOpen(false)}>
      <aside className="ps-drawer" onClick={event => event.stopPropagation()}>
        <button type="button" className="ps-drawer-close" onClick={() => setCartOpen(false)} aria-label="Close basket"><X size={17} /></button>
        {ordered ? <div className="ps-order-done">
          <span className="ps-done-mark"><Check size={22} /></span>
          <span className="ps-eyebrow">ORDER RECEIVED</span>
          <h2>Thank you.</h2>
          <p>The business has received your order and will confirm payment and fulfilment.</p>
          <strong>{ordered.orderNumber}</strong>
          <span>{naira.format(Number(ordered.total))}</span>
          <button type="button" className="ps-button" onClick={() => setOrdered(null)}>Continue browsing</button>
        </div> : <>
          <span className="ps-eyebrow">YOUR BASKET</span>
          <h2>{cartCount} item{cartCount === 1 ? "" : "s"}</h2>
          <div className="ps-cart-lines">{cartItems.map(item => <div key={item.product.id} className="ps-cart-line">
            <div className="ps-cart-thumb">{item.product.images?.[0] ? <img src={item.product.images[0]} alt="" /> : <span />}</div>
            <div><strong>{item.product.name}</strong><small>{item.product.category ?? "Product"} · Qty {item.quantity}</small></div>
            <strong>{naira.format(Number(item.product.price) * item.quantity)}</strong>
          </div>)}</div>
          <div className="ps-cart-total"><span>Subtotal</span><strong>{naira.format(cartTotal)}</strong></div>
          <form className="ps-checkout" onSubmit={submitOrder}>
            <div className="ps-toggle"><button type="button" className={fulfillment === "pickup" ? "active" : ""} onClick={() => setFulfillment("pickup")}>Pickup</button><button type="button" className={fulfillment === "delivery" ? "active" : ""} onClick={() => setFulfillment("delivery")}>Delivery</button></div>
            <label>Full name<input name="customerName" required placeholder="Your name" /></label>
            <label>Phone<input name="customerPhone" required placeholder="080 0000 0000" /></label>
            <label>Email<input name="customerEmail" type="email" placeholder="you@example.com" /></label>
            {fulfillment === "delivery" && <>
              <label>Delivery address<input name="address" required placeholder="Street and area" /></label>
              <div className="ps-form-row"><label>City<input name="city" required placeholder="Lagos" /></label><label>State<input name="state" required placeholder="Lagos" /></label></div>
            </>}
            <label>Notes<textarea name="notes" rows={2} placeholder="Anything the business should know" /></label>
            {orderError && <p className="ps-order-error">{orderError}</p>}
            <button type="submit" className="ps-button" disabled={createOrder.isPending || !cartItems.length}>{createOrder.isPending ? "Sending order…" : "Place order"} <ArrowUpRight size={14} /></button>
            <small>No card is charged on this step. The business confirms payment and fulfilment directly.</small>
          </form>
        </>}
      </aside>
    </div>}
  </div>;
}
