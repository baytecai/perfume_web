"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, ImagePlus, PenLine, Play, Square, Wand2, XCircle } from "lucide-react";
import { api } from "@/components/admin/fetcher";
import { Card, Empty, Field, PageHeader, Pill, ProductStatusPill, Spinner } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

const STYLE_LABEL = { mannequin: "Draped on mannequin", model: "Worn by a model", folded: "Folded flat-lay", bottle: "Studio bottle shot", lifestyle: "Lifestyle scene", minimal: "Clean catalogue shot" };
const FILTERS = [
  ["noreal", "No real photo"],
  ["noimage", "No image at all"],
  ["nocopy", "Missing description / SEO"],
  ["all", "All products"],
];

/**
 * Admin → AI Images: generate product illustrations (and missing copy) for many products at once.
 * Runs one product per request in the browser so progress is visible and a failure skips only that product.
 */
export default function BulkImageStudio({ products, models, defaultModel, styles, aiReady, isAdmin }) {
  const router = useRouter();
  const [filter, setFilter] = useState("noreal");
  const [cat, setCat] = useState("");
  const [sel, setSel] = useState(() => new Set());
  const [model, setModel] = useState(defaultModel);
  const [style, setStyle] = useState(styles[0]);
  const [mode, setMode] = useState("cover");
  const [what, setWhat] = useState({ image: true, copy: true });
  const [status, setStatus] = useState({}); // id → { state: "run"|"ok"|"err", msg, cover }
  const [running, setRunning] = useState(false);
  const stop = useRef(false);
  const [preview, setPreview] = useState(null); // { id, prompt }

  const cats = useMemo(() => [...new Map(products.map((p) => [p.category || "", p.categoryName])).entries()].sort((a, b) => String(a[1]).localeCompare(String(b[1]))), [products]);
  const list = products.filter((p) => {
    if (cat && (p.category || "") !== cat) return false;
    if (filter === "noreal") return p.realPhotos === 0;
    if (filter === "noimage") return p.imageCount === 0;
    if (filter === "nocopy") return !p.hasCopy;
    return true;
  });
  const allOn = list.length > 0 && list.every((p) => sel.has(p.id));
  const toggleAll = () => setSel((s) => { const n = new Set(s); list.forEach((p) => (allOn ? n.delete(p.id) : n.add(p.id))); return n; });
  const toggle = (id) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  async function run() {
    const ids = list.filter((p) => sel.has(p.id)).map((p) => p.id);
    if (!ids.length) return toast.error("Select at least one product");
    if (!what.image && !what.copy) return toast.error("Choose images and/or copy");
    stop.current = false;
    setRunning(true);
    let okN = 0;
    let errN = 0;
    for (const id of ids) {
      if (stop.current) break;
      setStatus((s) => ({ ...s, [id]: { state: "run" } }));
      const msgs = [];
      let cover = null;
      let failed = false;
      if (what.image) {
        try {
          const r = await api("/api/admin/ai/product-image", { method: "POST", body: { id, model, style, mode, prompt: preview?.id === id ? preview.prompt : undefined } });
          cover = r.image.url;
          msgs.push("image ✓");
        } catch (e) {
          failed = true;
          msgs.push(e.message);
        }
      }
      if (what.copy && !stop.current) {
        try {
          await api("/api/admin/ai/product-content", { method: "POST", body: { id } });
          msgs.push("copy ✓");
        } catch (e) {
          failed = true;
          msgs.push(`copy: ${e.message}`);
        }
      }
      failed ? errN++ : okN++;
      setStatus((s) => ({ ...s, [id]: { state: failed ? "err" : "ok", msg: msgs.join(" · "), cover } }));
    }
    setRunning(false);
    toast[errN ? "warning" : "success"](`${okN} done${errN ? `, ${errN} with errors` : ""}${stop.current ? " (stopped)" : ""}`);
    router.refresh();
  }

  async function showPrompt(id) {
    try {
      const r = await api(`/api/admin/ai/product-image?id=${id}&style=${style}`);
      setPreview({ id, prompt: r.prompt });
    } catch (e) {
      toast.error(e.message);
    }
  }

  const selected = list.filter((p) => sel.has(p.id)).length;

  return (
    <>
      <PageHeader
        eyebrow="Catalog"
        title="AI Images"
        description="Generate product illustrations and missing descriptions in bulk. AI images are marked on the product page as “for illustration”; replace them with real photos whenever you have them."
      />
      {!aiReady && (
        <p className="mb-4 rounded-lg border border-gold/30 bg-gold/[.06] px-4 py-3 text-[12.5px]">
          Add the NVIDIA API key in <Link href="/admin/settings?tab=ai" className="underline">Settings → AI</Link> first. The same key powers images and copy.
        </p>
      )}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
        <Card title={`Products (${list.length})`} icon={ImagePlus} bodyClass="!p-0"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <select className="a-input h-8 text-[12px]" value={filter} onChange={(e) => setFilter(e.target.value)}>
                {FILTERS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
              <select className="a-input h-8 text-[12px]" value={cat} onChange={(e) => setCat(e.target.value)}>
                <option value="">All categories</option>
                {cats.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
          }
        >
          {!list.length ? (
            <Empty icon={ImagePlus} title="Nothing to do here">Every product in this view already has what this filter looks for.</Empty>
          ) : (
            <div className="a-table-wrap">
              <table className="a-table">
                <thead>
                  <tr>
                    <th className="w-8"><input type="checkbox" className="a-check" checked={allOn} onChange={toggleAll} aria-label="Select all" /></th>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Images</th>
                    <th>Copy</th>
                    <th>Result</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((p) => {
                    const st = status[p.id];
                    const cover = st?.cover || p.cover;
                    return (
                      <tr key={p.id}>
                        <td><input type="checkbox" className="a-check" checked={sel.has(p.id)} onChange={() => toggle(p.id)} aria-label={`Select ${p.name}`} /></td>
                        <td>
                          <div className="flex items-center gap-2.5">
                            <div className="relative h-12 w-10 flex-none overflow-hidden rounded bg-ink-3">
                              {cover && <Image src={cover} alt="" fill sizes="40px" className="object-cover" />}
                            </div>
                            <div className="min-w-0">
                              <Link href={`/admin/products/${p.id}`} className="block truncate hover:underline">{p.name}</Link>
                              <span className="flex items-center gap-1.5 text-[11px] text-mute"><span className="font-mono">{p.sku}</span><ProductStatusPill status={p.status} /></span>
                            </div>
                          </div>
                        </td>
                        <td className="text-mute">{p.categoryName}</td>
                        <td className="whitespace-nowrap text-[12px]">
                          {p.realPhotos > 0 && <Pill tone="lume" dot={false}>{p.realPhotos} photo</Pill>} {p.aiPhotos > 0 && <Pill tone="gold" dot={false}>{p.aiPhotos} AI</Pill>}
                          {p.imageCount === 0 && <span className="text-mute">none</span>}
                          <button type="button" className="ml-1 text-[11px] text-mute underline-offset-2 hover:underline" onClick={() => showPrompt(p.id)}>prompt</button>
                        </td>
                        <td>{p.hasCopy ? <CheckCircle2 className="h-4 w-4 text-lume" /> : <span className="text-[12px] text-mute">missing</span>}</td>
                        <td className="max-w-[220px] text-[12px]">
                          {st?.state === "run" && <span className="flex items-center gap-1.5 text-mute"><Spinner /> working…</span>}
                          {st?.state === "ok" && <span className="flex items-center gap-1.5 text-lume"><CheckCircle2 className="h-3.5 w-3.5" /> {st.msg}</span>}
                          {st?.state === "err" && <span className="flex items-start gap-1.5 text-danger"><XCircle className="mt-0.5 h-3.5 w-3.5 flex-none" /> {st.msg}</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <Card title="Generate" icon={Wand2}>
            <fieldset disabled={running || !isAdmin} className="space-y-4">
              <div className="flex flex-col gap-2 text-[13px]">
                <label className="flex items-center gap-2"><input type="checkbox" className="a-check" checked={what.image} onChange={(e) => setWhat((w) => ({ ...w, image: e.target.checked }))} /> <ImagePlus className="h-4 w-4 text-gold" /> AI image</label>
                <label className="flex items-center gap-2"><input type="checkbox" className="a-check" checked={what.copy} onChange={(e) => setWhat((w) => ({ ...w, copy: e.target.checked }))} /> <PenLine className="h-4 w-4 text-gold" /> Missing description, highlights &amp; SEO</label>
              </div>
              {what.image && (
                <>
                  <Field label="Image model">
                    <select className="a-input w-full" value={model} onChange={(e) => setModel(e.target.value)}>
                      {models.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                    </select>
                  </Field>
                  <Field label="Style">
                    <select className="a-input w-full" value={style} onChange={(e) => setStyle(e.target.value)}>
                      {styles.map((s) => <option key={s} value={s}>{STYLE_LABEL[s] || s}</option>)}
                    </select>
                  </Field>
                  <Field label="Where the image goes">
                    <select className="a-input w-full" value={mode} onChange={(e) => setMode(e.target.value)}>
                      <option value="cover">Make it the cover (keep other images)</option>
                      <option value="add">Add after existing images</option>
                      <option value="replace">Replace all existing images</option>
                    </select>
                  </Field>
                </>
              )}
            </fieldset>
            <div className="mt-4 flex gap-2">
              {running ? (
                <button type="button" className="a-btn a-btn-sm" onClick={() => { stop.current = true; }}><Square /> Stop after current</button>
              ) : (
                <button type="button" className="a-btn a-btn-gold w-full" disabled={!selected || !aiReady || !isAdmin} onClick={run}><Play /> Run for {selected} product{selected === 1 ? "" : "s"}</button>
              )}
            </div>
            <p className="mt-3 text-[11.5px] text-mute">About 10–40 seconds per image. Keep this tab open while it runs. Products stay in their current status; publish them from Products when you are happy.</p>
          </Card>

          {preview && (
            <Card title="Prompt" icon={PenLine} actions={<button type="button" className="text-[11.5px] text-mute hover:text-bone" onClick={() => setPreview(null)}>Close</button>}>
              <p className="mb-2 text-[11.5px] text-mute">For {products.find((p) => p.id === preview.id)?.name}. Edits apply to this product on the next run.</p>
              <textarea className={cn("a-input min-h-[180px] w-full text-[12px]")} value={preview.prompt} onChange={(e) => setPreview((p) => ({ ...p, prompt: e.target.value }))} />
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
