import { useEffect, useState } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import {
  ArrowUpRight, CalendarDays, ChevronRight, ClipboardList, Clock3, Layers, Mail,
  Package, Pencil, Plus, RefreshCw, Search, Settings2, ShoppingBag, Sparkles,
  Trash2, Users, X,
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { setActiveBusinessId, useActiveBusiness } from "@/lib/activeBusiness";
import type { IndustryField, IndustryModuleDefinition, IndustryModuleSummary, IndustryStatusTone } from "@shared/industryModules";
import "./industryWorkspace.css";

type BusinessOption = { id: number; name: string; industryId: string };
type Workspace = NonNullable<ReturnType<typeof useWorkspaceData>["data"]>;
type WorkspaceModule = IndustryModuleDefinition & { summary: IndustryModuleSummary };

const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 });
const number = new Intl.NumberFormat("en-NG");

function formatMoney(value: string | number | null | undefined) {
  const parsed = typeof value === "number" ? value : Number(value ?? 0);
  return Number.isFinite(parsed) ? naira.format(parsed) : naira.format(0);
}

function formatDate(value: string | Date | null | undefined) {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

function formatDateTime(value: string | Date | null | undefined) {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(date);
}

function statusTone(module: IndustryModuleDefinition, value: string): IndustryStatusTone {
  return module.statuses.find(item => item.value === value)?.tone ?? "neutral";
}

function statusLabel(module: IndustryModuleDefinition, value: string) {
  return module.statuses.find(item => item.value === value)?.label ?? value.replace(/_/g, " ");
}

function kindIcon(kind: string) {
  if (kind === "catalogue" || kind === "inventory") return Package;
  if (kind === "services") return Sparkles;
  if (kind === "appointments") return CalendarDays;
  if (kind === "orders") return ShoppingBag;
  if (kind === "staff") return Users;
  if (kind === "enquiries") return Mail;
  if (kind === "content") return Layers;
  return ClipboardList;
}

function useWorkspaceData(businessId: number | null) {
  return trpc.industryWorkspace.workspace.useQuery({ businessId: businessId ?? 0 }, { enabled: Boolean(businessId) });
}

export function IndustryWorkspace() {
  const { business, businesses, isLoading } = useActiveBusiness();
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [showStaff, setShowStaff] = useState(false);
  const options = businesses as BusinessOption[];
  const selectedBusinessId = business?.id ?? null;
  useEffect(() => { setActiveKey(null); setShowStaff(false); }, [selectedBusinessId]);
  const workspaceQuery = useWorkspaceData(selectedBusinessId);
  const workspace = workspaceQuery.data;
  const modules = workspace?.modules ?? [];
  const activeModule = modules.find(module => module.key === activeKey) ?? null;

  if (isLoading) return <div className="iw-state"><RefreshCw className="spin" size={20} /> Loading your business workspace…</div>;
  if (!options.length) {
    return <div className="iw-state iw-empty-state">
      <div className="iw-empty-mark"><Sparkles size={24} /></div>
      <h2>Your business workspace starts here.</h2>
      <p>Complete onboarding to choose your industry and unlock the tools built for how your business actually operates.</p>
      <Link href="/onboarding" className="iw-btn iw-btn-primary">Set up my business <ArrowUpRight size={15} /></Link>
    </div>;
  }
  if (workspaceQuery.isLoading) return <div className="iw-state"><RefreshCw className="spin" size={20} /> Preparing your industry tools…</div>;
  if (workspaceQuery.error || !workspace) return <div className="iw-state iw-error-state"><strong>We could not open this workspace.</strong><p>{workspaceQuery.error?.message ?? "Please try again."}</p><button className="iw-btn iw-btn-secondary" onClick={() => workspaceQuery.refetch()}>Try again</button></div>;

  return <div className="iw-shell">
    <header className="iw-header">
      <div className="iw-header-copy">
        <span className="iw-eyebrow">{workspace.industry.group.toUpperCase()} / {workspace.industry.name.toUpperCase()}</span>
        <h1>{workspace.business.name}</h1>
        <p>Operate the parts of your business that matter today — not a generic dashboard with a different colour.</p>
      </div>
      <div className="iw-header-actions">
        {options.length > 1 && <label className="iw-business-switch">Business
          <select value={selectedBusinessId ?? ""} onChange={event => setActiveBusinessId(Number(event.target.value))}>
            {options.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}
          </select>
        </label>}
        <button className={`iw-btn iw-btn-secondary ${showStaff ? "is-active" : ""}`} onClick={() => { setShowStaff(!showStaff); setActiveKey(null); }}><Users size={15} /> Team</button>
        <Link href="/merchant/website" className="iw-btn iw-btn-primary">Website studio <ArrowUpRight size={15} /></Link>
      </div>
    </header>

    <div className="iw-overview-strip">
      <Metric label="Products" value={number.format(workspace.counts.products)} icon={Package} />
      <Metric label="Services" value={number.format(workspace.counts.services)} icon={Sparkles} />
      <Metric label="Customers" value={number.format(workspace.counts.customers)} icon={Users} />
      <Metric label="Team" value={number.format(workspace.counts.staff)} icon={ClipboardList} />
    </div>

    <div className="iw-layout">
      <aside className="iw-rail">
        <div className="iw-rail-heading"><span className="iw-eyebrow">YOUR MODULES</span><strong>Built for {workspace.industry.name.toLowerCase()}</strong></div>
        <button className={`iw-rail-item ${!activeKey && !showStaff ? "active" : ""}`} onClick={() => { setActiveKey(null); setShowStaff(false); }}>
          <span className="iw-rail-icon"><Sparkles size={15} /></span>
          <span><strong>Overview</strong><small>Today across your business</small></span>
          <ChevronRight size={15} />
        </button>
        {modules.map(module => {
          const Icon = kindIcon(module.kind);
          return <button key={module.key} className={`iw-rail-item ${activeKey === module.key ? "active" : ""}`} onClick={() => { setActiveKey(module.key); setShowStaff(false); }}>
            <span className="iw-rail-icon"><Icon size={15} /></span>
            <span><strong>{module.label}</strong><small>{number.format(module.summary.total)} {module.summary.total === 1 ? "record" : "records"}</small></span>
            {module.summary.total > 0 && <em>{number.format(module.summary.total)}</em>}
            <ChevronRight size={15} />
          </button>;
        })}
        <button className={`iw-rail-item ${showStaff ? "active" : ""}`} onClick={() => { setShowStaff(true); setActiveKey(null); }}>
          <span className="iw-rail-icon"><Users size={15} /></span>
          <span><strong>Team and staff</strong><small>People, roles and availability</small></span>
          <ChevronRight size={15} />
        </button>
        <div className="iw-rail-note"><Settings2 size={14} /> Your modules follow your industry. Switching industries does not delete your existing records.</div>
      </aside>

      <main className="iw-main">
        {showStaff ? <StaffPanel businessId={workspace.business.id} staff={workspace.staff} /> : activeModule
          ? <ModulePanel key={activeModule.key} businessId={workspace.business.id} module={activeModule} workspace={workspace} />
          : <OverviewPanel workspace={workspace} onOpenModule={setActiveKey} />}
      </main>
    </div>
  </div>;
}

function Metric({ label, value, icon: Icon }: { label: string; value: string; icon: typeof Package }) {
  return <div className="iw-metric"><span className="iw-metric-icon"><Icon size={16} /></span><div><small>{label}</small><strong>{value}</strong></div></div>;
}

function OverviewPanel({ workspace, onOpenModule }: { workspace: Workspace; onOpenModule: (key: string) => void }) {
  return <div className="iw-overview">
    <div className="iw-section-head"><div><span className="iw-eyebrow">TODAY AT A GLANCE</span><h2>What needs your attention.</h2><p>Real records from your business, not sample cards.</p></div></div>
    <div className="iw-module-grid">
      {workspace.modules.map(module => {
        const Icon = kindIcon(module.kind);
        return <button key={module.key} className="iw-module-card" onClick={() => onOpenModule(module.key)}>
          <span className="iw-module-icon"><Icon size={18} /></span>
          <div><strong>{module.label}</strong><p>{module.description}</p></div>
          <div className="iw-module-stats">
            <span><small>Total</small><strong>{number.format(module.summary.total)}</strong></span>
            <span><small>Active</small><strong>{number.format(module.summary.active)}</strong></span>
            {module.summary.amountTotal > 0 && <span><small>Value</small><strong>{formatMoney(module.summary.amountTotal)}</strong></span>}
          </div>
          <span className="iw-module-open">Open module <ArrowUpRight size={14} /></span>
        </button>;
      })}
    </div>
    <div className="iw-two-col">
      <div className="iw-panel">
        <div className="iw-panel-head"><div><span className="iw-eyebrow">RECENT ACTIVITY</span><h3>Latest records</h3></div></div>
        {workspace.recent.enquiries.length ? workspace.recent.enquiries.map(item => <div className="iw-activity-row" key={item.id}><span className="iw-activity-dot" /><div><strong>{item.title}</strong><small>{item.module.replace(/-/g, " ")} · {formatDate(item.createdAt)}</small></div><span className="iw-status iw-status-neutral">{item.status.replace(/_/g, " ")}</span></div>) : <p className="iw-muted">No records yet. Open a module to add your first one.</p>}
      </div>
      <div className="iw-panel">
        <div className="iw-panel-head"><div><span className="iw-eyebrow">OPERATIONS</span><h3>Orders and bookings</h3></div></div>
        {workspace.recent.orders.length ? workspace.recent.orders.map(order => <div className="iw-activity-row" key={order.id}><span className="iw-activity-dot iw-dot-blue" /><div><strong>{order.number}</strong><small>{formatDate(order.createdAt)}</small></div><strong>{formatMoney(order.total)}</strong></div>) : <p className="iw-muted">No orders yet. Your storefront orders will appear here.</p>}
        {workspace.recent.bookings.length ? workspace.recent.bookings.map(booking => <div className="iw-activity-row" key={booking.id}><span className="iw-activity-dot iw-dot-purple" /><div><strong>{booking.contactName ?? booking.number}</strong><small>{formatDateTime(booking.startsAt)}</small></div><span className="iw-status iw-status-blue">{booking.status.replace(/_/g, " ")}</span></div>) : null}
      </div>
    </div>
  </div>;
}

function ModulePanel({ businessId, module, workspace }: { businessId: number; module: WorkspaceModule; workspace: Workspace }) {
  if (module.kind === "catalogue") return <CataloguePanel businessId={businessId} module={module} />;
  if (module.kind === "inventory") return <InventoryPanel businessId={businessId} module={module} />;
  if (module.kind === "services") return <ServicesPanel businessId={businessId} module={module} />;
  if (module.kind === "appointments") return <AppointmentsPanel businessId={businessId} module={module} workspace={workspace} />;
  if (module.kind === "orders") return <OrdersPanel businessId={businessId} module={module} />;
  if (module.kind === "staff") return <StaffPanel businessId={businessId} staff={workspace.staff} />;
  return <RecordsPanel businessId={businessId} module={module} />;
}

function ModuleHeader({ module, action }: { module: WorkspaceModule; action?: React.ReactNode }) {
  return <div className="iw-section-head">
    <div><span className="iw-eyebrow">{module.kind.toUpperCase()} / {module.label.toUpperCase()}</span><h2>{module.label}</h2><p>{module.description}</p></div>
    {action}
  </div>;
}

function SummaryRow({ module }: { module: WorkspaceModule }) {
  return <div className="iw-summary-row">
    {module.metrics.map(metric => {
      const value = metric.aggregation === "sum" ? formatMoney(module.summary.amountTotal)
        : metric.aggregation === "active" ? number.format(module.summary.active)
          : metric.aggregation === "completed" ? number.format(module.summary.completed)
            : metric.aggregation === "upcoming" ? number.format(module.summary.upcoming)
              : number.format(module.summary.total);
      return <div className="iw-summary-card" key={metric.label}><small>{metric.label}</small><strong>{value}</strong></div>;
    })}
  </div>;
}

function StatusBadge({ module, status }: { module: WorkspaceModule; status: string }) {
  return <span className={`iw-status iw-status-${statusTone(module, status)}`}>{statusLabel(module, status)}</span>;
}

function RecordsPanel({ businessId, module }: { businessId: number; module: WorkspaceModule }) {
  const utils = trpc.useUtils();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [open, setOpen] = useState(false);
  const list = trpc.industryWorkspace.list.useQuery({ businessId, moduleKey: module.key, search: search || undefined, status: status || undefined });
  const invalidate = async () => { await Promise.all([utils.industryWorkspace.list.invalidate(), utils.industryWorkspace.workspace.invalidate()]); };
  const create = trpc.industryWorkspace.create.useMutation({ onSuccess: async () => { toast.success(`${module.label.replace(/s$/, "")} created.`); setOpen(false); await invalidate(); }, onError: error => toast.error(error.message) });
  const update = trpc.industryWorkspace.update.useMutation({ onSuccess: async () => { toast.success("Record updated."); setOpen(false); await invalidate(); }, onError: error => toast.error(error.message) });
  const updateStatus = trpc.industryWorkspace.updateStatus.useMutation({ onSuccess: async () => { toast.success("Status updated."); await invalidate(); }, onError: error => toast.error(error.message) });
  const remove = trpc.industryWorkspace.remove.useMutation({ onSuccess: async () => { toast.success("Record deleted."); await invalidate(); }, onError: error => toast.error(error.message) });
  const rows = list.data ?? [];

  return <div className="iw-panel-page">
    <ModuleHeader module={module} action={<button className="iw-btn iw-btn-primary" onClick={() => { setEditing(null); setOpen(true); }}><Plus size={15} /> {module.createLabel}</button>} />
    <SummaryRow module={module} />
    <div className="iw-toolbar">
      <label className="iw-search"><Search size={15} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder={`Search ${module.label.toLowerCase()}`} /></label>
      <select value={status} onChange={event => setStatus(event.target.value)}><option value="">All statuses</option>{module.statuses.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select>
      <button className="iw-icon-btn" onClick={() => list.refetch()} aria-label="Refresh"><RefreshCw size={15} /></button>
    </div>
    {list.isLoading ? <div className="iw-inline-state"><RefreshCw className="spin" size={16} /> Loading records…</div> : null}
    {!list.isLoading && !rows.length ? <div className="iw-empty-inline"><div className="iw-empty-mark"><ClipboardList size={22} /></div><h3>{module.emptyTitle}</h3><p>{module.emptyText}</p><button className="iw-btn iw-btn-primary" onClick={() => { setEditing(null); setOpen(true); }}><Plus size={15} /> {module.createLabel}</button></div> : null}
    {rows.length ? <div className="iw-table-wrap"><table className="iw-table">
      <thead><tr><th>{module.titleLabel}</th><th>{module.subtitleLabel ?? "Reference"}</th><th>Status</th>{module.amountLabel ? <th>{module.amountLabel}</th> : null}{module.dateLabel ? <th>{module.dateLabel}</th> : null}<th /></tr></thead>
      <tbody>{rows.map(row => <tr key={row.id}>
        <td><strong>{row.title}</strong><small>{row.reference}</small></td>
        <td>{row.subtitle || "—"}</td>
        <td><select className={`iw-status-select iw-status-${statusTone(module, row.status)}`} value={row.status} onChange={event => updateStatus.mutate({ businessId, recordId: row.id, status: event.target.value })}>{module.statuses.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></td>
        {module.amountLabel ? <td>{row.amount ? formatMoney(row.amount) : "—"}</td> : null}
        {module.dateLabel ? <td>{formatDate(row.startAt ?? row.createdAt)}</td> : null}
        <td className="iw-table-actions"><button onClick={() => { setEditing(row as unknown as Record<string, unknown>); setOpen(true); }} aria-label="Edit"><Pencil size={14} /></button><button onClick={() => { if (window.confirm(`Delete “${row.title}”? This cannot be undone.`)) remove.mutate({ businessId, recordId: row.id }); }} aria-label="Delete"><Trash2 size={14} /></button></td>
      </tr>)}</tbody>
    </table></div> : null}
    {open ? <RecordModal module={module} initial={editing} busy={create.isPending || update.isPending} onClose={() => setOpen(false)} onSubmit={values => {
      if (editing) update.mutate({ businessId, recordId: Number(editing.id), ...values });
      else create.mutate({ businessId, moduleKey: module.key, ...values });
    }} /> : null}
  </div>;
}

type RecordValues = {
  title: string; subtitle?: string | null; status: string; amount?: number | null;
  startAt?: string | null; endAt?: string | null; data: Record<string, unknown>;
};

function RecordModal({ module, initial, busy, onClose, onSubmit }: { module: IndustryModuleDefinition; initial: Record<string, unknown> | null; busy: boolean; onClose: () => void; onSubmit: (values: RecordValues) => void }) {
  const existingData = (initial?.data ?? {}) as Record<string, unknown>;
  const [title, setTitle] = useState(String(initial?.title ?? ""));
  const [subtitle, setSubtitle] = useState(String(initial?.subtitle ?? ""));
  const [status, setStatus] = useState(String(initial?.status ?? module.statuses[0]?.value ?? "draft"));
  const [amount, setAmount] = useState(initial?.amount ? String(initial.amount) : "");
  const [startAt, setStartAt] = useState(toInputDate(initial?.startAt));
  const [endAt, setEndAt] = useState(toInputDate(initial?.endAt));
  const [data, setData] = useState<Record<string, unknown>>(existingData);
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    onSubmit({
      title: title.trim(), subtitle: subtitle.trim() || null, status,
      amount: amount ? Number(amount) : null,
      startAt: startAt ? new Date(startAt).toISOString() : null,
      endAt: endAt ? new Date(endAt).toISOString() : null,
      data,
    });
  };
  return <div className="iw-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="iw-modal" role="dialog" aria-modal="true" aria-label={`${initial ? "Edit" : "Add"} ${module.label}`}>
      <div className="iw-modal-head"><div><span className="iw-eyebrow">{initial ? "EDIT RECORD" : "NEW RECORD"}</span><h3>{initial ? `Edit ${module.label.replace(/s$/, "")}` : module.createLabel}</h3></div><button onClick={onClose} aria-label="Close"><X size={18} /></button></div>
      <form onSubmit={submit} className="iw-form">
        <label className="iw-field"><span>{module.titleLabel}</span><input value={title} onChange={event => setTitle(event.target.value)} required maxLength={200} autoFocus /></label>
        {module.subtitleLabel ? <label className="iw-field"><span>{module.subtitleLabel}</span><input value={subtitle} onChange={event => setSubtitle(event.target.value)} maxLength={240} /></label> : null}
        <div className="iw-form-grid">
          <label className="iw-field"><span>Status</span><select value={status} onChange={event => setStatus(event.target.value)}>{module.statuses.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
          {module.amountLabel ? <label className="iw-field"><span>{module.amountLabel}</span><input type="number" min="0" step="0.01" value={amount} onChange={event => setAmount(event.target.value)} placeholder="0.00" /></label> : null}
          {module.dateLabel ? <label className="iw-field"><span>{module.dateLabel}</span><input type="datetime-local" value={startAt} onChange={event => setStartAt(event.target.value)} /></label> : null}
          {module.dateLabel ? <label className="iw-field"><span>End date</span><input type="datetime-local" value={endAt} onChange={event => setEndAt(event.target.value)} /></label> : null}
        </div>
        {module.fields.map(field => <FieldInput key={field.key} field={field} value={data[field.key]} onChange={value => setData(current => ({ ...current, [field.key]: value }))} />)}
        <div className="iw-modal-actions"><button type="button" className="iw-btn iw-btn-secondary" onClick={onClose}>Cancel</button><button type="submit" className="iw-btn iw-btn-primary" disabled={busy}>{busy ? "Saving…" : initial ? "Save changes" : module.createLabel}</button></div>
      </form>
    </div>
  </div>;
}

function FieldInput({ field, value, onChange }: { field: IndustryField; value: unknown; onChange: (value: unknown) => void }) {
  if (field.type === "boolean") {
    return <label className="iw-check"><input type="checkbox" checked={Boolean(value)} onChange={event => onChange(event.target.checked)} /><span>{field.label}</span></label>;
  }
  if (field.type === "textarea") {
    return <label className="iw-field"><span>{field.label}{field.required ? " *" : ""}</span><textarea value={String(value ?? "")} onChange={event => onChange(event.target.value)} placeholder={field.placeholder} rows={3} /></label>;
  }
  if (field.type === "select") {
    return <label className="iw-field"><span>{field.label}{field.required ? " *" : ""}</span><select value={String(value ?? "")} onChange={event => onChange(event.target.value)}><option value="">Select…</option>{field.options?.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>;
  }
  const inputType = field.type === "currency" || field.type === "number" ? "number" : field.type === "date" ? "date" : field.type === "datetime" ? "datetime-local" : field.type === "email" ? "email" : field.type === "phone" ? "tel" : field.type === "url" ? "url" : "text";
  return <label className="iw-field"><span>{field.label}{field.required ? " *" : ""}</span><input type={inputType} value={String(value ?? "")} onChange={event => onChange(event.target.value)} placeholder={field.placeholder} min={field.min} max={field.max} step={field.step ?? (inputType === "number" ? "any" : undefined)} /></label>;
}

function InventoryPanel({ businessId, module }: { businessId: number; module: WorkspaceModule }) {
  const utils = trpc.useUtils();
  const summary = trpc.inventory.summary.useQuery({ businessId });
  const products = trpc.products.list.useQuery({ businessId });
  const [adjusting, setAdjusting] = useState<Record<string, unknown> | null>(null);
  const [change, setChange] = useState("");
  const [note, setNote] = useState("");
  const adjust = trpc.inventory.adjustStock.useMutation({ onSuccess: async () => { toast.success("Stock adjusted."); setAdjusting(null); setChange(""); setNote(""); await Promise.all([utils.inventory.summary.invalidate(), utils.products.list.invalidate(), utils.industryWorkspace.workspace.invalidate()]); }, onError: error => toast.error(error.message) });
  const rows = products.data ?? [];
  const data = summary.data;
  return <div className="iw-panel-page">
    <ModuleHeader module={module} />
    <div className="iw-summary-row"><div className="iw-summary-card"><small>Products tracked</small><strong>{number.format(data?.products ?? rows.length)}</strong></div><div className="iw-summary-card"><small>Units on hand</small><strong>{number.format(data?.units ?? 0)}</strong></div><div className="iw-summary-card"><small>Low or out of stock</small><strong>{number.format((data?.lowStock ?? 0) + (data?.outOfStock ?? 0))}</strong></div><div className="iw-summary-card"><small>Stock value</small><strong>{formatMoney(rows.reduce((total, product) => total + Number(product.price) * product.stockQuantity, 0))}</strong></div></div>
    {products.isLoading ? <div className="iw-inline-state"><RefreshCw className="spin" size={16} /> Loading stock…</div> : null}
    {!products.isLoading && !rows.length ? <div className="iw-empty-inline"><div className="iw-empty-mark"><Package size={22} /></div><h3>No products to track</h3><p>Add products first, then record stock movements here.</p></div> : null}
    {rows.length ? <div className="iw-table-wrap"><table className="iw-table"><thead><tr><th>Product</th><th>SKU</th><th>On hand</th><th>Value</th><th>Status</th><th /></tr></thead><tbody>{rows.map(product => { const stock = product.stockQuantity; return <tr key={product.id}><td><strong>{product.name}</strong><small>{product.category ?? "Uncategorised"}</small></td><td>{product.sku ?? "—"}</td><td><span className={stock <= 5 ? "iw-stock-low" : ""}>{number.format(stock)}</span></td><td>{formatMoney(Number(product.price) * stock)}</td><td><span className={`iw-status iw-status-${stock === 0 ? "red" : stock <= 5 ? "amber" : "green"}`}>{stock === 0 ? "Out of stock" : stock <= 5 ? "Low stock" : "In stock"}</span></td><td className="iw-table-actions"><button onClick={() => { setAdjusting(product as unknown as Record<string, unknown>); setChange(""); setNote(""); }} aria-label="Adjust stock"><Pencil size={14} /></button></td></tr>; })}</tbody></table></div> : null}
    {adjusting ? <div className="iw-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setAdjusting(null); }}><div className="iw-modal iw-modal-small" role="dialog" aria-modal="true"><div className="iw-modal-head"><div><span className="iw-eyebrow">STOCK ADJUSTMENT</span><h3>{String(adjusting.name)}</h3></div><button onClick={() => setAdjusting(null)} aria-label="Close"><X size={18} /></button></div><form className="iw-form" onSubmit={event => { event.preventDefault(); adjust.mutate({ businessId, productId: Number(adjusting.id), quantityChange: Number(change), note: note.trim() }); }}>
      <div className="iw-form-grid"><label className="iw-field"><span>Change</span><input type="number" value={change} onChange={event => setChange(event.target.value)} placeholder="e.g. 12 or -3" required autoFocus /></label><label className="iw-field"><span>Current stock</span><input value={String(adjusting.stockQuantity)} disabled /></label></div>
      <label className="iw-field"><span>Reason *</span><input value={note} onChange={event => setNote(event.target.value)} placeholder="New delivery, stock count correction…" required minLength={3} /></label>
      <div className="iw-modal-actions"><button type="button" className="iw-btn iw-btn-secondary" onClick={() => setAdjusting(null)}>Cancel</button><button type="submit" className="iw-btn iw-btn-primary" disabled={adjust.isPending}>{adjust.isPending ? "Saving…" : "Adjust stock"}</button></div>
    </form></div></div> : null}
  </div>;
}

function CataloguePanel({ businessId, module }: { businessId: number; module: WorkspaceModule }) {
  const utils = trpc.useUtils();
  const products = trpc.products.list.useQuery({ businessId });
  const categories = trpc.categories.list.useQuery({ businessId });
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ name: "", category: "", price: "", stock: "", weight: "500", description: "", image: "", variants: "" });
  const invalidate = async () => { await Promise.all([utils.products.list.invalidate(), utils.industryWorkspace.workspace.invalidate()]); };
  const create = trpc.products.create.useMutation({ onSuccess: async () => { toast.success(`${itemNoun} added.`); setOpen(false); setForm({ name: "", category: "", price: "", stock: "", weight: "500", description: "", image: "", variants: "" }); await invalidate(); }, onError: error => toast.error(error.message) });
  const archive = trpc.products.archive.useMutation({ onSuccess: async () => { toast.success("Product archived."); await invalidate(); }, onError: error => toast.error(error.message) });
  const rows = (products.data ?? []).filter(product => !search || `${product.name} ${product.category ?? ""}`.toLowerCase().includes(search.toLowerCase()));
  const itemNoun = module.key === "menus" ? "menu item" : module.label.toLowerCase().replace(/s$/, "");
  const addLabel = module.key === "menus" ? "Add menu item" : module.createLabel;
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    create.mutate({
      businessId, name: form.name.trim(), category: form.category.trim() || undefined,
      price: Number(form.price), stockQuantity: Number(form.stock || 0),
      weightGrams: Math.max(100, Math.min(2000, Math.round(Number(form.weight || 500) / 50) * 50)),
      description: form.description.trim() || undefined,
      images: form.image.trim() ? [form.image.trim()] : [], options: parseVariantGroups(form.variants), status: "active",
    });
  };
  return <div className="iw-panel-page">
    <ModuleHeader module={module} action={<button className="iw-btn iw-btn-primary" onClick={() => setOpen(true)}><Plus size={15} /> {addLabel}</button>} />
    <SummaryRow module={module} />
    <div className="iw-toolbar"><label className="iw-search"><Search size={15} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder={`Search ${module.label.toLowerCase()}`} /></label><span className="iw-toolbar-note">{rows.length} {module.label.toLowerCase()}</span></div>
    {products.isLoading ? <div className="iw-inline-state"><RefreshCw className="spin" size={16} /> Loading products…</div> : null}
    {!products.isLoading && !rows.length ? <div className="iw-empty-inline"><div className="iw-empty-mark"><ShoppingBag size={22} /></div><h3>{module.emptyTitle}</h3><p>{module.emptyText}</p><button className="iw-btn iw-btn-primary" onClick={() => setOpen(true)}><Plus size={15} /> {addLabel}</button></div> : null}
    {rows.length ? <div className="iw-table-wrap"><table className="iw-table"><thead><tr><th>Item</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th /></tr></thead><tbody>{rows.map(product => <tr key={product.id}><td><strong>{product.name}</strong><small>{product.sku ?? "No SKU"}</small></td><td>{product.category ?? "—"}</td><td>{formatMoney(product.price)}</td><td><span className={product.stockQuantity <= 5 ? "iw-stock-low" : ""}>{number.format(product.stockQuantity)}</span></td><td><span className={`iw-status iw-status-${product.status === "active" ? "green" : "neutral"}`}>{product.status}</span></td><td className="iw-table-actions">{product.status !== "archived" ? <button onClick={() => archive.mutate({ businessId, productId: product.id })} aria-label="Archive product"><Trash2 size={14} /></button> : null}</td></tr>)}</tbody></table></div> : null}
    {open ? <div className="iw-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setOpen(false); }}><div className="iw-modal" role="dialog" aria-modal="true"><div className="iw-modal-head"><div><span className="iw-eyebrow">NEW {module.label.toUpperCase()}</span><h3>{addLabel}</h3></div><button onClick={() => setOpen(false)} aria-label="Close"><X size={18} /></button></div><form className="iw-form" onSubmit={submit}>
      <label className="iw-field"><span>{itemNoun} name *</span><input value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} required autoFocus /></label>
      <div className="iw-form-grid"><label className="iw-field"><span>Category</span><input list="iw-categories" value={form.category} onChange={event => setForm({ ...form, category: event.target.value })} /><datalist id="iw-categories">{(categories.data ?? []).map(category => <option key={category} value={category} />)}</datalist></label><label className="iw-field"><span>Price (₦) *</span><input type="number" min="0" step="0.01" value={form.price} onChange={event => setForm({ ...form, price: event.target.value })} required /></label><label className="iw-field"><span>Stock</span><input type="number" min="0" value={form.stock} onChange={event => setForm({ ...form, stock: event.target.value })} /></label><label className="iw-field"><span>Weight (g)</span><input type="number" min="100" max="2000" step="50" value={form.weight} onChange={event => setForm({ ...form, weight: event.target.value })} /></label></div>
      <label className="iw-field"><span>Description</span><textarea rows={3} value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} /></label>
      <label className="iw-field"><span>Variants (one group per line: Size: 40, 41, 42)</span><textarea rows={2} value={form.variants} onChange={event => setForm({ ...form, variants: event.target.value })} placeholder="Size: 40, 41, 42&#10;Colour: Black, White" /></label>
      <label className="iw-field"><span>Image URL</span><input type="url" value={form.image} onChange={event => setForm({ ...form, image: event.target.value })} placeholder="https://…" /></label>
      <div className="iw-modal-actions"><button type="button" className="iw-btn iw-btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button type="submit" className="iw-btn iw-btn-primary" disabled={create.isPending}>{create.isPending ? "Saving…" : addLabel}</button></div>
    </form></div></div> : null}
  </div>;
}

function ServicesPanel({ businessId, module }: { businessId: number; module: WorkspaceModule }) {
  const utils = trpc.useUtils();
  const services = trpc.services.list.useQuery({ businessId });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", duration: "60", price: "" });
  const invalidate = async () => { await Promise.all([utils.services.list.invalidate(), utils.industryWorkspace.workspace.invalidate()]); };
  const create = trpc.services.create.useMutation({ onSuccess: async () => { toast.success("Service added."); setOpen(false); setForm({ name: "", description: "", duration: "60", price: "" }); await invalidate(); }, onError: error => toast.error(error.message) });
  const update = trpc.services.update.useMutation({ onSuccess: async () => { toast.success("Service updated."); await invalidate(); }, onError: error => toast.error(error.message) });
  return <div className="iw-panel-page">
    <ModuleHeader module={module} action={<button className="iw-btn iw-btn-primary" onClick={() => setOpen(true)}><Plus size={15} /> Add service</button>} />
    <SummaryRow module={module} />
    {services.isLoading ? <div className="iw-inline-state"><RefreshCw className="spin" size={16} /> Loading services…</div> : null}
    {!services.isLoading && !(services.data ?? []).length ? <div className="iw-empty-inline"><div className="iw-empty-mark"><Sparkles size={22} /></div><h3>No services yet</h3><p>Add the services, treatments or packages customers can book or buy.</p><button className="iw-btn iw-btn-primary" onClick={() => setOpen(true)}><Plus size={15} /> Add service</button></div> : null}
    {(services.data ?? []).length ? <div className="iw-card-grid">{(services.data ?? []).map(service => <div className="iw-service-card" key={service.id}><div className="iw-service-top"><span className="iw-module-icon"><Sparkles size={16} /></span><span className={`iw-status iw-status-${service.active ? "green" : "neutral"}`}>{service.active ? "Active" : "Inactive"}</span></div><h3>{service.name}</h3><p>{service.description || "No description yet."}</p><div className="iw-service-meta"><span><Clock3 size={14} /> {service.durationMinutes} min</span><strong>{formatMoney(service.price)}</strong></div><button className="iw-btn iw-btn-secondary" onClick={() => update.mutate({ businessId, serviceId: service.id, name: service.name, description: service.description, durationMinutes: service.durationMinutes, price: Number(service.price), active: !service.active })}>{service.active ? "Deactivate" : "Activate"}</button></div>)}</div> : null}
    {open ? <div className="iw-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setOpen(false); }}><div className="iw-modal" role="dialog" aria-modal="true"><div className="iw-modal-head"><div><span className="iw-eyebrow">NEW SERVICE</span><h3>Add a service</h3></div><button onClick={() => setOpen(false)} aria-label="Close"><X size={18} /></button></div><form className="iw-form" onSubmit={event => { event.preventDefault(); create.mutate({ businessId, name: form.name.trim(), description: form.description.trim() || undefined, durationMinutes: Number(form.duration), price: Number(form.price) }); }}>
      <label className="iw-field"><span>Service name *</span><input value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} required autoFocus /></label>
      <div className="iw-form-grid"><label className="iw-field"><span>Duration (minutes) *</span><input type="number" min="5" max="1440" value={form.duration} onChange={event => setForm({ ...form, duration: event.target.value })} required /></label><label className="iw-field"><span>Price (₦) *</span><input type="number" min="0" step="0.01" value={form.price} onChange={event => setForm({ ...form, price: event.target.value })} required /></label></div>
      <label className="iw-field"><span>Description</span><textarea rows={3} value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} /></label>
      <div className="iw-modal-actions"><button type="button" className="iw-btn iw-btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button type="submit" className="iw-btn iw-btn-primary" disabled={create.isPending}>{create.isPending ? "Saving…" : "Add service"}</button></div>
    </form></div></div> : null}
  </div>;
}

function OrdersPanel({ businessId, module }: { businessId: number; module: WorkspaceModule }) {
  const utils = trpc.useUtils();
  const orders = trpc.orders.list.useQuery({ businessId });
  const [view, setView] = useState<"board" | "table">("board");
  const updateStatus = trpc.orders.updateStatus.useMutation({ onSuccess: async () => { toast.success("Order updated."); await Promise.all([utils.orders.list.invalidate(), utils.industryWorkspace.workspace.invalidate()]); }, onError: error => toast.error(error.message) });
  const rows = orders.data ?? [];
  const columns = [
    { status: "pending", label: "New" },
    { status: "confirmed", label: "Accepted" },
    { status: "processing", label: "Preparing" },
    { status: "shipped", label: "Ready" },
    { status: "delivered", label: "Completed" },
  ];
  const nextStatus: Record<string, "confirmed" | "processing" | "shipped" | "delivered"> = { pending: "confirmed", confirmed: "processing", processing: "shipped", shipped: "delivered" };
  return <div className="iw-panel-page">
    <ModuleHeader module={module} action={<div className="iw-view-toggle"><button className={view === "board" ? "active" : ""} onClick={() => setView("board")}>Board</button><button className={view === "table" ? "active" : ""} onClick={() => setView("table")}>Table</button></div>} />
    <SummaryRow module={module} />
    <div className="iw-toolbar"><span className="iw-toolbar-note">{rows.length} orders · kitchen-style workflow</span><button className="iw-icon-btn" onClick={() => orders.refetch()} aria-label="Refresh"><RefreshCw size={15} /></button></div>
    {orders.isLoading ? <div className="iw-inline-state"><RefreshCw className="spin" size={16} /> Loading orders…</div> : null}
    {!orders.isLoading && !rows.length ? <div className="iw-empty-inline"><div className="iw-empty-mark"><ShoppingBag size={22} /></div><h3>{module.emptyTitle}</h3><p>{module.emptyText}</p><Link href="/merchant/website" className="iw-btn iw-btn-primary">Open website studio <ArrowUpRight size={15} /></Link></div> : null}
    {rows.length && view === "board" ? <div className="iw-order-board">{columns.map(column => {
      const columnOrders = rows.filter(order => order.status === column.status);
      return <section className="iw-order-column" key={column.status}><header><strong>{column.label}</strong><span>{columnOrders.length}</span></header>
        {columnOrders.map(order => <article className="iw-order-card" key={order.id}>
          <div className="iw-order-card-head"><strong>{order.orderNumber}</strong><span>{formatMoney(order.total)}</span></div>
          <ul>{order.items.slice(0, 4).map(item => <li key={item.id}><span>{item.quantity} × {item.productName}</span>{item.options ? <small>{Object.values(item.options).join(" · ")}</small> : null}</li>)}</ul>
          {order.items.length > 4 ? <small>+{order.items.length - 4} more items</small> : null}
          <div className="iw-order-meta"><span>{order.fulfillmentMethod === "delivery" ? "Delivery" : "Pickup"}</span><span>{order.channel}</span></div>
          {order.deliveryInstructions || order.notes ? <p className="iw-order-note">{order.deliveryInstructions || order.notes}</p> : null}
          {nextStatus[order.status] ? <button className="iw-btn iw-btn-secondary" onClick={() => updateStatus.mutate({ businessId, orderId: order.id, status: nextStatus[order.status] })}>Move to {columns.find(item => item.status === nextStatus[order.status])?.label} <ChevronRight size={13} /></button> : <span className="iw-status iw-status-green">Completed</span>}
        </article>)}
        {!columnOrders.length ? <p className="iw-muted">No orders in this stage.</p> : null}
      </section>;
    })}</div> : null}
    {rows.length && view === "table" ? <div className="iw-table-wrap"><table className="iw-table"><thead><tr><th>Order</th><th>Items</th><th>Total</th><th>Fulfilment</th><th>Received</th><th>Status</th></tr></thead><tbody>{rows.map(order => <tr key={order.id}><td><strong>{order.orderNumber}</strong><small>{order.channel}</small></td><td>{order.items.slice(0, 2).map(item => `${item.quantity} × ${item.productName}`).join(", ")}{order.items.length > 2 ? ` +${order.items.length - 2} more` : ""}</td><td>{formatMoney(order.total)}</td><td>{order.fulfillmentMethod === "delivery" ? "Delivery" : "Pickup"}</td><td>{formatDateTime(order.createdAt)}</td><td><select className="iw-status-select iw-status-blue" value={order.status} onChange={event => updateStatus.mutate({ businessId, orderId: order.id, status: event.target.value as "confirmed" | "processing" | "shipped" | "delivered" | "cancelled" })}><option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="processing">Preparing</option><option value="shipped">Ready or dispatched</option><option value="delivered">Completed</option><option value="cancelled">Cancelled</option></select></td></tr>)}</tbody></table></div> : null}
  </div>;
}

function AppointmentsPanel({ businessId, module, workspace }: { businessId: number; module: WorkspaceModule; workspace: Workspace }) {
  const utils = trpc.useUtils();
  const appointments = trpc.industryWorkspace.appointments.list.useQuery({ businessId });
  const services = trpc.services.list.useQuery({ businessId });
  const [open, setOpen] = useState(false);
  const [rescheduling, setRescheduling] = useState<Record<string, unknown> | null>(null);
  const [form, setForm] = useState({ contactName: "", phone: "", serviceId: "", staffId: "", date: new Date().toISOString().slice(0, 10), time: "10:00", duration: "60", notes: "" });
  const invalidate = async () => { await Promise.all([utils.industryWorkspace.appointments.list.invalidate(), utils.industryWorkspace.workspace.invalidate()]); };
  const create = trpc.bookings.create.useMutation({ onSuccess: async () => { toast.success("Booking created."); setOpen(false); await invalidate(); }, onError: error => toast.error(error.message) });
  const status = trpc.bookings.updateStatus.useMutation({ onSuccess: async () => { toast.success("Booking updated."); await invalidate(); }, onError: error => toast.error(error.message) });
  const reschedule = trpc.bookings.reschedule.useMutation({ onSuccess: async () => { toast.success("Booking rescheduled."); setRescheduling(null); await invalidate(); }, onError: error => toast.error(error.message) });
  const rows = appointments.data ?? [];
  const now = Date.now();
  const upcoming = rows.filter(row => new Date(row.startsAt).getTime() >= now && !["cancelled", "completed", "no_show"].includes(row.status));
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const startsAt = new Date(`${form.date}T${form.time}:00`);
    const endsAt = new Date(startsAt.getTime() + Number(form.duration) * 60000);
    create.mutate({
      businessId, startsAt, endsAt, contactName: form.contactName.trim(), contactPhone: form.phone.trim(),
      serviceId: form.serviceId ? Number(form.serviceId) : undefined,
      staffId: form.staffId ? Number(form.staffId) : undefined,
      notes: form.notes.trim() || undefined, source: "dashboard",
    });
  };
  return <div className="iw-panel-page">
    <ModuleHeader module={module} action={<button className="iw-btn iw-btn-primary" onClick={() => setOpen(true)}><Plus size={15} /> New booking</button>} />
    <SummaryRow module={module} />
    <div className="iw-summary-row iw-summary-compact"><div className="iw-summary-card"><small>Upcoming</small><strong>{number.format(upcoming.length)}</strong></div><div className="iw-summary-card"><small>Today</small><strong>{number.format(rows.filter(row => new Date(row.startsAt).toDateString() === new Date().toDateString()).length)}</strong></div><div className="iw-summary-card"><small>Staff</small><strong>{number.format(workspace.staff.length)}</strong></div></div>
    {appointments.isLoading ? <div className="iw-inline-state"><RefreshCw className="spin" size={16} /> Loading bookings…</div> : null}
    {!appointments.isLoading && !rows.length ? <div className="iw-empty-inline"><div className="iw-empty-mark"><CalendarDays size={22} /></div><h3>No bookings yet</h3><p>Create a booking or let customers book through your website.</p><button className="iw-btn iw-btn-primary" onClick={() => setOpen(true)}><Plus size={15} /> New booking</button></div> : null}
    {rows.length ? <div className="iw-table-wrap"><table className="iw-table"><thead><tr><th>Customer</th><th>Service</th><th>Staff</th><th>When</th><th>Status</th><th /></tr></thead><tbody>{rows.map(row => <tr key={row.id}><td><strong>{row.contactName || `Booking ${row.bookingNumber}`}</strong><small>{row.contactPhone ?? row.bookingNumber}</small></td><td>{row.serviceName ?? "General"}</td><td>{row.staffName ?? "Unassigned"}</td><td>{formatDateTime(row.startsAt)}</td><td><select className={`iw-status-select iw-status-${row.status === "confirmed" ? "green" : row.status === "completed" ? "blue" : row.status === "cancelled" || row.status === "no_show" ? "red" : "amber"}`} value={row.status} onChange={event => status.mutate({ businessId, bookingId: row.id, status: event.target.value as "confirmed" | "completed" | "cancelled" | "no_show" })}><option value="requested">Requested</option><option value="confirmed">Confirmed</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option><option value="no_show">No-show</option></select></td><td className="iw-table-actions"><button onClick={() => setRescheduling(row as unknown as Record<string, unknown>)} aria-label="Reschedule"><Pencil size={14} /></button></td></tr>)}</tbody></table></div> : null}
    {open ? <div className="iw-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setOpen(false); }}><div className="iw-modal" role="dialog" aria-modal="true"><div className="iw-modal-head"><div><span className="iw-eyebrow">NEW BOOKING</span><h3>Book an appointment</h3></div><button onClick={() => setOpen(false)} aria-label="Close"><X size={18} /></button></div><form className="iw-form" onSubmit={submit}>
      <div className="iw-form-grid"><label className="iw-field"><span>Customer name *</span><input value={form.contactName} onChange={event => setForm({ ...form, contactName: event.target.value })} required autoFocus /></label><label className="iw-field"><span>Phone *</span><input type="tel" value={form.phone} onChange={event => setForm({ ...form, phone: event.target.value })} required /></label></div>
      <div className="iw-form-grid"><label className="iw-field"><span>Service</span><select value={form.serviceId} onChange={event => { const service = (services.data ?? []).find(item => String(item.id) === event.target.value); setForm({ ...form, serviceId: event.target.value, duration: service ? String(service.durationMinutes) : form.duration }); }}><option value="">General appointment</option>{(services.data ?? []).filter(item => item.active).map(service => <option key={service.id} value={service.id}>{service.name} · {formatMoney(service.price)}</option>)}</select></label><label className="iw-field"><span>Staff</span><select value={form.staffId} onChange={event => setForm({ ...form, staffId: event.target.value })}><option value="">Unassigned</option>{workspace.staff.filter(staff => staff.active).map(staff => <option key={staff.id} value={staff.id}>{staff.name}</option>)}</select></label></div>
      <div className="iw-form-grid"><label className="iw-field"><span>Date *</span><input type="date" value={form.date} onChange={event => setForm({ ...form, date: event.target.value })} required /></label><label className="iw-field"><span>Time *</span><input type="time" value={form.time} onChange={event => setForm({ ...form, time: event.target.value })} required /></label><label className="iw-field"><span>Duration (minutes)</span><input type="number" min="5" max="1440" value={form.duration} onChange={event => setForm({ ...form, duration: event.target.value })} /></label></div>
      <label className="iw-field"><span>Notes</span><textarea rows={2} value={form.notes} onChange={event => setForm({ ...form, notes: event.target.value })} /></label>
      <div className="iw-modal-actions"><button type="button" className="iw-btn iw-btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button type="submit" className="iw-btn iw-btn-primary" disabled={create.isPending}>{create.isPending ? "Saving…" : "Create booking"}</button></div>
    </form></div></div> : null}
    {rescheduling ? <RescheduleModal booking={rescheduling} staff={workspace.staff} busy={reschedule.isPending} onClose={() => setRescheduling(null)} onSubmit={(startsAt, endsAt, staffId) => reschedule.mutate({ businessId, bookingId: Number(rescheduling.id), startsAt, endsAt, staffId: staffId ? Number(staffId) : null })} /> : null}
  </div>;
}

function RescheduleModal({ booking, staff, busy, onClose, onSubmit }: { booking: Record<string, unknown>; staff: Workspace["staff"]; busy: boolean; onClose: () => void; onSubmit: (startsAt: Date, endsAt: Date, staffId: string) => void }) {
  const initialStart = new Date(String(booking.startsAt));
  const initialEnd = new Date(String(booking.endsAt));
  const [date, setDate] = useState(initialStart.toISOString().slice(0, 10));
  const [time, setTime] = useState(initialStart.toISOString().slice(11, 16));
  const [duration, setDuration] = useState(String(Math.max(5, Math.round((initialEnd.getTime() - initialStart.getTime()) / 60000))));
  const [staffId, setStaffId] = useState(String(booking.staffId ?? ""));
  return <div className="iw-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}><div className="iw-modal iw-modal-small" role="dialog" aria-modal="true"><div className="iw-modal-head"><div><span className="iw-eyebrow">RESCHEDULE</span><h3>{String(booking.contactName ?? booking.bookingNumber)}</h3></div><button onClick={onClose} aria-label="Close"><X size={18} /></button></div><form className="iw-form" onSubmit={event => { event.preventDefault(); const startsAt = new Date(`${date}T${time}:00`); onSubmit(startsAt, new Date(startsAt.getTime() + Number(duration) * 60000), staffId); }}>
    <div className="iw-form-grid"><label className="iw-field"><span>Date</span><input type="date" value={date} onChange={event => setDate(event.target.value)} required /></label><label className="iw-field"><span>Time</span><input type="time" value={time} onChange={event => setTime(event.target.value)} required /></label><label className="iw-field"><span>Duration</span><input type="number" min="5" value={duration} onChange={event => setDuration(event.target.value)} /></label></div>
    <label className="iw-field"><span>Staff</span><select value={staffId} onChange={event => setStaffId(event.target.value)}><option value="">Unassigned</option>{staff.filter(member => member.active).map(member => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label>
    <div className="iw-modal-actions"><button type="button" className="iw-btn iw-btn-secondary" onClick={onClose}>Cancel</button><button type="submit" className="iw-btn iw-btn-primary" disabled={busy}>{busy ? "Saving…" : "Reschedule"}</button></div>
  </form></div></div>;
}

type StaffHours = Record<string, { start: string; end: string; closed?: boolean }>;

function parseStaffHours(value: string): StaffHours {
  const result: StaffHours = {};
  for (const line of value.split("\n")) {
    const match = line.trim().match(/^(mon|tue|wed|thu|fri|sat|sun)\s+(closed|([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d)$/i);
    if (!match) continue;
    const day = match[1].toLowerCase();
    if (match[2].toLowerCase() === "closed") result[day] = { start: "09:00", end: "17:00", closed: true };
    else {
      const [start, end] = match[2].split("-");
      result[day] = { start, end };
    }
  }
  return result;
}

function formatStaffHours(hours: StaffHours) {
  return ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].filter(day => hours[day]).map(day => `${day} ${hours[day].closed ? "closed" : `${hours[day].start}-${hours[day].end}`}`).join("\n");
}

function StaffPanel({ businessId, staff }: { businessId: number; staff: Workspace["staff"] }) {
  const utils = trpc.useUtils();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [form, setForm] = useState({ name: "", role: "staff", email: "", phone: "", specialties: "", workingHours: "" });
  const invalidate = async () => { await Promise.all([utils.industryWorkspace.workspace.invalidate(), utils.industryWorkspace.staff.list.invalidate()]); };
  const create = trpc.industryWorkspace.staff.create.useMutation({ onSuccess: async () => { toast.success("Staff member added."); setOpen(false); await invalidate(); }, onError: error => toast.error(error.message) });
  const update = trpc.industryWorkspace.staff.update.useMutation({ onSuccess: async () => { toast.success("Staff member updated."); setOpen(false); await invalidate(); }, onError: error => toast.error(error.message) });
  const remove = trpc.industryWorkspace.staff.remove.useMutation({ onSuccess: async () => { toast.success("Staff member removed."); await invalidate(); }, onError: error => toast.error(error.message) });
  const startEdit = (member: Workspace["staff"][number]) => {
    setEditing(member as unknown as Record<string, unknown>);
    setForm({ name: member.name, role: member.role, email: member.email ?? "", phone: member.phone ?? "", specialties: member.specialties.join(", "), workingHours: formatStaffHours(member.workingHours as StaffHours) });
    setOpen(true);
  };
  return <div className="iw-panel-page">
    <div className="iw-section-head"><div><span className="iw-eyebrow">PEOPLE / TEAM</span><h2>Team and staff</h2><p>Add the people who deliver services, take appointments or manage records.</p></div><button className="iw-btn iw-btn-primary" onClick={() => { setEditing(null); setForm({ name: "", role: "staff", email: "", phone: "", specialties: "", workingHours: "" }); setOpen(true); }}><Plus size={15} /> Add staff</button></div>
    {!staff.length ? <div className="iw-empty-inline"><div className="iw-empty-mark"><Users size={22} /></div><h3>No staff yet</h3><p>Add staff to assign appointments and show availability.</p><button className="iw-btn iw-btn-primary" onClick={() => { setEditing(null); setForm({ name: "", role: "staff", email: "", phone: "", specialties: "", workingHours: "" }); setOpen(true); }}><Plus size={15} /> Add staff</button></div> : <div className="iw-card-grid">{staff.map(member => <div className="iw-service-card" key={member.id}><div className="iw-service-top"><span className="iw-avatar">{member.name.slice(0, 1).toUpperCase()}</span><span className={`iw-status iw-status-${member.active ? "green" : "neutral"}`}>{member.active ? "Active" : "Inactive"}</span></div><h3>{member.name}</h3><p>{member.role}{member.specialties.length ? ` · ${member.specialties.join(", ")}` : ""}</p><div className="iw-service-meta"><span><Mail size={14} /> {member.email ?? "No email"}</span>{Object.keys(member.workingHours ?? {}).length ? <span><Clock3 size={14} /> {Object.keys(member.workingHours ?? {}).length} days scheduled</span> : null}</div><div className="iw-card-actions"><button className="iw-btn iw-btn-secondary" onClick={() => startEdit(member)}><Pencil size={14} /> Edit</button><button className="iw-icon-btn" onClick={() => { if (window.confirm(`Remove ${member.name} from your team?`)) remove.mutate({ businessId, staffId: member.id }); }} aria-label="Remove staff"><Trash2 size={14} /></button></div></div>)}</div>}
    {open ? <div className="iw-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setOpen(false); }}><div className="iw-modal" role="dialog" aria-modal="true"><div className="iw-modal-head"><div><span className="iw-eyebrow">{editing ? "EDIT STAFF" : "NEW STAFF"}</span><h3>{editing ? "Update team member" : "Add a team member"}</h3></div><button onClick={() => setOpen(false)} aria-label="Close"><X size={18} /></button></div><form className="iw-form" onSubmit={event => { event.preventDefault(); const payload = { businessId, name: form.name.trim(), role: form.role.trim() || "staff", email: form.email.trim() || null, phone: form.phone.trim() || null, specialties: form.specialties.split(",").map(item => item.trim()).filter(Boolean), workingHours: parseStaffHours(form.workingHours), active: true }; if (editing) update.mutate({ ...payload, staffId: Number(editing.id) }); else create.mutate(payload); }}>
      <div className="iw-form-grid"><label className="iw-field"><span>Name *</span><input value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} required autoFocus /></label><label className="iw-field"><span>Role</span><input value={form.role} onChange={event => setForm({ ...form, role: event.target.value })} placeholder="Stylist, technician, agent…" /></label></div>
      <div className="iw-form-grid"><label className="iw-field"><span>Email</span><input type="email" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} /></label><label className="iw-field"><span>Phone</span><input type="tel" value={form.phone} onChange={event => setForm({ ...form, phone: event.target.value })} /></label></div>
      <label className="iw-field"><span>Specialties</span><input value={form.specialties} onChange={event => setForm({ ...form, specialties: event.target.value })} placeholder="Braids, colour, bridal" /></label>
      <label className="iw-field"><span>Working hours</span><textarea rows={4} value={form.workingHours} onChange={event => setForm({ ...form, workingHours: event.target.value })} placeholder={"mon 09:00-17:00\ntue 09:00-17:00\nsun closed"} /><small>One day per line. Use 24-hour times or "closed".</small></label>
      <div className="iw-modal-actions"><button type="button" className="iw-btn iw-btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button type="submit" className="iw-btn iw-btn-primary" disabled={create.isPending || update.isPending}>{create.isPending || update.isPending ? "Saving…" : editing ? "Save changes" : "Add staff"}</button></div>
    </form></div></div> : null}
  </div>;
}

function parseVariantGroups(value: string) {
  return value.split("\n").map(line => line.trim()).filter(Boolean).map(line => {
    const [name, values] = line.split(":");
    return { name: (name ?? "").trim(), values: (values ?? "").split(",").map(item => item.trim()).filter(Boolean) };
  }).filter(group => group.name && group.values.length);
}

function toInputDate(value: unknown) {
  if (!value) return "";
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export default IndustryWorkspace;
