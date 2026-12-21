import { redirect } from "next/navigation";
import { getCurrentUser, isAdminRole } from "@/lib/auth";
import { checkAuthorizeRequest, redirectWith } from "@/lib/oauth-request";

export const metadata = { title: "Connect an app" };

function Card({ children }) {
  return (
    <div className="adm grid min-h-screen place-items-center px-4 py-10">
      <div className="a-card w-full max-w-md p-7">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Mistora" className="mb-6 h-9 w-auto" />
        {children}
      </div>
    </div>
  );
}

export default async function AuthorizePage({ searchParams }) {
  const sp = await searchParams;
  const check = await checkAuthorizeRequest(sp);
  if (check.fatal) {
    return (
      <Card>
        <h1 className="text-lg font-semibold">Can&apos;t connect this app</h1>
        <p className="mt-2 text-[14px] text-mute">{check.fatal}</p>
      </Card>
    );
  }
  if (check.redirectError) redirect(redirectWith(check.params.redirect_uri, { ...check.redirectError, state: check.params.state }));

  const user = await getCurrentUser().catch(() => null);
  if (!user || !isAdminRole(user.role)) {
    const qs = new URLSearchParams(Object.entries(check.params).filter(([, v]) => v)).toString();
    redirect(`/admin/login?next=${encodeURIComponent(`/admin/oauth/authorize?${qs}`)}`);
  }

  const { client, params } = check;
  const host = (() => {
    try {
      return new URL(params.redirect_uri).host;
    } catch {
      return params.redirect_uri;
    }
  })();
  const can = [
    "See orders, customers, products, stock, reviews, messages and reports",
    "Update orders and push or cancel EkomX shipments",
    "Add and edit perfumes, prices, stock, brands, categories, collections, coupons and banners",
    user.role === "ADMIN" ? "Delete items and change store settings (you are an ADMIN)" : "Staff limits still apply (no deletes or settings)",
  ];
  return (
    <Card>
      <h1 className="text-lg font-semibold leading-snug">
        Allow <span className="text-gold">{client.name}</span> to manage your store?
      </h1>
      <p className="mt-1 text-[13px] text-mute">
        Signed in as {user.name} ({user.email}). The app returns to <b>{host}</b>.
      </p>
      <ul className="mt-5 space-y-2 text-[14px]">
        {can.map((c) => (
          <li key={c} className="flex gap-2">
            <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
            {c}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[12px] text-mute">It acts as you. You can disconnect it any time from Connectors in the admin panel.</p>
      <form method="post" action="/api/oauth/authorize" className="mt-6 flex gap-3">
        {Object.entries(params).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
        <button name="decision" value="deny" className="a-btn a-btn-ghost flex-1 justify-center">
          Deny
        </button>
        <button name="decision" value="allow" className="a-btn a-btn-gold flex-1 justify-center">
          Allow
        </button>
      </form>
    </Card>
  );
}
