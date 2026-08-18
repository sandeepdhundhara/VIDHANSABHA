import "./storage.js";
import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Plus, Search, X, Pencil, Trash2, FileQuestion, ShieldCheck, ChevronDown,
  AlertCircle, CheckCircle2, Clock, Loader2, Upload, Eye, RefreshCw, FileText, Download
} from "lucide-react";

const NAVY = "#16233F";
const MAROON = "#7A1F2B";
const GOLD = "#B8912F";
const PAPER = "#F6F3EC";
const MAX_FILE_BYTES = 3.5 * 1024 * 1024; // storage values are capped at 5MB; base64 inflates ~37%

const PRASHN_KEY = "vs-prashn-list";
const AASHWASAN_KEY = "vs-aashwasan-list";

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const emptyAttachments = () => ({ question: null, subordinate: null, final: null });

const emptyPrashn = () => ({
  id: uid(),
  sankhya: "",
  sadasya: "",
  satra: "",
  dinank: "",
  prakar: "अतारांकित",
  vishay: "",
  sthiti: "उत्तर लंबित",
  uttarDinank: "",
  vivaran: "",
  attachments: emptyAttachments(),
  updatedAt: new Date().toISOString(),
});

const emptyAashwasan = () => ({
  id: uid(),
  sankhya: "",
  sambandhitPrashn: "",
  satra: "",
  dinank: "",
  vishay: "",
  sthiti: "लंबित",
  poortiDinank: "",
  vivaran: "",
  attachments: emptyAttachments(),
  updatedAt: new Date().toISOString(),
});

const SLOT_DEFS = {
  prashn: [
    { key: "question", label: "विधानसभा से प्राप्त प्रश्न" },
    { key: "subordinate", label: "अधीनस्थ कार्यालय का उत्तर" },
    { key: "final", label: "विधानसभा को भेजा गया अंतिम उत्तर" },
  ],
  aashwasan: [
    { key: "question", label: "प्राप्त आश्वासन" },
    { key: "subordinate", label: "अधीनस्थ कार्यालय की पूर्ति रिपोर्ट" },
    { key: "final", label: "विधानसभा को भेजी गई अंतिम पूर्ति रिपोर्ट" },
  ],
};

function useSharedList(key) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await window.storage.get(key, true);
        if (!cancelled) {
          const raw = res && res.value ? JSON.parse(res.value) : [];
          setItems(raw.map((i) => ({ attachments: emptyAttachments(), ...i })));
          setLoading(false);
        }
      } catch (e) {
        if (!cancelled) { setItems([]); setLoading(false); }
      }
    })();
    return () => { cancelled = true; };
  }, [key]);

  const persist = async (next) => {
    setItems(next);
    setSaving(true);
    setError(false);
    try {
      const res = await window.storage.set(key, JSON.stringify(next), true);
      if (!res) setError(true);
    } catch (e) {
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  return { items, loading, error, saving, persist };
}

function formatSize(bytes) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function Badge({ text, tone }) {
  const tones = {
    pending: { bg: "#FBEAEA", fg: MAROON, icon: Clock },
    done: { bg: "#E8F0E7", fg: "#2F5D3A", icon: CheckCircle2 },
    partial: { bg: "#FBF3DF", fg: "#8A6A12", icon: AlertCircle },
  };
  const t = tones[tone] || tones.pending;
  const Icon = t.icon;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium" style={{ backgroundColor: t.bg, color: t.fg }}>
      <Icon size={12} strokeWidth={2.5} />
      {text}
    </span>
  );
}

function statusTone(sthiti) {
  if (sthiti === "उत्तर लंबित" || sthiti === "लंबित") return "pending";
  if (sthiti === "उत्तर प्रस्तुत" || sthiti === "पूर्ण") return "done";
  return "partial";
}

function Field({ label, children, full }) {
  return (
    <label className={`flex flex-col gap-1.5 ${full ? "sm:col-span-2" : ""}`}>
      <span className="text-xs font-semibold tracking-wide" style={{ color: NAVY, opacity: 0.75 }}>{label}</span>
      {children}
    </label>
  );
}

const inputCls = "w-full rounded-md border px-3 py-2 text-sm outline-none transition focus:ring-2";
const inputStyle = { borderColor: "#D8D2C2", backgroundColor: "#FFFFFF", color: "#1F1F1F" };

function PrashnForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState(initial);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave({ ...form, updatedAt: new Date().toISOString() }); }} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <Field label="प्रश्न संख्या"><input required className={inputCls} style={inputStyle} value={form.sankhya} onChange={set("sankhya")} placeholder="जैसे 1234" /></Field>
      <Field label="सत्र"><input className={inputCls} style={inputStyle} value={form.satra} onChange={set("satra")} placeholder="जैसे शीतकालीन सत्र 2026" /></Field>
      <Field label="माननीय सदस्य का नाम"><input required className={inputCls} style={inputStyle} value={form.sadasya} onChange={set("sadasya")} /></Field>
      <Field label="प्रकार">
        <select className={inputCls} style={inputStyle} value={form.prakar} onChange={set("prakar")}>
          <option>तारांकित</option><option>अतारांकित</option>
        </select>
      </Field>
      <Field label="प्रश्न दिनांक"><input type="date" className={inputCls} style={inputStyle} value={form.dinank} onChange={set("dinank")} /></Field>
      <Field label="स्थिति">
        <select className={inputCls} style={inputStyle} value={form.sthiti} onChange={set("sthiti")}>
          <option>उत्तर लंबित</option><option>उत्तर प्रस्तुत</option>
        </select>
      </Field>
      <Field label="विषय" full><textarea rows={2} required className={inputCls} style={inputStyle} value={form.vishay} onChange={set("vishay")} /></Field>
      <Field label="उत्तर प्रस्तुति दिनांक"><input type="date" className={inputCls} style={inputStyle} value={form.uttarDinank} onChange={set("uttarDinank")} /></Field>
      <Field label="टिप्पणी / विवरण" full><textarea rows={3} className={inputCls} style={inputStyle} value={form.vivaran} onChange={set("vivaran")} /></Field>
      <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} className="rounded-md px-4 py-2 text-sm font-medium" style={{ color: NAVY, border: "1px solid #D8D2C2" }}>रद्द करें</button>
        <button type="submit" className="rounded-md px-4 py-2 text-sm font-semibold text-white" style={{ backgroundColor: MAROON }}>सहेजें</button>
      </div>
    </form>
  );
}

function AashwasanForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState(initial);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave({ ...form, updatedAt: new Date().toISOString() }); }} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <Field label="आश्वासन संख्या"><input required className={inputCls} style={inputStyle} value={form.sankhya} onChange={set("sankhya")} /></Field>
      <Field label="संबंधित प्रश्न संख्या"><input className={inputCls} style={inputStyle} value={form.sambandhitPrashn} onChange={set("sambandhitPrashn")} /></Field>
      <Field label="सत्र"><input className={inputCls} style={inputStyle} value={form.satra} onChange={set("satra")} /></Field>
      <Field label="दिनांक"><input type="date" className={inputCls} style={inputStyle} value={form.dinank} onChange={set("dinank")} /></Field>
      <Field label="स्थिति">
        <select className={inputCls} style={inputStyle} value={form.sthiti} onChange={set("sthiti")}>
          <option>लंबित</option><option>आंशिक पूर्ण</option><option>पूर्ण</option>
        </select>
      </Field>
      <Field label="पूर्ति दिनांक"><input type="date" className={inputCls} style={inputStyle} value={form.poortiDinank} onChange={set("poortiDinank")} /></Field>
      <Field label="विषय" full><textarea rows={2} required className={inputCls} style={inputStyle} value={form.vishay} onChange={set("vishay")} /></Field>
      <Field label="टिप्पणी / विवरण" full><textarea rows={3} className={inputCls} style={inputStyle} value={form.vivaran} onChange={set("vivaran")} /></Field>
      <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} className="rounded-md px-4 py-2 text-sm font-medium" style={{ color: NAVY, border: "1px solid #D8D2C2" }}>रद्द करें</button>
        <button type="submit" className="rounded-md px-4 py-2 text-sm font-semibold text-white" style={{ backgroundColor: MAROON }}>सहेजें</button>
      </div>
    </form>
  );
}

function Modal({ title, onClose, children, wide }) {
  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 overflow-y-auto" style={{ backgroundColor: "rgba(22,35,63,0.55)" }}>
      <div className={`w-full ${wide ? "max-w-4xl" : "max-w-2xl"} rounded-lg shadow-xl my-8`} style={{ backgroundColor: PAPER }}>
        <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: "#D8D2C2" }}>
          <h3 className="font-semibold" style={{ color: NAVY }}>{title}</h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-black/5"><X size={18} color={NAVY} /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

function StatCard({ label, value, accent }) {
  return (
    <div className="rounded-lg px-4 py-3 flex-1 min-w-[120px]" style={{ backgroundColor: "#FFFFFF", border: "1px solid #E4DFD1" }}>
      <div className="text-2xl font-bold" style={{ color: accent || NAVY, fontFamily: "Georgia, 'Noto Serif', serif" }}>{value}</div>
      <div className="text-xs mt-0.5" style={{ color: NAVY, opacity: 0.7 }}>{label}</div>
    </div>
  );
}

// ---- Attachment slot: upload / view / replace / remove a single PDF against one item+slot ----
function AttachmentSlot({ storageKeyPrefix, itemId, slotKey, label, meta, onUpdate, onViewFile }) {
  const [busy, setBusy] = useState(false);
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const inputRef = useRef(null);
  const storageKey = `${storageKeyPrefix}-file:${itemId}:${slotKey}`;

  const handleFile = async (file) => {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      alert(`फ़ाइल का आकार ${formatSize(MAX_FILE_BYTES)} से कम होना चाहिए।`);
      return;
    }
    setBusy(true);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.onerror = () => reject(new Error("पढ़ने में त्रुटि"));
        r.readAsDataURL(file);
      });
      const record = { name: file.name, type: file.type, size: file.size, dataUrl, uploadedAt: new Date().toISOString() };
      const res = await window.storage.set(storageKey, JSON.stringify(record), true);
      if (!res) throw new Error("सहेजने में त्रुटि");
      onUpdate(slotKey, { name: file.name, size: file.size, uploadedAt: record.uploadedAt });
    } catch (e) {
      alert("अपलोड असफल रहा, कृपया पुनः प्रयास करें।");
    } finally {
      setBusy(false);
    }
  };

  const handleView = async () => {
    setBusy(true);
    try {
      const res = await window.storage.get(storageKey, true);
      if (res && res.value) onViewFile(JSON.parse(res.value));
      else alert("फ़ाइल नहीं मिली।");
    } catch (e) {
      alert("फ़ाइल लोड नहीं हो सकी।");
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async () => {
    setBusy(true);
    try {
      try { await window.storage.delete(storageKey, true); } catch (e) { /* already absent is fine */ }
      onUpdate(slotKey, null);
    } finally {
      setBusy(false);
      setConfirmingRemove(false);
    }
  };

  return (
    <div className="rounded-md p-3" style={{ border: "1px solid #E4DFD1", backgroundColor: "#FCFAF4" }}>
      <div className="text-xs font-semibold mb-2" style={{ color: NAVY }}>{label}</div>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,image/*"
        className="hidden"
        onChange={(e) => { handleFile(e.target.files[0]); e.target.value = ""; }}
      />
      {!meta ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current.click()}
          className="w-full flex flex-col items-center justify-center gap-1 py-4 rounded-md text-xs font-medium"
          style={{ border: "1px dashed #C9C1AA", color: NAVY, opacity: busy ? 0.5 : 1 }}
        >
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
          {busy ? "अपलोड हो रहा है…" : "PDF अपलोड करें"}
        </button>
      ) : (
        <div>
          <div className="flex items-center gap-2 text-xs mb-2" style={{ color: "#2D2D2D" }}>
            <FileText size={14} style={{ color: MAROON, flexShrink: 0 }} />
            <span className="truncate flex-1" title={meta.name}>{meta.name}</span>
          </div>
          <div className="text-[11px] mb-2" style={{ color: NAVY, opacity: 0.55 }}>
            {formatSize(meta.size)} {meta.uploadedAt && `· ${new Date(meta.uploadedAt).toLocaleDateString("hi-IN")}`}
          </div>
          <div className="flex gap-1.5 flex-wrap">
            <button type="button" disabled={busy} onClick={handleView} className="flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded" style={{ backgroundColor: NAVY, color: "#fff" }}>
              <Eye size={12} /> देखें
            </button>
            <button type="button" disabled={busy} onClick={() => inputRef.current.click()} className="flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded" style={{ border: "1px solid #D8D2C2", color: NAVY }}>
              <RefreshCw size={12} /> बदलें
            </button>
            {!confirmingRemove ? (
              <button type="button" disabled={busy} onClick={() => setConfirmingRemove(true)} className="flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded" style={{ border: "1px solid #E9C9C9", color: MAROON }}>
                <Trash2 size={12} /> हटाएं
              </button>
            ) : (
              <>
                <button type="button" disabled={busy} onClick={handleRemove} className="text-[11px] font-semibold px-2 py-1 rounded text-white" style={{ backgroundColor: MAROON }}>पक्का हटाएं</button>
                <button type="button" onClick={() => setConfirmingRemove(false)} className="text-[11px] px-2 py-1 rounded" style={{ color: NAVY }}>रद्द करें</button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function FileViewerModal({ file, onClose }) {
  if (!file) return null;
  const isImage = file.type && file.type.startsWith("image");
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name || "");
  return (
    <Modal title={file.name} onClose={onClose} wide>
      <div className="mb-3">
        {isPdf ? (
          <iframe title={file.name} src={file.dataUrl} className="w-full rounded-md" style={{ height: "70vh", border: "1px solid #D8D2C2" }} />
        ) : isImage ? (
          <img src={file.dataUrl} alt={file.name} className="w-full rounded-md" style={{ maxHeight: "70vh", objectFit: "contain", border: "1px solid #D8D2C2" }} />
        ) : (
          <div className="text-sm text-center py-10" style={{ color: NAVY }}>पूर्वावलोकन उपलब्ध नहीं है।</div>
        )}
      </div>
      <div className="flex justify-end">
        <a href={file.dataUrl} download={file.name} className="flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-md text-white" style={{ backgroundColor: MAROON }}>
          <Download size={14} /> डाउनलोड करें
        </a>
      </div>
    </Modal>
  );
}

export default function App() {
  const [tab, setTab] = useState("prashn");
  const prashnStore = useSharedList(PRASHN_KEY);
  const aashwasanStore = useSharedList(AASHWASAN_KEY);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("सभी");
  const [modal, setModal] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [viewingFile, setViewingFile] = useState(null);

  const store = tab === "prashn" ? prashnStore : aashwasanStore;
  const slots = SLOT_DEFS[tab];
  const statusOptions = tab === "prashn" ? ["सभी", "उत्तर लंबित", "उत्तर प्रस्तुत"] : ["सभी", "लंबित", "आंशिक पूर्ण", "पूर्ण"];

  const filtered = useMemo(() => {
    let list = store.items;
    if (filter !== "सभी") list = list.filter((i) => i.sthiti === filter);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((i) => Object.values(i).some((v) => typeof v === "string" && v.toLowerCase().includes(q)));
    }
    return [...list].sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  }, [store.items, filter, query]);

  const stats = useMemo(() => {
    const total = store.items.length;
    const pendingKey = tab === "prashn" ? "उत्तर लंबित" : "लंबित";
    const doneKey = tab === "prashn" ? "उत्तर प्रस्तुत" : "पूर्ण";
    return {
      total,
      pending: store.items.filter((i) => i.sthiti === pendingKey).length,
      done: store.items.filter((i) => i.sthiti === doneKey).length,
    };
  }, [store.items, tab]);

  const openNew = () => setModal({ mode: "new", data: tab === "prashn" ? emptyPrashn() : emptyAashwasan() });
  const openEdit = (item) => setModal({ mode: "edit", data: item });

  const handleSave = async (data) => {
    const exists = store.items.some((i) => i.id === data.id);
    const next = exists ? store.items.map((i) => (i.id === data.id ? { ...data, attachments: i.attachments } : i)) : [...store.items, data];
    await store.persist(next);
    setModal(null);
  };

  const handleDelete = async (id) => {
    const next = store.items.filter((i) => i.id !== id);
    await store.persist(next);
    setConfirmDelete(null);
  };

  const handleAttachmentUpdate = async (itemId, slotKey, meta) => {
    const next = store.items.map((i) => i.id === itemId ? { ...i, attachments: { ...i.attachments, [slotKey]: meta }, updatedAt: new Date().toISOString() } : i);
    await store.persist(next);
  };

  return (
    <div className="min-h-screen w-full" style={{ backgroundColor: PAPER, fontFamily: "'Noto Sans', system-ui, sans-serif" }}>
      <header style={{ backgroundColor: NAVY }} className="px-5 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between flex-wrap gap-3">
          <div>
            <div className="text-xs tracking-widest uppercase" style={{ color: GOLD }}>राजस्थान सरकार</div>
            <h1 className="text-lg sm:text-xl font-bold text-white" style={{ fontFamily: "Georgia, 'Noto Serif', serif" }}>
              विधानसभा प्रश्न एवं आश्वासन ट्रैकर
            </h1>
          </div>
          <div className="text-xs text-white/70 flex items-center gap-1.5">
            {store.saving ? (<><Loader2 size={13} className="animate-spin" /> सहेजा जा रहा है…</>)
              : store.error ? (<span style={{ color: "#F3B0B0" }}>सहेजने में त्रुटि — पुनः प्रयास करें</span>)
              : "सभी बदलाव व दस्तावेज़ स्वतः सहेजे जाते हैं · यह सभी उपयोगकर्ताओं को दिखेगा"}
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-5 pt-5">
        <div className="flex gap-2 mb-5">
          {[{ id: "prashn", label: "प्रश्न", icon: FileQuestion }, { id: "aashwasan", label: "आश्वासन", icon: ShieldCheck }].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button key={t.id} onClick={() => { setTab(t.id); setFilter("सभी"); setQuery(""); }}
                className="flex items-center gap-2 px-4 py-2 rounded-md text-sm font-semibold transition"
                style={{ backgroundColor: active ? MAROON : "#FFFFFF", color: active ? "#FFFFFF" : NAVY, border: `1px solid ${active ? MAROON : "#E4DFD1"}` }}>
                <Icon size={15} /> {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex gap-3 mb-5 flex-wrap">
          <StatCard label="कुल प्रविष्टियाँ" value={stats.total} />
          <StatCard label="लंबित" value={stats.pending} accent={MAROON} />
          <StatCard label={tab === "prashn" ? "उत्तर प्रस्तुत" : "पूर्ण"} value={stats.done} accent="#2F5D3A" />
        </div>

        <div className="flex flex-wrap gap-3 items-center justify-between mb-4">
          <div className="flex gap-2 flex-wrap items-center">
            <div className="relative">
              <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: NAVY, opacity: 0.5 }} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="खोजें…"
                className="pl-8 pr-3 py-2 rounded-md text-sm outline-none" style={{ border: "1px solid #D8D2C2", backgroundColor: "#FFFFFF", minWidth: 200 }} />
            </div>
            <div className="relative">
              <select value={filter} onChange={(e) => setFilter(e.target.value)}
                className="appearance-none pl-3 pr-8 py-2 rounded-md text-sm outline-none" style={{ border: "1px solid #D8D2C2", backgroundColor: "#FFFFFF", color: NAVY }}>
                {statusOptions.map((s) => <option key={s}>{s}</option>)}
              </select>
              <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: NAVY, opacity: 0.6 }} />
            </div>
          </div>
          <button onClick={openNew} className="flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-semibold text-white" style={{ backgroundColor: MAROON }}>
            <Plus size={16} /> {tab === "prashn" ? "नया प्रश्न" : "नया आश्वासन"}
          </button>
        </div>

        <div className="pb-10">
          {store.loading ? (
            <div className="text-center py-16" style={{ color: NAVY, opacity: 0.6 }}>लोड हो रहा है…</div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16 rounded-lg" style={{ border: "1px dashed #D8D2C2", color: NAVY, opacity: 0.6 }}>
              कोई प्रविष्टि नहीं मिली। "{tab === "prashn" ? "नया प्रश्न" : "नया आश्वासन"}" पर क्लिक करके जोड़ें।
            </div>
          ) : (
            <div className="grid gap-3">
              {filtered.map((item) => (
                <div key={item.id} className="rounded-lg p-4" style={{ backgroundColor: "#FFFFFF", border: "1px solid #E4DFD1" }}>
                  <div className="flex justify-between items-start gap-3 flex-wrap mb-3">
                    <div className="flex-1 min-w-[220px]">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-sm font-bold" style={{ color: NAVY }}># {item.sankhya || "—"}</span>
                        {item.satra && <span className="text-xs" style={{ color: NAVY, opacity: 0.6 }}>{item.satra}</span>}
                        <Badge text={item.sthiti} tone={statusTone(item.sthiti)} />
                        {tab === "prashn" && item.prakar && <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: "#EFEAD9", color: NAVY }}>{item.prakar}</span>}
                      </div>
                      <div className="text-sm" style={{ color: "#2D2D2D" }}>{item.vishay}</div>
                      {tab === "prashn" ? (
                        <div className="text-xs mt-1" style={{ color: NAVY, opacity: 0.65 }}>
                          माननीय सदस्य: {item.sadasya || "—"} {item.dinank && `· दिनांक: ${item.dinank}`}
                        </div>
                      ) : (
                        <div className="text-xs mt-1" style={{ color: NAVY, opacity: 0.65 }}>
                          {item.sambandhitPrashn && `संबंधित प्रश्न: ${item.sambandhitPrashn} · `}{item.dinank && `दिनांक: ${item.dinank}`}
                        </div>
                      )}
                      {item.vivaran && <div className="text-xs mt-2" style={{ color: "#2D2D2D", opacity: 0.75 }}>{item.vivaran}</div>}
                    </div>
                    <div className="flex gap-1.5">
                      <button onClick={() => openEdit(item)} className="p-2 rounded-md" style={{ border: "1px solid #E4DFD1" }}><Pencil size={14} color={NAVY} /></button>
                      <button onClick={() => setConfirmDelete(item)} className="p-2 rounded-md" style={{ border: "1px solid #E4DFD1" }}><Trash2 size={14} color={MAROON} /></button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3" style={{ borderTop: "1px dashed #E4DFD1" }}>
                    {slots.map((s) => (
                      <AttachmentSlot
                        key={s.key}
                        storageKeyPrefix={tab}
                        itemId={item.id}
                        slotKey={s.key}
                        label={s.label}
                        meta={item.attachments && item.attachments[s.key]}
                        onUpdate={(slotKey, meta) => handleAttachmentUpdate(item.id, slotKey, meta)}
                        onViewFile={setViewingFile}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {modal && (
        <Modal title={tab === "prashn" ? (modal.mode === "new" ? "नया प्रश्न जोड़ें" : "प्रश्न संपादित करें") : (modal.mode === "new" ? "नया आश्वासन जोड़ें" : "आश्वासन संपादित करें")} onClose={() => setModal(null)}>
          {tab === "prashn" ? <PrashnForm initial={modal.data} onSave={handleSave} onCancel={() => setModal(null)} /> : <AashwasanForm initial={modal.data} onSave={handleSave} onCancel={() => setModal(null)} />}
        </Modal>
      )}

      {confirmDelete && (
        <Modal title="प्रविष्टि हटाएं?" onClose={() => setConfirmDelete(null)}>
          <p className="text-sm mb-4" style={{ color: "#2D2D2D" }}>
            क्या आप वाकई "# {confirmDelete.sankhya}" व उससे जुड़े सभी दस्तावेज़ हटाना चाहते हैं? यह क्रिया वापस नहीं ली जा सकती।
          </p>
          <div className="flex justify-end gap-2">
            <button onClick={() => setConfirmDelete(null)} className="rounded-md px-4 py-2 text-sm font-medium" style={{ color: NAVY, border: "1px solid #D8D2C2" }}>रद्द करें</button>
            <button onClick={() => handleDelete(confirmDelete.id)} className="rounded-md px-4 py-2 text-sm font-semibold text-white" style={{ backgroundColor: MAROON }}>हटाएं</button>
          </div>
        </Modal>
      )}

      <FileViewerModal file={viewingFile} onClose={() => setViewingFile(null)} />
    </div>
  );
}
