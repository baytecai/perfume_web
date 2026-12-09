"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ExternalLink, Link2, Network, Unlink } from "lucide-react";
import { api } from "@/components/admin/fetcher";
import { Card, ConfirmButton, Spinner, fmtDate } from "@/components/admin/ui";

const CODES = { IT: "In transit", OFD: "Out for delivery", DL: "Delivered" };

/** Order detail → EkomX: shows the linked marketplace order and its tracking; link / refresh / unlink. */
export default function EkomxOrderCard({ order }) {
  const router = useRouter();
  const [id, setId] = useState("");
  const [busy, setBusy] = useState("");

  async function act(action, ekomxId) {
    setBusy(action);
    try {
      const r = await api("/api/admin/integrations/ekomx/orders", { method: "POST", body: { action, order: order.id, ekomxId } });
      toast.success(action === "unlink" ? "Unlinked from EkomX" : `EkomX tracking updated${r.changed?.status ? " · status moved" : ""}`);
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
            <span className="text-mute">{order.ekomxStatus ? `${order.ekomxStatus}${CODES[order.ekomxStatus] ? ` · ${CODES[order.ekomxStatus]}` : ""}` : "Not booked yet"}</span>
          </div>
          {order.ekomxTrackingUrl && (
            <a href={order.ekomxTrackingUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-gold hover:underline">
              Tracking page <ExternalLink className="h-3 w-3" />
            </a>
          )}
          {order.ekomxSyncedAt && <div className="text-[11.5px] text-mute">Synced {fmtDate(order.ekomxSyncedAt, true)}</div>}
          <div className="flex gap-1.5 pt-1">
            <button type="button" className="a-btn a-btn-sm" disabled={!!busy} onClick={() => act("link", order.ekomxOrderId)}>{busy === "link" ? <Spinner /> : <Link2 />} Refresh</button>
            <ConfirmButton className="a-btn a-btn-sm a-btn-ghost text-danger" title="Unlink from EkomX?" message="Sync stops for this order. Its status and tracking number stay as they are." confirmLabel="Unlink" onConfirm={() => act("unlink")}>
              <Unlink /> Unlink
            </ConfirmButton>
          </div>
        </div>
      ) : (
        <form method="post" className="space-y-2" onSubmit={(e) => { e.preventDefault(); if (/^\d+$/.test(id.trim())) act("link", Number(id.trim())); else toast.error("Enter the numeric EkomX order id"); }}>
          <p className="text-[12px] text-mute">Not linked. Orders are matched automatically on sync; or enter the EkomX order id to link it now.</p>
          <div className="flex gap-1.5">
            <input className="a-input w-full font-mono" inputMode="numeric" placeholder="EkomX order id" value={id} onChange={(e) => setId(e.target.value)} />
            <button className="a-btn a-btn-sm a-btn-gold" disabled={!!busy || !id.trim()}>{busy === "link" ? <Spinner /> : <Link2 />} Link</button>
          </div>
        </form>
      )}
    </Card>
  );
}
