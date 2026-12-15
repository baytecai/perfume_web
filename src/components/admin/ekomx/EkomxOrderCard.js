"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Ban, ExternalLink, Link2, Network, Send, Unlink } from "lucide-react";
import { api } from "@/components/admin/fetcher";
import { Card, ConfirmButton, Spinner, fmtDate } from "@/components/admin/ui";

// keys upper-case; look up with code.toUpperCase() (EkomX mixes cases, e.g. RT-dl, canceled)
const CODES = {
  PP: "Pending pickup", IT: "In transit", INTRANSIT: "In transit", OFD: "Out for delivery", DL: "Delivered", EX: "Delivery exception (failed attempt, loss or damage)",
  RT: "Return to origin", "RT-IT": "Return in transit", "RT-OFD": "Return out for delivery", "RT-DL": "Returned to us",
  PENDING: "Awaiting processing", PROCESSING: "Being prepared", "READY-FOR-PICKUP": "Ready for pickup", CANCELED: "Cancelled", CANCELLED: "Cancelled", COMPLETED: "Completed", ARCHIVED: "Archived",
};
const DONE = { link: "EkomX tracking updated", unlink: "Unlinked from EkomX", push: "Sent to EkomX", cancel: "Cancelled on EkomX" };

/** Order detail → EkomX: send the order to EkomX, or show the linked EkomX order and its tracking; link / refresh / cancel / unlink. */
export default function EkomxOrderCard({ order }) {
  const router = useRouter();
  const [id, setId] = useState("");
  const [busy, setBusy] = useState("");

  async function act(action, ekomxId) {
    setBusy(action);
    try {
      const r = await api("/api/admin/integrations/ekomx/orders", { method: "POST", body: { action, order: order.id, ekomxId } });
      toast.success(action === "push" ? `Sent to EkomX · order #${r.ekomxId}` : `${DONE[action]}${r.changed?.status ? " · status moved" : ""}`);
      setId("");
      router.refresh();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy("");
    }
  }

  return (
    <Card title="EkomX" icon={Network} actions={<Link href="/admin/ekomx?tab=orders" className="text-[11.5px] text-mute hover:text-bone">All EkomX orders</Link>}>
      {order.ekomxOrderId ? (
        <div className="space-y-2 text-[12.5px]">
          <div className="flex items-center justify-between gap-2">
            <span>EkomX order <span className="font-mono">#{order.ekomxOrderId}</span></span>
            <span className="text-mute">{order.ekomxStatus ? `${order.ekomxStatus}${CODES[order.ekomxStatus.toUpperCase()] ? ` · ${CODES[order.ekomxStatus.toUpperCase()]}` : ""}` : "Not booked yet"}</span>
          </div>
          {order.ekomxTrackingUrl && (
            <a href={order.ekomxTrackingUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-gold hover:underline">
              Tracking page <ExternalLink className="h-3 w-3" />
            </a>
          )}
          {order.ekomxSyncedAt && <div className="text-[11.5px] text-mute">Synced {fmtDate(order.ekomxSyncedAt, true)}</div>}
          {order.ekomxPushError && <p className="rounded-lg border border-danger/30 bg-danger/[.05] px-2.5 py-1.5 text-[12px] text-danger">{order.ekomxPushError}</p>}
          <div className="flex flex-wrap gap-1.5 pt-1">
            <button type="button" className="a-btn a-btn-sm" disabled={!!busy} onClick={() => act("link", order.ekomxOrderId)}>{busy === "link" ? <Spinner /> : <Link2 />} Refresh</button>
            {!/^cancel+ed$/i.test(order.ekomxStatus || "") && (
              <ConfirmButton className="a-btn a-btn-sm a-btn-ghost text-danger" title="Cancel this order on EkomX?" message="EkomX cancels the order if it has not been dispatched yet and releases the reserved stock. The store order is not changed." confirmLabel="Cancel on EkomX" onConfirm={() => act("cancel")}>
                <Ban /> Cancel on EkomX
              </ConfirmButton>
            )}
            <ConfirmButton className="a-btn a-btn-sm a-btn-ghost text-danger" title="Unlink from EkomX?" message="Sync stops for this order. Its status and tracking number stay as they are." confirmLabel="Unlink" onConfirm={() => act("unlink")}>
              <Unlink /> Unlink
            </ConfirmButton>
          </div>
        </div>
      ) : (
        <form method="post" className="space-y-2" onSubmit={(e) => { e.preventDefault(); if (/^\d+$/.test(id.trim())) act("link", Number(id.trim())); else toast.error("Enter the numeric EkomX order id"); }}>
          <p className="text-[12px] text-mute">Not on EkomX yet. Send it to EkomX for fulfilment, or link an EkomX order that already exists.</p>
          {order.ekomxPushError && (
            <p className="rounded-lg border border-danger/30 bg-danger/[.05] px-2.5 py-1.5 text-[12px] text-danger">
              Last attempt failed{order.ekomxPushAttempts ? ` (${order.ekomxPushAttempts}×)` : ""}: {order.ekomxPushError}
            </p>
          )}
          {!["CANCELLED", "RETURN_REQUESTED", "RETURNED"].includes(order.status) && (
            <ConfirmButton
              className="a-btn a-btn-sm a-btn-gold"
              title="Send this order to EkomX?"
              message="EkomX receives the customer name, phone, delivery address and the items by SKU. Sending again is safe — EkomX keeps one order per order number."
              confirmLabel="Send"
              onConfirm={() => act("push")}
            >
              {busy === "push" ? <Spinner /> : <Send />} Send to EkomX
            </ConfirmButton>
          )}
          <div className="flex gap-1.5">
            <input className="a-input w-full font-mono" inputMode="numeric" placeholder="EkomX order id" value={id} onChange={(e) => setId(e.target.value)} />
            <button className="a-btn a-btn-sm a-btn-gold" disabled={!!busy || !id.trim()}>{busy === "link" ? <Spinner /> : <Link2 />} Link</button>
          </div>
        </form>
      )}
    </Card>
  );
}
