import { useMemo, useState } from "react";
import { Download, Package, Pencil, Plus, ReceiptText, RefreshCw, Search, Trash2, Users, X } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { formatNaira } from "@/lib/demoData";
import { useActiveBusiness } from "@/lib/activeBusiness";

type ProductRow = {
  id: number; name: string; sku: string | null; category: string | null; description: string | null;
  price: string; stockQuantity: number; weightGrams: number; options: unknown; images: unknown;
  status: "draft" | "active" | "archived";
};

type OrderRow = {
  id: number; orderNumber: string; channel: string; status: string; paymentStatus: string;
  total: string; createdAt: string | Date;
  items: Array<{ id: number; productName: string; quantity: number; lineTotal: string }>;
};

type CustomerRow = {
  id: number; name: string; email: string | null; phone: string | null; notes: string | null;
  createdAt: string | Date;
};

function parseVariantGroups(value: string) {
  return value.split("\n").map(line => line.trim()).filter(Boolean).map(line => {
    const [name, values] = line.split(":");
    return { name: (name ?? "").trim(), values: (values ?? "").split(",").map(item => item.trim()).filter(Boolean) };
  }).filter(group => group.name && group.values.length);
}

function formatVariantGroups(value: unknown) {
  if (!Array.isArray(value)) return "";
  return value.map(group => {
    const item = group as { name?: string; values?: string[] };
    return `${item.name ?? ""}: ${(item.values ?? []).join(", ")}`;
  }).join("\n");
}

const dateFormat = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric" });

function formatDate(value: string | Date | null | undefined) {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateFormat.format(date);
}

function downloadCsv(filename: string, rows: Array<Record<string, unknown>>) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const escape = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const csv = [headers.join(","), ...rows.map(row => headers.map(header => escape(row[header])).join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function ProductsWorkspace() {
  const { business } = useActiveBusiness();
  const businessId = business?.id ?? 0;
  const utils = trpc.useUtils();
  const products = trpc.products.list.useQuery({ businessId }, { enabled: !!businessId });
  const categories = trpc.categories.list.useQuery({ businessId }, { enabled: !!businessId });
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<ProductRow | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", category: "", price: "", stock: "", weight: "500", description: "", image: "", variants: "" });
  const invalidate = async () => { await Promise.all([utils.products.list.invalidate(), utils.categories.list.invalidate(), utils.industryWorkspace.workspace.invalidate()]); };
  const create = trpc.products.create.useMutation({ onSuccess: async () => { toast.success("Product added."); setOpen(false); await invalidate(); }, onError: error => toast.error(error.message) });
  const update = trpc.products.update.useMutation({ onSuccess: async () => { toast.success("Product updated."); setOpen(false); await invalidate(); }, onError: error => toast.error(error.message) });
  const archive = trpc.products.archive.useMutation({ onSuccess: async () => { toast.success("Product archived."); await invalidate(); }, onError: error => toast.error(error.message) });
  const rows = (products.data ?? []) as ProductRow[];
  const filtered = useMemo(() => rows.filter(product => !search || `${product.name} ${product.category ?? ""} ${product.sku ?? ""}`.toLowerCase().includes(search.toLowerCase())), [rows, search]);

  const startNew = () => { setEditing(null); setForm({ name: "", category: "", price: "", stock: "", weight: "500", description: "", image: "", variants: "" }); setOpen(true); };
  const startEdit = (product: ProductRow) => {
    setEditing(product);
    setForm({ name: product.name, category: product.category ?? "", price: String(product.price), stock: String(product.stockQuantity), weight: String(product.weightGrams), description: product.description ?? "", image: Array.isArray(product.images) ? String(product.images[0] ?? "") : "", variants: formatVariantGroups(product.options) });
    setOpen(true);
  };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const images = form.image.trim() ? [form.image.trim()] : [];
    const options = parseVariantGroups(form.variants);
    if (editing) {
      update.mutate({
        businessId, productId: editing.id, name: form.name.trim(), sku: editing.sku, category: form.category.trim() || null,
        description: form.description.trim() || null, price: Number(form.price), stockQuantity: Number(form.stock || 0),
        weightGrams: Math.max(100, Math.min(2000, Math.round(Number(form.weight || 500) / 50) * 50)),
        options,
        images, status: editing.status,
      });
    } else {
      create.mutate({
        businessId, name: form.name.trim(), category: form.category.trim() || undefined,
        price: Number(form.price), stockQuantity: Number(form.stock || 0),
        weightGrams: Math.max(100, Math.min(2000, Math.round(Number(form.weight || 500) / 50) * 50)),
        description: form.description.trim() || undefined, images, options, status: "active",
      });
    }
  };

  return <div className="subview">
    <div className="subview-head"><div><span className="eyebrow">CATALOGUE / LIVE RECORDS</span><h2>Products</h2><p>Your catalogue is stored against this business and used by your storefront and orders.</p></div><div className="subview-actions"><button className="iw-btn iw-btn-secondary" onClick={() => downloadCsv("products.csv", rows.map(row => ({ name: row.name, sku: row.sku, category: row.category, price: row.price, stock: row.stockQuantity, status: row.status })))}><Download size={15} /> Export</button><button className="iw-btn iw-btn-primary" onClick={startNew}><Plus size={15} /> Add product</button></div></div>
    <div className="subview-stats"><div><span>Total products</span><strong>{rows.length}</strong></div><div><span>Low stock</span><strong className="coral-text">{rows.filter(product => product.stockQuantity > 0 && product.stockQuantity <= 5).length}</strong></div><div><span>Out of stock</span><strong>{rows.filter(product => product.stockQuantity === 0).length}</strong></div><div><span>Catalogue value</span><strong>{formatNaira(rows.reduce((total, product) => total + Number(product.price) * product.stockQuantity, 0))}</strong></div></div>
    <div className="toolbar"><div className="search-field"><Search size={16} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search products, SKU or category" /></div><span className="iw-toolbar-note">{filtered.length} shown</span></div>
    {products.isLoading ? <div className="iw-inline-state"><RefreshCw className="spin" size={16} /> Loading products…</div> : null}
    {!products.isLoading && !filtered.length ? <div className="iw-empty-inline"><div className="iw-empty-mark"><Package size={22} /></div><h3>{rows.length ? "No products match your search" : "No products yet"}</h3><p>{rows.length ? "Try a different name, category or SKU." : "Add the first product this business sells."}</p><button className="iw-btn iw-btn-primary" onClick={startNew}><Plus size={15} /> Add product</button></div> : null}
    {filtered.length ? <div className="iw-table-wrap"><table className="iw-table"><thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th /></tr></thead><tbody>{filtered.map(product => <tr key={product.id}><td><strong>{product.name}</strong><small>{product.description?.slice(0, 70) || "No description"}</small></td><td>{product.sku ?? "—"}</td><td>{product.category ?? "—"}</td><td>{formatNaira(Number(product.price))}</td><td><span className={product.stockQuantity <= 5 ? "iw-stock-low" : ""}>{product.stockQuantity}</span></td><td><span className={`iw-status iw-status-${product.status === "active" ? "green" : product.status === "draft" ? "amber" : "neutral"}`}>{product.status}</span></td><td className="iw-table-actions"><button onClick={() => startEdit(product)} aria-label="Edit product"><Pencil size={14} /></button>{product.status !== "archived" ? <button onClick={() => { if (window.confirm(`Archive ${product.name}? It will stop appearing in the storefront.`)) archive.mutate({ businessId, productId: product.id }); }} aria-label="Archive product"><Trash2 size={14} /></button> : null}</td></tr>)}</tbody></table></div> : null}
    {open ? <div className="iw-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setOpen(false); }}><div className="iw-modal" role="dialog" aria-modal="true"><div className="iw-modal-head"><div><span className="iw-eyebrow">{editing ? "EDIT PRODUCT" : "NEW PRODUCT"}</span><h3>{editing ? editing.name : "Add a product"}</h3></div><button onClick={() => setOpen(false)} aria-label="Close"><X size={18} /></button></div><form className="iw-form" onSubmit={submit}>
      <label className="iw-field"><span>Product name *</span><input value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} required autoFocus /></label>
      <div className="iw-form-grid"><label className="iw-field"><span>Category</span><input list="merchant-product-categories" value={form.category} onChange={event => setForm({ ...form, category: event.target.value })} /><datalist id="merchant-product-categories">{(categories.data ?? []).map(category => <option key={category} value={category} />)}</datalist></label><label className="iw-field"><span>Price (₦) *</span><input type="number" min="0" step="0.01" value={form.price} onChange={event => setForm({ ...form, price: event.target.value })} required /></label><label className="iw-field"><span>Stock on hand</span><input type="number" min="0" value={form.stock} onChange={event => setForm({ ...form, stock: event.target.value })} /></label><label className="iw-field"><span>Weight (g)</span><input type="number" min="100" max="2000" step="50" value={form.weight} onChange={event => setForm({ ...form, weight: event.target.value })} /></label></div>
      <label className="iw-field"><span>Description</span><textarea rows={3} value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} /></label>
      <label className="iw-field"><span>Variants (one group per line: Size: 40, 41, 42)</span><textarea rows={2} value={form.variants} onChange={event => setForm({ ...form, variants: event.target.value })} placeholder="Size: 40, 41, 42&#10;Colour: Black, White" /></label>
      <label className="iw-field"><span>Image URL</span><input type="url" value={form.image} onChange={event => setForm({ ...form, image: event.target.value })} placeholder="https://…" /></label>
      <div className="iw-modal-actions"><button type="button" className="iw-btn iw-btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button type="submit" className="iw-btn iw-btn-primary" disabled={create.isPending || update.isPending}>{create.isPending || update.isPending ? "Saving…" : editing ? "Save changes" : "Add product"}</button></div>
    </form></div></div> : null}
  </div>;
}

export function OrdersWorkspace() {
  const { business } = useActiveBusiness();
  const businessId = business?.id ?? 0;
  const utils = trpc.useUtils();
  const orders = trpc.orders.list.useQuery({ businessId }, { enabled: !!businessId });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const updateStatus = trpc.orders.updateStatus.useMutation({ onSuccess: async () => { toast.success("Order updated."); await Promise.all([utils.orders.list.invalidate(), utils.industryWorkspace.workspace.invalidate(), utils.inventory.summary.invalidate()]); }, onError: error => toast.error(error.message) });
  const rows = (orders.data ?? []) as OrderRow[];
  const filtered = rows.filter(order => (!status || order.status === status) && (!search || `${order.orderNumber} ${order.channel} ${order.items.map(item => item.productName).join(" ")}`.toLowerCase().includes(search.toLowerCase())));
  const orderValue = rows.reduce((total, order) => total + Number(order.total), 0);

  return <div className="subview">
    <div className="subview-head"><div><span className="eyebrow">COMMERCE / LIVE ORDERS</span><h2>Orders</h2><p>Real orders from your storefront and dashboard, with stock adjusted as fulfilment progresses.</p></div><div className="subview-actions"><button className="iw-btn iw-btn-secondary" onClick={() => downloadCsv("orders.csv", rows.map(row => ({ order: row.orderNumber, channel: row.channel, status: row.status, payment: row.paymentStatus, total: row.total, created: formatDate(row.createdAt) })))}><Download size={15} /> Export</button></div></div>
    <div className="order-summary-strip"><div><span>All orders</span><strong>{rows.length}</strong></div><div><span>Awaiting action</span><strong className="coral-text">{rows.filter(order => !["delivered", "cancelled"].includes(order.status)).length}</strong></div><div><span>Completed</span><strong>{rows.filter(order => order.status === "delivered").length}</strong></div><div><span>Order value</span><strong>{formatNaira(orderValue)}</strong></div></div>
    <div className="toolbar"><div className="search-field"><Search size={16} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search order number or product" /></div><select value={status} onChange={event => setStatus(event.target.value)}><option value="">All statuses</option><option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="processing">Preparing</option><option value="shipped">Ready or dispatched</option><option value="delivered">Completed</option><option value="cancelled">Cancelled</option></select></div>
    {orders.isLoading ? <div className="iw-inline-state"><RefreshCw className="spin" size={16} /> Loading orders…</div> : null}
    {!orders.isLoading && !filtered.length ? <div className="iw-empty-inline"><div className="iw-empty-mark"><ReceiptText size={22} /></div><h3>{rows.length ? "No orders match this view" : "No orders yet"}</h3><p>{rows.length ? "Clear the search or status filter." : "Orders from your published storefront will appear here."}</p></div> : null}
    {filtered.length ? <div className="iw-table-wrap"><table className="iw-table"><thead><tr><th>Order</th><th>Items</th><th>Total</th><th>Payment</th><th>Received</th><th>Status</th></tr></thead><tbody>{filtered.map(order => <tr key={order.id}><td><strong>{order.orderNumber}</strong><small>{order.channel}</small></td><td>{order.items.slice(0, 2).map(item => `${item.quantity} × ${item.productName}`).join(", ")}{order.items.length > 2 ? ` +${order.items.length - 2} more` : ""}</td><td>{formatNaira(Number(order.total))}</td><td><span className={`iw-status iw-status-${order.paymentStatus === "paid" ? "green" : order.paymentStatus === "failed" ? "red" : "amber"}`}>{order.paymentStatus}</span></td><td>{formatDate(order.createdAt)}</td><td><select className="iw-status-select iw-status-blue" value={order.status} onChange={event => updateStatus.mutate({ businessId, orderId: order.id, status: event.target.value as "confirmed" | "processing" | "shipped" | "delivered" | "cancelled" })}><option value="pending" disabled>Pending</option><option value="confirmed">Confirmed</option><option value="processing">Preparing</option><option value="shipped">Ready or dispatched</option><option value="delivered">Completed</option><option value="cancelled">Cancelled</option></select></td></tr>)}</tbody></table></div> : null}
  </div>;
}

export function CustomersWorkspace() {
  const { business } = useActiveBusiness();
  const businessId = business?.id ?? 0;
  const utils = trpc.useUtils();
  const customers = trpc.customers.list.useQuery({ businessId }, { enabled: !!businessId });
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CustomerRow | null>(null);
  const [form, setForm] = useState({ name: "", email: "", phone: "", notes: "" });
  const invalidate = async () => { await Promise.all([utils.customers.list.invalidate(), utils.industryWorkspace.workspace.invalidate()]); };
  const create = trpc.customers.create.useMutation({ onSuccess: async () => { toast.success("Customer added."); setOpen(false); await invalidate(); }, onError: error => toast.error(error.message) });
  const update = trpc.customers.update.useMutation({ onSuccess: async () => { toast.success("Customer updated."); setOpen(false); await invalidate(); }, onError: error => toast.error(error.message) });
  const rows = (customers.data ?? []) as CustomerRow[];
  const filtered = rows.filter(customer => !search || `${customer.name} ${customer.email ?? ""} ${customer.phone ?? ""}`.toLowerCase().includes(search.toLowerCase()));
  const startNew = () => { setEditing(null); setForm({ name: "", email: "", phone: "", notes: "" }); setOpen(true); };
  const startEdit = (customer: CustomerRow) => { setEditing(customer); setForm({ name: customer.name, email: customer.email ?? "", phone: customer.phone ?? "", notes: customer.notes ?? "" }); setOpen(true); };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (editing) update.mutate({ businessId, customerId: editing.id, name: form.name.trim(), email: form.email.trim() || null, phone: form.phone.trim() || null, notes: form.notes.trim() || null });
    else create.mutate({ businessId, name: form.name.trim(), email: form.email.trim() || undefined, phone: form.phone.trim() || undefined, notes: form.notes.trim() || undefined });
  };

  return <div className="subview">
    <div className="subview-head"><div><span className="eyebrow">CUSTOMERS / LIVE RECORDS</span><h2>Customers</h2><p>Keep contact details and notes for the people who buy from or book with this business.</p></div><div className="subview-actions"><button className="iw-btn iw-btn-secondary" onClick={() => downloadCsv("customers.csv", rows.map(row => ({ name: row.name, email: row.email, phone: row.phone, joined: formatDate(row.createdAt) })))}><Download size={15} /> Export</button><button className="iw-btn iw-btn-primary" onClick={startNew}><Plus size={15} /> Add customer</button></div></div>
    <div className="toolbar"><div className="search-field"><Search size={16} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search name, email or phone" /></div><span className="iw-toolbar-note">{filtered.length} customers</span></div>
    {customers.isLoading ? <div className="iw-inline-state"><RefreshCw className="spin" size={16} /> Loading customers…</div> : null}
    {!customers.isLoading && !filtered.length ? <div className="iw-empty-inline"><div className="iw-empty-mark"><Users size={22} /></div><h3>{rows.length ? "No customers match your search" : "No customers yet"}</h3><p>{rows.length ? "Try a different name, email or phone." : "Add a customer or let storefront orders create them."}</p><button className="iw-btn iw-btn-primary" onClick={startNew}><Plus size={15} /> Add customer</button></div> : null}
    {filtered.length ? <div className="iw-table-wrap"><table className="iw-table"><thead><tr><th>Customer</th><th>Email</th><th>Phone</th><th>Notes</th><th>Joined</th><th /></tr></thead><tbody>{filtered.map(customer => <tr key={customer.id}><td><strong>{customer.name}</strong></td><td>{customer.email ?? "—"}</td><td>{customer.phone ?? "—"}</td><td>{customer.notes?.slice(0, 60) ?? "—"}</td><td>{formatDate(customer.createdAt)}</td><td className="iw-table-actions"><button onClick={() => startEdit(customer)} aria-label="Edit customer"><Pencil size={14} /></button></td></tr>)}</tbody></table></div> : null}
    {open ? <div className="iw-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setOpen(false); }}><div className="iw-modal iw-modal-small" role="dialog" aria-modal="true"><div className="iw-modal-head"><div><span className="iw-eyebrow">{editing ? "EDIT CUSTOMER" : "NEW CUSTOMER"}</span><h3>{editing ? editing.name : "Add a customer"}</h3></div><button onClick={() => setOpen(false)} aria-label="Close"><X size={18} /></button></div><form className="iw-form" onSubmit={submit}>
      <label className="iw-field"><span>Name *</span><input value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} required autoFocus /></label>
      <div className="iw-form-grid"><label className="iw-field"><span>Email</span><input type="email" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} /></label><label className="iw-field"><span>Phone</span><input type="tel" value={form.phone} onChange={event => setForm({ ...form, phone: event.target.value })} /></label></div>
      <label className="iw-field"><span>Notes</span><textarea rows={3} value={form.notes} onChange={event => setForm({ ...form, notes: event.target.value })} /></label>
      <div className="iw-modal-actions"><button type="button" className="iw-btn iw-btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button type="submit" className="iw-btn iw-btn-primary" disabled={create.isPending || update.isPending}>{create.isPending || update.isPending ? "Saving…" : editing ? "Save changes" : "Add customer"}</button></div>
    </form></div></div> : null}
  </div>;
}
