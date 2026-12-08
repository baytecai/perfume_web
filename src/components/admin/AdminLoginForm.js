"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Eye, EyeOff, Lock } from "lucide-react";
import { toast } from "sonner";
import { api } from "./fetcher";
import { Spinner } from "./ui";

export default function AdminLoginForm({ next = "/admin", initialError = "" }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/api/auth-admin/login", { method: "POST", body: { email: email.trim(), password } });
      toast.success("Welcome back");
      // Full page load (not a client-side router transition): the new session cookie is guaranteed to be
      // sent, and there is no race with redirects on slow connections or older browsers.
      let target = next || "/admin";
      if (window.location.hostname.startsWith("admin.") && (target === "/admin" || target.startsWith("/admin/"))) {
        target = target.slice(6) || "/"; // admin.mistoraperfume.com serves /admin/* at clean paths
      }
      window.location.assign(target);
    } catch (err) {
      const msg = err.message || "Sign-in failed. Please try again.";
      setError(msg);
      toast.error(msg);
      setBusy(false);
    }
  };

  return (
    <div className="adm relative grid min-h-dvh place-items-center overflow-hidden px-4">
      {/* soft scent-aura backdrop */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-1/4 h-[420px] w-[420px] rounded-full bg-[#ff8a3d] opacity-[0.12] blur-3xl" />
        <div className="absolute -right-24 bottom-0 h-[480px] w-[480px] rounded-full bg-[#7c3aed] opacity-[0.12] blur-3xl" />
        <div className="absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 animate-spin-slow rounded-full border border-dashed border-[#d81b72]/15" />
      </div>
      <motion.form
        method="post"
        action="/api/auth-admin/login"
        onSubmit={submit}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="a-card relative w-full max-w-[400px] p-7 shadow-[0_30px_80px_-30px_rgba(17,24,39,.3)]"
      >
        <input type="hidden" name="next" value={next} />
        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-full border border-gold/40 bg-gold/10">
            <Lock className="h-4 w-4 text-gold" />
          </span>
          <div>
            <div className="eyebrow !text-[10px]">Restricted</div>
            <h1 className="font-display text-3xl leading-none">Mission control</h1>
          </div>
        </div>
        <label className="mb-3 block">
          <span className="a-label">Email</span>
          <input className="a-input !h-11" type="email" name="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
        </label>
        <label className="mb-2 block">
          <span className="a-label">Password</span>
          <span className="relative block">
            <input className="a-input !h-11 !pr-10" type={show ? "text" : "password"} name="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-mute hover:text-bone" aria-label={show ? "Hide password" : "Show password"}>
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </span>
        </label>
        {error && <p className="mb-2 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-[12.5px] text-danger" role="alert">{error}</p>}
        <button className="a-btn a-btn-gold mt-3 !h-11 w-full" disabled={busy}>
          {busy ? <Spinner /> : <>Sign in <ArrowRight /></>}
        </button>
        <p className="mt-4 text-center text-[11.5px] text-mute">Only ADMIN and STAFF accounts can sign in here.</p>
      </motion.form>
    </div>
  );
}
