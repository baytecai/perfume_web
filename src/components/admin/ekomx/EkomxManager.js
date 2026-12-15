"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  CheckCircle2, ExternalLink, Eye, EyeOff, Link2, Network, Package, PlugZap, Plus, RefreshCw, Save, ShoppingBag, Trash2, Unlink, Unplug, Webhook, XCircle,
} from "lucide-react";
import { api } from "@/components/admin/fetcher";
import { Card, ConfirmButton, Empty, Field, OrderStatusPill, PageHeader, Pill, Spinner, Tabs, Toggle, fmtDate, useQueryState } from "@/components/admin/ui";
import { cn, formatINR, ORDER_STATUS_LABEL } from "@/lib/utils";

const BASE = "/api/admin/integrations/ekomx";
const EKOMX_CODES = {
  PENDING: "Pending", PROCESSING: "Being prepared", "READY-FOR-PICKUP": "Ready for pickup", PP: "Pending pickup",
  IT: "In transit", INTRANSIT: "In transit", OFD: "Out for delivery", DL: "Delivered", EX: "Delivery exception",
  RT: "Return to origin", "RT-IT": "Return in transit", "RT-OFD": "Return out for delivery", "RT-DL": "Returned to us",
  CANCELED: "Cancelled", CANCELLED: "Cancelled", COMPLETED: "Completed", ARCHIVED: "Archived",
};

export default function EkomxManager({ isAdmin, initialTab }) {
  const [tab, setTab] = useState(initialTab);
  const { set: setQuery } = useQueryState();
  const [st, setSt] = useState(null);

  const load = useCallback(() => api(BASE).then(setSt).catch((e) => toast.error(e.message)), []);
  useEffect(() => {
    load();
  }, [load]);

  const change = (t) => {
    setTab(t);
    setQuery({ tab: t === "connection" ? null : t });
  };

  return (
    <>
      <PageHeader
        eyebrow="Integrations"
        title="EkomX"
        description="Read orders, shipment tracking and the published catalogue from your EkomX seller account. EkomX's API is read-only: nothing here changes EkomX."
        actions={st && <Pill tone={st.connected ? "lume" : st.token?.unreadable ? "danger" : "gold"}>{st.connected ? "Connected" : st.token?.unreadable ? "Re-enter token" : "Not connected"}</Pill>}
      />
      <Tabs
        className="mb-4"
        value={tab}
        onChange={change}
        tabs={[
          { value: "connection", label: "Connection & sync", icon: PlugZap },
          { value: "orders", label: "Orders & tracking", icon: ShoppingBag },
          { value: "products", label: "Catalogue", icon: Package },
        ]}
      />
      {!st ? (
        <div className="flex items-center gap-2 text-[12.5px] text-mute"><Spinner /> Loading…</div>
      ) : tab === "connection" ? (
        <Connection st={st} setSt={setSt} isAdmin={isAdmin} />
      ) : !st.connected ? (
        <Empty icon={Network} title="Connect EkomX first" action={<button className="a-btn a-btn-gold" onClick={() => change("connection")}><PlugZap /> Connect</button>}>
          Add the API token EkomX issued for this store.
        </Empty>
      ) : tab === "orders" ? (
        <Orders isAdmin={isAdmin} matchBy={st.config.matchBy} />
      ) : (
        <Products isAdmin={isAdmin} config={st.config} />
      )}
    </>
  );
}

// ───────────────────────── connection & settings ─────────────────────────

function Connection({ st, setSt, isAdmin }) {
  const [form, setForm] = useState({ baseUrl: st.config.baseUrl, token: "" });
  const [show, setShow] = useState(false);
  const [edit, setEdit] = useState(!st.connected);
  const [cfg, setCfg] = useState(st.config);
  const [rules, setRules] = useState(() => Object.entries(st.config.statusMap || {}));
  const [scopes, setScopes] = useState(null);
  const [busy, setBusy] = useState("");
  const [result, setResult] = useState(null);

  const apply = (r) => {
    setSt(r);
    setCfg(r.config);
    setRules(Object.entries(r.config.statusMap || {}));
    if (r.scopes !== undefined) setScopes(r.scopes);
  };

  async function call(name, url, method, body, success) {
    setBusy(name);
    try {
      const r = await api(url, { method, body });
      if (success) toast.success(success);
      return r;
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy("");
    }
  }

  async function connect(e) {
    e.preventDefault();
    const r = await call("connect", BASE, "PUT", form, "EkomX connected");
    if (r) {
      apply(r);
      setForm((f) => ({ ...f, token: "" }));
      setEdit(false);
    }
  }

  async function save() {
    const statusMap = {};
    for (const [k, v] of rules) if (k.trim()) statusMap[k.trim().toUpperCase()] = v;
    const r = await call("save", BASE, "PATCH", {
      autoSync: cfg.autoSync, autoStatus: cfg.autoStatus, autoProducts: cfg.autoProducts, syncPrice: cfg.syncPrice, syncStock: cfg.syncStock, matchBy: cfg.matchBy, statusMap,
      pushOrders: cfg.pushOrders, pushWhen: cfg.pushWhen, pushCancel: cfg.pushCancel,
    }, "EkomX settings saved");
    if (r) apply(r);
  }

  async function sync(body, label) {
    const r = await call(label, `${BASE}/sync`, "POST", body);
    if (r) {
      setResult(r);
      if (r.skipped) toast.message(`Sync skipped: ${r.skipped}`);
      else toast.success("Sync finished");
      api(BASE).then(apply).catch(() => {});
    } else api(BASE).then(apply).catch(() => {});
  }

  const toggle = (k) => (v) => setCfg((c) => ({ ...c, [k]: v }));
  const last = st.config.lastRun;

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-4">
        <Card title="1 · API access" icon={PlugZap}>
          {st.connected && !edit ? (
            <div className="space-y-3 text-[12.5px]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  Token <span className="font-mono">••••{st.token.last4}</span>
                  <span className="text-mute"> · saved {fmtDate(st.token.updatedAt, true)}{st.token.updatedBy ? ` by ${st.token.updatedBy}` : ""}</span>
                </span>
                {isAdmin && (
                  <span className="flex gap-1.5">
                    <button className="a-btn a-btn-sm a-btn-ghost" disabled={!!busy} onClick={async () => { const r = await call("test", BASE, "POST", { action: "test" }); if (r) apply(r); }}>
                      {busy === "test" ? <Spinner /> : <RefreshCw />} Test
                    </button>
                    <button className="a-btn a-btn-sm a-btn-ghost" onClick={() => setEdit(true)}>Change</button>
                    <ConfirmButton
                      className="a-btn a-btn-sm a-btn-ghost text-danger"
                      title="Disconnect EkomX?"
                      message="Sync stops until a token is added again. Links on orders and their tracking stay."
                      confirmLabel="Disconnect"
                      onConfirm={async () => { const r = await call("disconnect", BASE, "DELETE", undefined, "Disconnected"); if (r) { apply(r); setEdit(true); } }}
                    >
                      <Unplug /> Disconnect
                    </ConfirmButton>
                  </span>
                )}
              </div>
              <div className="text-mute">Base URL <span className="font-mono text-bone">{st.config.baseUrl}</span></div>
              {daysLeft(st.token.updatedAt) <= 14 && (
                <p className="rounded-lg border border-gold/30 bg-gold/[.06] px-3 py-2 text-[12px]">
                  EkomX tokens expire 90 days after they are issued. This one was saved {fmtDate(st.token.updatedAt)} — ask EkomX for a replacement before it stops working.
                </p>
              )}
            </div>
          ) : isAdmin ? (
            <form method="post" onSubmit={connect} className="space-y-3">
              <p className="text-[12px] text-mute">
                Create a key in the EkomX seller dashboard (Developer integrations) with <span className="font-mono">orders:read</span>, <span className="font-mono">products:read</span>, <span className="font-mono">orders:write</span> and <span className="font-mono">orders:cancel</span> (production key: also <span className="font-mono">webhooks:read</span> and <span className="font-mono">webhooks:write</span>, for instant status updates). Paste it here: it is checked with EkomX, then stored encrypted. Test first with a <b>sandbox key</b> and the sandbox URL; switch to the production URL and a live key when the seller account is approved.
              </p>
              <Field label="Base URL" hint={<>Production <span className="font-mono">{st.bases?.production}</span> · Sandbox <span className="font-mono">{st.bases?.sandbox}</span></>}>
                <input className="a-input w-full font-mono" value={form.baseUrl} onChange={(e) => setForm((f) => ({ ...f, baseUrl: e.target.value }))} required />
                {st.bases && (
                  <span className="mt-1.5 flex gap-1.5">
                    <button type="button" className="a-btn a-btn-sm a-btn-ghost" onClick={() => setForm((f) => ({ ...f, baseUrl: st.bases.production }))}>Use production</button>
                    <button type="button" className="a-btn a-btn-sm a-btn-ghost" onClick={() => setForm((f) => ({ ...f, baseUrl: st.bases.sandbox }))}>Use sandbox</button>
                  </span>
                )}
              </Field>
              <Field label="API token">
                <div className="relative">
                  <input className="a-input w-full pr-10 font-mono" type={show ? "text" : "password"} autoComplete="off" placeholder="Bearer token from EkomX" value={form.token} onChange={(e) => setForm((f) => ({ ...f, token: e.target.value }))} required />
                  <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-mute hover:text-bone" aria-label={show ? "Hide token" : "Show token"}>
                    {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </Field>
              <div className="flex gap-1.5">
                <button className="a-btn a-btn-gold" disabled={!!busy}>{busy === "connect" ? <Spinner /> : <PlugZap />} Verify &amp; connect</button>
                {st.connected && <button type="button" className="a-btn a-btn-ghost" onClick={() => setEdit(false)}>Cancel</button>}
              </div>
            </form>
          ) : (
            <p className="text-[12px] text-mute">Only an ADMIN can connect EkomX.</p>
          )}
          {scopes && (
            <div className="mt-3 flex flex-wrap gap-3 text-[12px]">
              <Scope label="orders:read" s={scopes.orders} />
              <Scope label="products:read" s={scopes.products} />
            </div>
          )}
        </Card>

        <Card title="2 · Matching & automation" icon={Link2} actions={isAdmin && <button className="a-btn a-btn-sm a-btn-gold" disabled={!!busy} onClick={save}>{busy === "save" ? <Spinner /> : <Save />} Save</button>}>
          <fieldset disabled={!isAdmin} className="space-y-5">
            <Field label="Match EkomX orders to store orders by" hint="EkomX keeps the WooCommerce order id of orders it imported. Choose which of our order fields that id corresponds to. Orders can also be linked by hand on the Orders tab.">
              <select className="a-input" value={cfg.matchBy} onChange={(e) => setCfg((c) => ({ ...c, matchBy: e.target.value }))}>
                <option value="orderNumber">Order number</option>
                <option value="serialNo">S.No (running number)</option>
                <option value="none">Don&apos;t match automatically — manual links only</option>
              </select>
            </Field>

            <div>
              <div className="a-label mb-1.5">EkomX status → store order status</div>
              <p className="mb-2 text-[11.5px] text-mute">When a linked order reaches one of these EkomX codes, the store order moves forward to the chosen status (never backwards, never out of Cancelled/Returned).</p>
              <div className="space-y-1.5">
                {rules.map(([code, target], i) => (
                  <div key={i} className="grid grid-cols-[110px_1fr_auto] items-center gap-2">
                    <input className="a-input font-mono uppercase" maxLength={12} value={code} placeholder="IT" onChange={(e) => setRules((r) => r.map((x, j) => (j === i ? [e.target.value.toUpperCase(), x[1]] : x)))} />
                    <select className="a-input" value={target} onChange={(e) => setRules((r) => r.map((x, j) => (j === i ? [x[0], e.target.value] : x)))}>
                      {st.targets.map((t) => <option key={t} value={t}>{ORDER_STATUS_LABEL[t] || t}</option>)}
                    </select>
                    <button type="button" className="a-btn a-btn-sm a-btn-ghost" aria-label="Remove rule" onClick={() => setRules((r) => r.filter((_, j) => j !== i))}><Trash2 /></button>
                  </div>
                ))}
                <button type="button" className="a-btn a-btn-sm a-btn-ghost" onClick={() => setRules((r) => [...r, ["", "SHIPPED"]])}><Plus /> Add rule</button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Toggle checked={cfg.autoSync} onChange={toggle("autoSync")} label="Scheduled sync" hint="Pull new orders and tracking every 15 minutes." />
              <Toggle checked={cfg.autoStatus} onChange={toggle("autoStatus")} label="Update order status" hint="Apply the status rules above." />
              <Toggle checked={cfg.syncStock} onChange={toggle("syncStock")} label="Catalogue: stock" hint="Take stock from EkomX for matching SKUs." />
              <Toggle checked={cfg.syncPrice} onChange={toggle("syncPrice")} label="Catalogue: price" hint="Take the selling price from EkomX (MRP is raised if needed)." />
              <Toggle checked={cfg.autoProducts} onChange={toggle("autoProducts")} label="Apply catalogue on schedule" hint="Otherwise review and apply from the Catalogue tab." />
            </div>

            <div className="space-y-3 rounded-xl border border-line p-3">
              <Toggle checked={cfg.pushOrders} onChange={toggle("pushOrders")} label="Send store orders to EkomX" hint="The scheduled job sends each eligible order (customer, address, items by SKU) and links it, so EkomX can ship it. Needs orders:write. Every product's SKU must match its SKU on EkomX." />
              <Field label="Send orders" hint="COD orders can be sent straight away; online-paid orders are sent only after the payment is confirmed.">
                <select className="a-input" value={cfg.pushWhen} disabled={!cfg.pushOrders} onChange={(e) => setCfg((c) => ({ ...c, pushWhen: e.target.value }))}>
                  <option value="CONFIRMED">After I confirm the order in admin (recommended)</option>
                  <option value="PENDING">As soon as the order is placed</option>
                </select>
              </Field>
              <Toggle checked={cfg.pushCancel} onChange={toggle("pushCancel")} label="Cancel on EkomX when cancelled here" hint="Needs orders:cancel. EkomX cancels only orders not yet dispatched." />
            </div>
          </fieldset>
        </Card>
      </div>

      <div className="space-y-4">
        <Card title="Sync" icon={RefreshCw}>
          <div className="space-y-3 text-[12.5px]">
            <Row k="Linked orders" v={st.linkedOrders} />
            <Row k="Sending orders" v={cfg.pushOrders ? <Pill tone="lume">{cfg.pushWhen === "PENDING" ? "On placing" : "After confirming"}</Pill> : <Pill>Off</Pill>} />
            {st.pushFailed > 0 && <Row k="Orders with an EkomX error" v={<Pill tone="gold">{st.pushFailed}</Pill>} />}
            <Row k="Orders synced" v={st.config.lastOrderSync ? fmtDate(st.config.lastOrderSync, true) : "never"} />
            <Row k="Catalogue applied" v={st.config.lastProductSync ? fmtDate(st.config.lastProductSync, true) : "never"} />
            <Row k="Scheduler" v={!st.cronConfigured ? <Pill tone="gold">CRON_SECRET not set</Pill> : cfg.autoSync ? <Pill tone="lume">Every 15 min</Pill> : <Pill>Off</Pill>} />
            {last && (
              <div className={cn("rounded-lg border px-3 py-2 text-[12px]", last.ok ? "border-lume/25 bg-lume/[.04]" : "border-danger/30 bg-danger/[.05]")}>
                <div className="font-medium">{last.ok ? "Last run succeeded" : "Last run failed"} · {fmtDate(last.at, true)}</div>
                {last.ok ? <Summary s={last.summary} /> : <div className="text-danger">{last.error}</div>}
              </div>
            )}
            {isAdmin && st.connected && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                <button className="a-btn a-btn-sm a-btn-gold" disabled={!!busy} onClick={() => sync({}, "sync")}>{busy === "sync" ? <Spinner /> : <RefreshCw />} Sync now</button>
                <button className="a-btn a-btn-sm a-btn-ghost" disabled={!!busy} onClick={() => sync({ full: true }, "full")} title="Re-read every order EkomX changed in the last 30 days">
                  {busy === "full" ? <Spinner /> : <RefreshCw />} Full resync (30 days)
                </button>
              </div>
            )}
            {result && !result.skipped && <div className="rounded-lg border border-line px-3 py-2 text-[12px]"><div className="font-medium">This run</div><Summary s={result} /></div>}
          </div>
        </Card>
        <WebhookCard st={st} apply={apply} isAdmin={isAdmin} />
      </div>
    </div>
  );
}

/** EkomX → store push updates. Production only (the sandbox has no webhooks). */
function WebhookCard({ st, apply, isAdmin }) {
  const [busy, setBusy] = useState("");
  const [deliveries, setDeliveries] = useState(null);
  const wh = st.config.webhook;
  const prod = st.config.baseUrl !== st.bases?.sandbox;
  async function run(action, success) {
    setBusy(action);
    try {
      const r = await api(BASE, { method: "POST", body: { action } });
      if (r.deliveries) setDeliveries(r.deliveries);
      else apply(r);
      if (success) toast.success(success);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy("");
    }
  }
  return (
    <Card title="Instant updates (webhook)" icon={Webhook}>
      <div className="space-y-3 text-[12.5px]">
        <p className="text-[12px] text-mute">EkomX calls this site the moment an order or shipment changes, so tracking updates within seconds instead of every 15 minutes. Each call is signature-checked.</p>
        <div className="break-all font-mono text-[11.5px]">{st.webhookUrl}</div>
        <Row k="Status" v={wh ? <Pill tone="lume">Registered #{wh.id}</Pill> : <Pill>Not registered</Pill>} />
        {wh && <Row k="Last event" v={st.config.lastWebhookAt ? fmtDate(st.config.lastWebhookAt, true) : "none yet"} />}
        {!prod && <p className="text-[12px] text-mute">Available once connected with a production key (the sandbox has no webhooks).</p>}
        {isAdmin && st.connected && prod && (
          <div className="flex flex-wrap gap-1.5">
            <button className="a-btn a-btn-sm a-btn-gold" disabled={!!busy} onClick={() => run("webhook-register", wh ? "Webhook re-registered" : "Webhook registered")}>
              {busy === "webhook-register" ? <Spinner /> : <Webhook />} {wh ? "Re-register" : "Register"}
            </button>
            {wh && (
              <>
                <button className="a-btn a-btn-sm a-btn-ghost" disabled={!!busy} onClick={() => run("webhook-deliveries")}>{busy === "webhook-deliveries" ? <Spinner /> : <RefreshCw />} Deliveries</button>
                <ConfirmButton className="a-btn a-btn-sm a-btn-ghost text-danger" title="Remove the webhook?" message="EkomX stops calling this site; the 15-minute sync keeps working." confirmLabel="Remove" onConfirm={() => run("webhook-remove", "Webhook removed")}>
                  <Trash2 /> Remove
                </ConfirmButton>
              </>
            )}
          </div>
        )}
        {deliveries && (
          <div className="rounded-lg border border-line px-3 py-2 text-[12px]">
            {deliveries.length ? deliveries.map((d, i) => (
              <div key={i} className="flex justify-between gap-2">
                <span className="font-mono">{d.eventType}</span>
                <span className={d.state === "failed" ? "text-danger" : "text-mute"}>{d.state}{d.httpStatus ? ` · ${d.httpStatus}` : ""}{d.at ? ` · ${fmtDate(d.at, true)}` : ""}</span>
              </div>
            )) : <span className="text-mute">No deliveries yet.</span>}
          </div>
        )}
      </div>
    </Card>
  );
}

const daysLeft = (d) => 90 - Math.floor((Date.now() - new Date(d).getTime()) / 86400000);

function Scope({ label, s }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", s?.ok ? "text-lume" : "text-danger")} title={s?.error || ""}>
      {s?.ok ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
      <span className="font-mono">{label}</span>
      {!s?.ok && <span className="text-mute">— {s?.status === 403 ? "not granted" : s?.error || "failed"}</span>}
    </span>
  );
}

const Row = ({ k, v }) => (
  <div className="flex items-center justify-between gap-2">
    <span className="text-mute">{k}</span>
    <span className="text-right">{v}</span>
  </div>
);

function Summary({ s }) {
  if (!s) return null;
  const o = s.orders;
  const p = s.products;
  const u = s.pushed;
  return (
    <ul className="mt-1 space-y-0.5 text-mute">
      {u && (
        <li>
          Sent to EkomX: {u.sent}{u.failed ? ` · ${u.failed} failed` : ""}{u.cancelled ? ` · ${u.cancelled} cancelled on EkomX` : ""}
          {u.errors?.map((e) => <div key={e} className="text-danger">{e}</div>)}
        </li>
      )}
      {o && (
        <li>
          Orders: {o.fetched} read · {o.matched} matched{o.linked ? ` · ${o.linked} newly linked` : ""} · {o.tracking} tracking updates · {o.statusMoved} status moves · {o.unmatched} not in this store
          {o.refreshed ? ` · ${o.refreshed} tracking refreshed` : ""}{o.truncated ? " · more pending (next run)" : ""}
        </li>
      )}
      {p && <li>Catalogue: {p.updated} products updated</li>}
    </ul>
  );
}

// ───────────────────────── orders ─────────────────────────

function Orders({ isAdmin, matchBy }) {
  const [filters, setFilters] = useState({ status: "", wooOrderId: "" });
  const [rows, setRows] = useState(null);
  const [cursor, setCursor] = useState(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(null);

  const fetchPage = useCallback(
    async (next) => {
      setBusy(true);
      try {
        const q = new URLSearchParams();
        if (filters.status) q.set("status", filters.status);
        if (filters.wooOrderId) q.set("wooOrderId", filters.wooOrderId);
        if (next) q.set("cursor", next);
        const r = await api(`${BASE}/orders?${q}`);
        setRows((prev) => (next ? [...(prev || []), ...r.data] : r.data));
        setCursor(r.nextCursor);
      } catch (e) {
        toast.error(e.message);
        if (!next) setRows([]);
      } finally {
        setBusy(false);
      }
    },
    [filters]
  );
  useEffect(() => {
    fetchPage(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = (id, store) => setRows((r) => r.map((x) => (x.id === id ? { ...x, store } : x)));

  return (
    <Card
      title="EkomX orders"
      icon={ShoppingBag}
      bodyClass="!p-0"
      actions={<span className="text-[11.5px] text-mute">Matching by {matchBy === "serialNo" ? "S.No" : matchBy === "none" ? "manual links only" : "order number"}</span>}
    >
      <form method="get" className="flex flex-wrap items-end gap-2 border-b border-line p-3" onSubmit={(e) => { e.preventDefault(); fetchPage(null); }}>
        <input className="a-input w-40" placeholder="Status code (IT, DL…)" value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))} />
        <input className="a-input w-48" placeholder="WooCommerce order id" value={filters.wooOrderId} onChange={(e) => setFilters((f) => ({ ...f, wooOrderId: e.target.value }))} />
        <button className="a-btn a-btn-sm" disabled={busy}>{busy ? <Spinner /> : <RefreshCw />} Load</button>
      </form>
      {!rows ? (
        <div className="flex items-center gap-2 p-4 text-[12.5px] text-mute"><Spinner /> Loading EkomX orders…</div>
      ) : !rows.length ? (
        <Empty icon={ShoppingBag} title="No EkomX orders">EkomX has no orders for this seller matching these filters yet.</Empty>
      ) : (
        <div className="a-table-wrap">
          <table className="a-table">
            <thead>
              <tr>
                <th>EkomX #</th>
                <th>Woo id</th>
                <th>Status</th>
                <th>Payment</th>
                <th className="a-num">Total</th>
                <th>Shipment</th>
                <th>Store order</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <Fragment key={o.id}>
                  <tr>
                    <td>
                      <button type="button" className="font-mono underline-offset-2 hover:underline" onClick={() => setOpen(open === o.id ? null : o.id)}>#{o.id}</button>
                    </td>
                    <td className="font-mono">{o.wooOrderId || "—"}</td>
                    <td>{o.status || "—"}</td>
                    <td>{o.paymentStatus || "—"}</td>
                    <td className="a-num">{o.total ? formatINR(Math.round(Number(o.total))) : "—"}</td>
                    <td><Ship s={o.shipment} /></td>
                    <td><StoreCell o={o} isAdmin={isAdmin} onChange={(s) => update(o.id, s)} /></td>
                    <td className="whitespace-nowrap text-mute">{o.updatedAt ? fmtDate(o.updatedAt, true) : "—"}</td>
                  </tr>
                  {open === o.id && (
                    <tr>
                      <td colSpan={8} className="bg-ink-2/40"><OrderDetail id={o.id} /></td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {cursor && (
        <div className="border-t border-line p-3 text-center">
          <button className="a-btn a-btn-sm" disabled={busy} onClick={() => fetchPage(cursor)}>{busy ? <Spinner /> : null} Load more</button>
        </div>
      )}
    </Card>
  );
}

function Ship({ s }) {
  if (!s || (!s.status && !s.trackingNumber)) return <span className="text-mute">Not booked</span>;
  return (
    <span className="flex flex-col text-[12px]">
      <span>{s.status ? `${s.status}${EKOMX_CODES[s.status.toUpperCase()] ? ` · ${EKOMX_CODES[s.status.toUpperCase()]}` : ""}` : "—"}</span>
      {s.trackingNumber && (
        <span className="text-mute">
          {s.carrier || "Courier"} <span className="font-mono">{s.trackingNumber}</span>
          {s.trackingUrl && <a href={s.trackingUrl} target="_blank" rel="noopener noreferrer" className="ml-1 inline-flex align-middle text-gold" aria-label="Open tracking"><ExternalLink className="h-3 w-3" /></a>}
        </span>
      )}
    </span>
  );
}

function StoreCell({ o, isAdmin, onChange }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(o.store?.orderNumber || o.wooOrderId || "");
  const [busy, setBusy] = useState(false);

  async function act(action, order) {
    setBusy(true);
    try {
      const r = await api(`${BASE}/orders`, { method: "POST", body: { action, order, ekomxId: o.id } });
      if (action === "unlink") {
        onChange(null);
        toast.success(`Unlinked ${r.orderNumber}`);
      } else {
        onChange({ id: r.id, orderNumber: r.orderNumber, how: "linked", status: r.changed?.status || o.store?.status });
        toast.success(`Linked to ${r.orderNumber}${r.changed?.status ? ` · moved to ${ORDER_STATUS_LABEL[r.changed.status]}` : ""}`);
        setEditing(false);
      }
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (editing)
    return (
      <form method="post" className="flex gap-1" onSubmit={(e) => { e.preventDefault(); if (val.trim()) act("link", val.trim()); }}>
        <input className="a-input h-8 w-32 font-mono text-[12px]" autoFocus placeholder="Order no." value={val} onChange={(e) => setVal(e.target.value)} />
        <button className="a-btn a-btn-sm a-btn-gold" disabled={busy}>{busy ? <Spinner /> : <Link2 />}</button>
        <button type="button" className="a-btn a-btn-sm a-btn-ghost" onClick={() => setEditing(false)}>✕</button>
      </form>
    );

  if (o.store)
    return (
      <span className="flex items-center gap-1.5">
        <Link href={`/admin/orders/${o.store.id || ""}`} className={cn("font-mono", o.store.id ? "hover:underline" : "pointer-events-none")}>{o.store.orderNumber}</Link>
        {o.store.status && <OrderStatusPill status={o.store.status} />}
        {o.store.how === "match" ? (
          <Pill tone="mute" dot={false} title="Matched by the WooCommerce id; linked on the next sync">auto</Pill>
        ) : (
          isAdmin && (
            <button type="button" className="a-btn a-btn-sm a-btn-ghost" disabled={busy} aria-label="Unlink" title="Unlink" onClick={() => act("unlink", o.store.orderNumber)}>
              {busy ? <Spinner /> : <Unlink />}
            </button>
          )
        )}
      </span>
    );

  return isAdmin ? (
    <button type="button" className="a-btn a-btn-sm a-btn-ghost" onClick={() => setEditing(true)}><Link2 /> Link</button>
  ) : (
    <span className="text-mute">—</span>
  );
}

function OrderDetail({ id }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    api(`${BASE}/orders?id=${id}`).then(setD).catch((e) => setErr(e.message));
  }, [id]);
  if (err) return <p className="p-2 text-[12px] text-danger">{err}</p>;
  if (!d) return <div className="flex items-center gap-2 p-2 text-[12px] text-mute"><Spinner /> Loading…</div>;
  return (
    <div className="grid gap-4 p-2 text-[12.5px] sm:grid-cols-2">
      <div>
        <div className="a-label mb-1">Items</div>
        {d.order.items?.length ? (
          <ul className="space-y-0.5">
            {d.order.items.map((i, k) => (
              <li key={k}>{i.quantity} × {i.name || "Item"}{i.sku && <span className="ml-1 font-mono text-mute">{i.sku}</span>}</li>
            ))}
          </ul>
        ) : <span className="text-mute">No items returned</span>}
      </div>
      <div>
        <div className="a-label mb-1">Latest tracking</div>
        {d.tracking ? <Ship s={d.tracking} /> : <span className="text-mute">Not available</span>}
      </div>
    </div>
  );
}

// ───────────────────────── catalogue ─────────────────────────

function Products({ isAdmin, config }) {
  const [pv, setPv] = useState(null);
  const [busy, setBusy] = useState("");
  const [view, setView] = useState("changes");

  const load = useCallback(async () => {
    setBusy("load");
    try {
      setPv(await api(`${BASE}/products`));
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy("");
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function applyAll(skus) {
    setBusy(skus ? skus[0] : "all");
    try {
      const r = await api(`${BASE}/products`, { method: "POST", body: skus ? { skus } : {} });
      toast.success(`${r.updated} product${r.updated === 1 ? "" : "s"} updated`);
      await load();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy("");
    }
  }

  const changes = pv?.rows.filter((r) => Object.keys(r.changes).length) || [];
  const ekomxOnly = pv?.rows.filter((r) => !r.local) || [];
  const matched = pv?.rows.filter((r) => r.local) || [];

  return (
    <Card
      title="Catalogue — matched by SKU"
      icon={Package}
      bodyClass="!p-0"
      actions={
        <>
          <button className="a-btn a-btn-sm a-btn-ghost" disabled={!!busy} onClick={load}>{busy === "load" ? <Spinner /> : <RefreshCw />} Refresh</button>
          {isAdmin && changes.length > 0 && (
            <ConfirmButton className="a-btn a-btn-sm a-btn-gold" danger={false} title={`Apply ${changes.length} change${changes.length === 1 ? "" : "s"}?`} message="Price and/or stock of the listed store products will be replaced with EkomX's values." confirmLabel="Apply" onConfirm={() => applyAll()}>
              {busy === "all" ? <Spinner /> : <Save />} Apply all ({changes.length})
            </ConfirmButton>
          )}
        </>
      }
    >
      <p className="border-b border-line px-4 py-3 text-[12px] text-mute">
        Syncing {[config.syncStock && "stock", config.syncPrice && "price"].filter(Boolean).join(" and ") || "nothing (turn on stock or price on the Connection tab)"}. EkomX prices are rounded to whole rupees. Products are never created or deleted here.
      </p>
      {!pv ? (
        <div className="flex items-center gap-2 p-4 text-[12.5px] text-mute"><Spinner /> Reading the EkomX catalogue…</div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2 px-4 pt-3">
            {[
              ["changes", `Pending changes (${changes.length})`],
              ["matched", `Matched (${pv.totals.matched})`],
              ["ekomx", `Only on EkomX (${pv.totals.ekomxOnly})`],
              ["store", `Only in store (${pv.totals.storeOnly})`],
            ].map(([k, l]) => (
              <button key={k} type="button" className={cn("a-btn a-btn-sm", view === k ? "a-btn-gold" : "a-btn-ghost")} onClick={() => setView(k)}>{l}</button>
            ))}
          </div>
          {pv.truncated && <p className="px-4 pt-2 text-[12px] text-gold">EkomX has more than 2,000 products; only the first 2,000 are compared.</p>}
          {pv.totals.noSku > 0 && <p className="px-4 pt-2 text-[12px] text-mute">{pv.totals.noSku} EkomX product(s) have no SKU and can&apos;t be matched.</p>}
          <div className="a-table-wrap mt-3">
            {view === "store" ? (
              <ProductTable rows={pv.storeOnly} cols={["SKU", "Name", "Status"]} render={(p) => [<span key="s" className="font-mono">{p.sku}</span>, <Link key="n" href={`/admin/products/${p.id}`} className="hover:underline">{p.name}</Link>, p.status]} empty="Every store SKU exists on EkomX." />
            ) : (
              <ProductTable
                rows={view === "changes" ? changes : view === "matched" ? matched : ekomxOnly}
                cols={["SKU", "EkomX", "Store", "Price", "Stock", ""]}
                empty={view === "changes" ? "Everything is in sync." : "Nothing here."}
                render={(r) => [
                  <span key="s" className="font-mono">{r.sku}</span>,
                  <span key="e">{r.ekomx.name}</span>,
                  r.local ? <Link key="l" href={`/admin/products/${r.local.id}`} className="hover:underline">{r.local.name}</Link> : <span key="l" className="text-mute">—</span>,
                  <Diff key="p" c={r.changes.price} cur={r.local?.price} remote={r.ekomx.price} money />,
                  <Diff key="k" c={r.changes.stock} cur={r.local?.stock} remote={r.ekomx.stock} />,
                  isAdmin && Object.keys(r.changes).length ? (
                    <button key="a" className="a-btn a-btn-sm a-btn-ghost" disabled={!!busy} onClick={() => applyAll([r.sku])}>{busy === r.sku ? <Spinner /> : <Save />} Apply</button>
                  ) : <span key="a" />,
                ]}
              />
            )}
          </div>
        </>
      )}
    </Card>
  );
}

function ProductTable({ rows, cols, render, empty }) {
  if (!rows.length) return <p className="px-4 pb-4 text-[12.5px] text-mute">{empty}</p>;
  return (
    <table className="a-table">
      <thead>
        <tr>{cols.map((c, i) => <th key={i}>{c}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={r.sku || i}>{render(r).map((cell, j) => <td key={j}>{cell}</td>)}</tr>
        ))}
      </tbody>
    </table>
  );
}

function Diff({ c, cur, remote, money }) {
  const f = (v) => (v === null || v === undefined ? "—" : money ? formatINR(v) : v);
  if (c) return <span><span className="text-mute line-through">{f(c.from)}</span> → <span className="font-medium text-gold">{f(c.to)}</span></span>;
  return <span className="text-mute">{cur !== undefined ? f(cur) : f(remote)}</span>;
}
