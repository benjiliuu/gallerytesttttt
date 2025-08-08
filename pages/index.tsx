import React, { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Play, Volume2, VolumeX, Loader2, Link as LinkIcon } from "lucide-react";

export default function IGGallery() {
  const [rawInput, setRawInput] = useState<string>(
    `Name\tResults\tCPR\tVideo Link
American Psycho\t2\t0.2\thttps://www.instagram.com/p/DMBhlKcJHK4/#advertiser
Jake WOrk\t30\t0.12\thttps://www.instagram.com/p/DMBhlgJMmCN/#advertiser`
  );
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rows = useMemo(() => rawInput.split(/\r?\n/).filter(Boolean), [rawInput]);

  async function fetchItems() {
    setLoading(true);
    setError(null);
    try {
      const parsed = parseTable(rows);
      const res = await fetch("/api/resolve-instagram", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: parsed })
      });
      const data = await res.json();
      setItems(data);
    } catch (e: any) {
      setError(e?.message || "Failed to load items");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex items-center justify-between">
          <h1 className="text-2xl sm:text-3xl font-semibold">Instagram Video Gallery</h1>
          <a href="#" className="text-sm underline opacity-70 hover:opacity-100 flex items-center gap-1" onClick={(e) => e.preventDefault()}>
            <LinkIcon className="w-4 h-4" /> How this works
          </a>
        </header>
        <motion.div className="bg-white rounded-2xl shadow p-4 sm:p-6 grid gap-4" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <label className="text-sm font-medium">Paste data (TSV/CSV with headers: Name, Results, CPR, Video Link)</label>
          <textarea className="w-full rounded-xl border p-3 focus:outline-none min-h-[120px]" value={rawInput} onChange={(e) => setRawInput(e.target.value)} />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <button onClick={fetchItems} disabled={loading} className="px-4 py-2 rounded-xl bg-neutral-900 text-white disabled:opacity-50 flex items-center gap-2">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />} Load Data
            </button>
            <div className="text-sm opacity-70">{rows.length} line{rows.length === 1 ? "" : "s"}</div>
          </div>
          {error && <div className="text-sm text-red-600">{error}</div>}
        </motion.div>
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((m) => (
            <div key={m.id} className="bg-white rounded-2xl shadow overflow-hidden relative">
              <video src={m.video_url} poster={m.thumbnail_url} className="w-full h-full object-cover" muted playsInline loop />
              <div className="p-3 text-sm">
                <div className="font-medium">{m.label}</div>
                {m.stats && <div>{m.stats.results} results · CPR {m.stats.cpr}</div>}
              </div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}

function parseTable(lines: string[]) {
  const header = lines[0] || "";
  const delim = header.includes("\t") ? "\t" : ",";
  const cells = header.split(delim).map((s) => s.trim().toLowerCase());
  const idx = {
    name: cells.findIndex((c) => c === "name"),
    results: cells.findIndex((c) => c === "results"),
    cpr: cells.findIndex((c) => c === "cpr"),
    link: cells.findIndex((c) => c.includes("video") && c.includes("link"))
  };
  const body = lines.slice(1);
  return body.map((line) => {
    const parts = line.split(delim);
    return {
      name: parts[idx.name]?.trim(),
      results: parts[idx.results] ? Number(parts[idx.results]) : undefined,
      cpr: parts[idx.cpr] ? Number(parts[idx.cpr]) : undefined,
      link: parts[idx.link]?.trim()
    };
  });
}
