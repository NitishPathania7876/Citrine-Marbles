import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { calculateShippingEstimate, getShippingConfig } from "@repo/shared/shipping";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { authClient } from "@/lib/auth";
import { getCart, getOrders, removeCartItem, submitOrder, updateCartItem, type Cart, type Order } from "@/lib/storefront";
import { useCurrency } from "@/components/store/CurrencyProvider";
import { usePageMeta } from "@/lib/page-meta";
import { useAnalytics } from "@/components/store/AnalyticsProvider";

function money(cents: number, currency: string) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(cents / 100);
}

function shippingDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
}

function OrderCard({ order }: { order: Order }) {
  const estimate = order.shippingAddress?.deliveryEstimate;
  return (
    <article className="order-card">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">Order {order.orderNumber}</p>
          <h2 className="mt-2 font-display text-3xl">{money(order.totalCents, order.currency)}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{new Date(order.createdAt).toLocaleString()}</p>
        </div>
        <span className={`status-pill status-${order.status}`}>{order.status.replace(/_/g, " ")}</span>
      </div>
      <div className="mt-6 grid gap-4 border-t border-walnut/15 pt-5 text-sm sm:grid-cols-3">
        <div><p className="detail-label">Currency</p><p>{order.currency}</p></div>
        <div><p className="detail-label">Rate snapshot</p><p>{order.exchangeRate} · {order.rateAsOf}</p></div>
        <div><p className="detail-label">Payment</p><p>{order.status === "pending_payment" ? "Awaiting confirmation" : order.status.replace(/_/g, " ")}</p></div>
      </div>
      {estimate && (
        <div className="order-delivery-estimate">
          <p className="detail-label">Delivery estimate saved with this order</p>
          <p><strong>{estimate.zoneLabel}</strong> · {shippingDate(estimate.estimatedFrom)} – {shippingDate(estimate.estimatedTo)} · {estimate.totalMinDays}–{estimate.totalMaxDays} business days</p>
        </div>
      )}
    </article>
  );
}

export function CartPage() {
  usePageMeta({ title: "Your Cart | Citrinemarbles", description: "Review your Citrinemarbles order request and delivery details.", robots: "noindex,nofollow" });
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { currency, format, rateDate, settings } = useCurrency();
  const { data: session } = authClient.useSession();
  const { track } = useAnalytics();
  const checkoutTracked = useRef(false);
  const cartQuery = useQuery({ queryKey: ["cart"], queryFn: getCart });
  const cart = cartQuery.data?.cart;
  const [submitting, setSubmitting] = useState(false);
  const [country, setCountry] = useState("");
  const shippingConfig = useMemo(() => getShippingConfig(settings), [settings]);
  const preparationDays = useMemo(
    () => Math.max(
      shippingConfig.readyHandlingDays,
      ...(cart?.items ?? []).map((item) =>
        item.stockMode === "made_to_order"
          ? item.leadTimeDays ?? shippingConfig.readyHandlingDays
          : shippingConfig.readyHandlingDays
      )
    ),
    [cart?.items, shippingConfig.readyHandlingDays]
  );
  const shippingEstimate = country.trim()
    ? calculateShippingEstimate(settings, country, preparationDays)
    : null;
  useEffect(() => {
    if (!cart?.items.length || checkoutTracked.current) return;
    checkoutTracked.current = true;
    track("checkout_started", {});
  }, [cart?.items.length, track]);

  const refresh = (next: Cart) => queryClient.setQueryData(["cart"], { cart: next });
  const change = async (id: string, quantity: number) => {
    try { refresh((await updateCartItem(id, quantity)).cart); } catch (error) { toast.error(error instanceof Error ? error.message : "Cart update failed"); }
  };
  const remove = async (id: string) => {
    try { refresh((await removeCartItem(id)).cart); } catch (error) { toast.error(error instanceof Error ? error.message : "Could not remove item"); }
  };
  const checkout = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSubmitting(true);
    try {
      const result = await submitOrder({
        customerName: String(form.get("customerName") || ""),
        customerEmail: String(form.get("customerEmail") || ""),
        shippingAddress: {
          line1: String(form.get("line1") || ""),
          line2: String(form.get("line2") || ""),
          city: String(form.get("city") || ""),
          region: String(form.get("region") || ""),
          postalCode: String(form.get("postalCode") || ""),
          country: String(form.get("country") || "")
        },
        customerNote: String(form.get("customerNote") || ""),
        discountCode: String(form.get("discountCode") || ""),
        displayCurrency: currency
      });
      await queryClient.invalidateQueries({ queryKey: ["cart"] });
      track("order_submitted", { orderId: result.order.id });
      toast.success(`Order ${result.order.orderNumber} has been saved.`);
      navigate("/account");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not place the order"); }
    finally { setSubmitting(false); }
  };

  if (cartQuery.isPending) return <section className="site-container py-24"><div className="empty-state">Loading your cart…</div></section>;
  if (!cart?.items.length) return (
    <section className="site-container py-24 text-center">
      <ShoppingBag className="mx-auto h-9 w-9 text-walnut" />
      <h1 className="mt-6 font-display text-5xl">Your cart is quiet.</h1>
      <p className="mx-auto mt-4 max-w-lg text-muted-foreground">Explore the collection and add an object you would like Citrinemarbles to reserve or make for you.</p>
      <Button asChild className="mt-8"><Link to="/shop">Explore products</Link></Button>
    </section>
  );

  return (
    <section className="site-container py-14 md:py-20">
      <p className="eyebrow">Your selection</p>
      <h1 className="mt-3 font-display text-5xl md:text-6xl">Cart & order request</h1>
      <div className="mt-12 grid gap-12 lg:grid-cols-[1.05fr_.95fr]">
        <div className="space-y-4">
          {cart.items.map((item) => (
            <article key={item.id} className="cart-line">
              <div className="cart-thumb">
                {item.imageUrl ? <img src={item.imageUrl} alt={item.imageAlt || item.productName} /> : <img src="/assets/slots/home.hero.jpg" alt="" aria-hidden="true" className="product-placeholder-image" />}
              </div>
              <div className="min-w-0 flex-1">
                <Link to={`/product/${item.productSlug}`} className="font-display text-2xl">{item.productName}</Link>
                <p className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">{item.variantName} · {item.sku}</p>
                <p className="mt-3 text-sm font-semibold">{format(item.lineTotalCents)}</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.stockMode === "made_to_order" ? `Preparation: approximately ${item.leadTimeDays ?? shippingConfig.readyHandlingDays} business days` : `Ready-stock preparation: approximately ${shippingConfig.readyHandlingDays} business days`}</p>
                <div className="mt-4 flex items-center gap-2">
                  <button className="quantity-button" onClick={() => change(item.id, item.quantity - 1)} aria-label="Decrease quantity"><Minus className="h-3 w-3" /></button>
                  <span className="w-8 text-center text-sm">{item.quantity}</span>
                  <button className="quantity-button" onClick={() => change(item.id, item.quantity + 1)} aria-label="Increase quantity"><Plus className="h-3 w-3" /></button>
                  <button className="ml-auto p-2 text-muted-foreground hover:text-foreground" onClick={() => remove(item.id)} aria-label="Remove item"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            </article>
          ))}
          <div className="flex justify-between border-t border-walnut/20 pt-6 text-lg"><span>Subtotal</span><strong>{format(cart.subtotalCents)}</strong></div>
          <p className="text-xs leading-6 text-muted-foreground">Displayed in {currency}{rateDate ? ` using the rate dated ${rateDate}` : ""}. Shipping charges are confirmed separately.</p>
        </div>
        <form onSubmit={checkout} className="checkout-panel">
          <div>
            <p className="eyebrow">Delivery details</p>
            <h2 className="mt-2 font-display text-4xl">Request this order</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">This saves the order and reserves eligible stock. It does not charge a payment card yet.</p>
          </div>
          <div className="form-grid mt-8">
            <div className="sm:col-span-2"><Label htmlFor="customerName">Name</Label><Input id="customerName" name="customerName" defaultValue={session?.user?.name || ""} required className="mt-2" /></div>
            <div className="sm:col-span-2"><Label htmlFor="customerEmail">Email</Label><Input id="customerEmail" name="customerEmail" type="email" defaultValue={session?.user?.email || ""} required className="mt-2" /></div>
            <div className="sm:col-span-2"><Label htmlFor="line1">Address</Label><Input id="line1" name="line1" required className="mt-2" /></div>
            <div className="sm:col-span-2"><Label htmlFor="line2">Address line 2</Label><Input id="line2" name="line2" className="mt-2" /></div>
            <div><Label htmlFor="city">City</Label><Input id="city" name="city" required className="mt-2" /></div>
            <div><Label htmlFor="region">State / region</Label><Input id="region" name="region" required className="mt-2" /></div>
            <div><Label htmlFor="postalCode">Postal code</Label><Input id="postalCode" name="postalCode" required className="mt-2" /></div>
            <div><Label htmlFor="country">Country</Label><Input id="country" name="country" required className="mt-2" value={country} onChange={(event) => setCountry(event.target.value)} placeholder="India, United States…" /></div>
            <div><Label htmlFor="discountCode">Discount code</Label><Input id="discountCode" name="discountCode" placeholder="Optional" className="mt-2" /></div>
            <div className="sm:col-span-2"><Label htmlFor="customerNote">Order note</Label><Textarea id="customerNote" name="customerNote" rows={3} className="mt-2" /></div>
          </div>
          {shippingConfig.enabled && (
            <div className="delivery-estimate mt-6" aria-live="polite">
              <p className="detail-label">Estimated delivery window</p>
              {shippingEstimate ? (
                <>
                  <strong>{shippingEstimate.zoneLabel} · {shippingEstimate.totalMinDays}–{shippingEstimate.totalMaxDays} business days</strong>
                  <p className="delivery-estimate-dates">{shippingDate(shippingEstimate.estimatedFrom)} – {shippingDate(shippingEstimate.estimatedTo)}</p>
                  <p>{shippingEstimate.preparationDays} preparation + {shippingEstimate.transitMinDays}–{shippingEstimate.transitMaxDays} transit + {shippingEstimate.bufferDays} fragile-packing buffer.</p>
                </>
              ) : <p>Enter the delivery country to see the administrator-set estimate.</p>}
              <small>{shippingConfig.note}</small>
            </div>
          )}
          <Button type="submit" size="lg" className="mt-7 w-full" disabled={submitting}>{submitting ? "Saving order…" : "Place order request"}</Button>
        </form>
      </div>
    </section>
  );
}

export function AccountPage() {
  usePageMeta({ title: "Your Account | Citrinemarbles", description: "Review your Citrinemarbles order history and account.", robots: "noindex,nofollow" });
  const navigate = useNavigate();
  const { data: session } = authClient.useSession();
  const orders = useQuery({ queryKey: ["orders"], queryFn: getOrders });
  const signOut = async () => { await authClient.signOut(); navigate("/"); };
  return (
    <section className="site-container py-16 md:py-24">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div><p className="eyebrow">Your account</p><h1 className="mt-3 font-display text-5xl">Welcome, {session?.user?.name || "collector"}.</h1><p className="mt-4 text-muted-foreground">{session?.user?.email}</p></div>
        <div className="flex gap-3"><Button asChild variant="outline"><Link to="/admin">Admin panel</Link></Button><Button variant="ghost" onClick={signOut}>Sign out</Button></div>
      </div>
      <div className="mt-14">
        <h2 className="font-display text-4xl">Order history</h2>
        <div className="mt-7 space-y-4">
          {orders.isPending ? <div className="empty-state">Loading orders…</div> : orders.data?.orders.length ? orders.data.orders.map((order) => <OrderCard key={order.id} order={order} />) : (
            <div className="empty-state"><p>You have not placed an order request yet.</p><Button asChild className="mt-5"><Link to="/shop">Explore the collection</Link></Button></div>
          )}
        </div>
      </div>
    </section>
  );
}
