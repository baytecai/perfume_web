"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Bot, Link2, PlugZap, ShieldCheck, Unplug } from "lucide-react";
import { api } from "@/components/admin/fetcher";
import { Card, ConfirmButton, CopyButton, Empty, PageHeader, TimeAgo, fmtDate } from "@/components/admin/ui";

const STEPS = {
  Claude: [
    "Open claude.ai → Settings → Connectors (Team/Enterprise: an owner adds it under Admin settings → Connectors).",
    "Click “Add custom connector”, name it “Mistora Admin” and paste the URL above. Leave the advanced OAuth fields empty.",
    "Click Connect. This admin panel opens: sign in if asked and click Allow.",
    "In a chat, turn the connector on from the tools (+) menu and ask, e.g. “Show today's pending orders”.",
  ],
  ChatGPT: [
    "Open ChatGPT → Settings → Apps & Connectors → Advanced settings and switch on Developer mode.",
    "Go back to Apps & Connectors → Create. Name it “Mistora Admin”, paste the URL above, Authentication: OAuth.",
    "Tick “I trust this application” and Create. This admin panel opens: sign in if asked and click Allow.",
    "In a chat, pick Developer mode from the + menu, enable Mistora Admin, then ask, e.g. “Which perfumes are low on stock?”",
  ],
};

const EXAMPLES = [
  "Show today's pending orders and confirm the COD ones under ₹5,000",
  "Mark order #35 as shipped with Delhivery tracking 1234567890",
  "Which perfumes are out of stock? Set stock of SKU … to 10",
  "Put all Lattafa perfumes 10% off, rounded to 99",
  "Create a coupon DIWALI10: 10% off above ₹2,999 till 31 Oct",
  "Sales report for last month with top cities",
  "Approve all pending 4 and 5 star reviews",
  "Push order VRN-… to EkomX",
];

export default function ConnectorsManager({ mcpUrl, connections: initial }) {
  const [connections, setConnections] = useState(initial);
  const [tab, setTab] = useState("Claude");

  const revoke = async (id) => {
    try {
      await api(`/api/admin/mcp-connections?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      setConnections((c) => c.filter((x) => x.id !== id));
      toast.success("Disconnected");
    } catch (e) {
      toast.error(e.message || "Failed");
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="System"
        title="AI Connectors"
        description="Run the store from Claude or ChatGPT: orders, products, stock, prices, coupons, reviews, banners, reports and EkomX shipping. Each app signs in through this panel and acts with your permissions."
      />

      <Card title="Connector URL" icon={Link2}>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <code className="min-w-0 flex-1 truncate rounded-lg border border-line bg-ink-2 px-3 py-2 text-[13px]">{mcpUrl}</code>
          <CopyButton text={mcpUrl} label="Copy URL" className="a-btn a-btn-gold" />
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-[12px] text-mute">
          <ShieldCheck className="h-3.5 w-3.5" /> Secured with OAuth: nobody can use it without signing in to this admin panel and clicking Allow.
        </p>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card
          title="How to connect"
          icon={PlugZap}
          actions={
            <div className="flex gap-1">
              {Object.keys(STEPS).map((k) => (
                <button key={k} className={`a-btn a-btn-sm ${tab === k ? "a-btn-gold" : "a-btn-ghost"}`} onClick={() => setTab(k)}>
                  {k}
                </button>
              ))}
            </div>
          }
        >
          <ol className="list-decimal space-y-2 pl-5 text-[13px] leading-relaxed">
            {STEPS[tab].map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </Card>

        <Card title="Things you can ask" icon={Bot}>
          <ul className="space-y-1.5 text-[13px]">
            {EXAMPLES.map((e) => (
              <li key={e} className="rounded-md bg-ink-2 px-2.5 py-1.5">“{e}”</li>
            ))}
          </ul>
        </Card>
      </div>

      <Card title={`Connected apps (${connections.length})`} icon={Unplug}>
        {connections.length === 0 ? (
          <Empty icon={PlugZap} title="No apps connected yet">
            Add the URL above in Claude or ChatGPT.
          </Empty>
        ) : (
          <div className="divide-y divide-line">
            {connections.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <div className="text-[14px] font-medium">
                    {c.app} {c.host && <span className="text-[12px] font-normal text-mute">· {c.host}</span>}
                  </div>
                  <div className="text-[12px] text-mute">
                    {c.by} ({c.email}) · connected {fmtDate(c.createdAt)} · last used {c.lastUsedAt ? <TimeAgo date={c.lastUsedAt} /> : "never"}
                  </div>
                </div>
                <ConfirmButton
                  onConfirm={() => revoke(c.id)}
                  title="Disconnect this app?"
                  message="It loses access immediately. You can connect again any time."
                  confirmLabel="Disconnect"
                >
                  Disconnect
                </ConfirmButton>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
