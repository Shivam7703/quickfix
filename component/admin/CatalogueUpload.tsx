'use client';

import { useRef, useState } from 'react';
import { FiUpload } from 'react-icons/fi';

const MAX_MB = 40;

export default function CatalogueUpload() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ''; // wahi file dobara chunne par bhi onChange chale
    if (!file) return;

    if (file.size > MAX_MB * 1024 * 1024) {
      setMsg({ ok: false, text: `File is larger than ${MAX_MB} MB` });
      return;
    }
    if (!window.confirm(`Replace the current Catalogue.pdf with "${file.name}"? The old file will be deleted.`)) {
      return;
    }

    setBusy(true);
    setMsg(null);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await fetch('/api/catalogue', { method: 'POST', body: fd });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMsg({
          ok: false,
          text: d.error ?? (res.status === 413 ? 'File is too large for the server' : 'Upload failed'),
        });
      } else {
        setMsg({ ok: true, text: `Catalogue updated (${(d.size / 1024 / 1024).toFixed(1)} MB)` });
      }
    } catch {
      setMsg({ ok: false, text: 'Network error. Please try again.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        onChange={onPick}
        className="hidden"
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <FiUpload className="w-4 h-4" />
        <span>{busy ? 'Uploading...' : 'Upload Catalogue'}</span>
      </button>
      {msg && (
        <span className={`text-sm ${msg.ok ? 'text-emerald-600' : 'text-rose-600'}`}>{msg.text}</span>
      )}
    </div>
  );
}