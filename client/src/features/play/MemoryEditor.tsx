import { useState } from "react";
import type { MemoryEntry } from "../../../../shared/memoryAlbum";

/** Modifica esplicita e reversibile prima del salvataggio; non cambia tipo o data dell'evento. */
export function MemoryEditor({ entry, onSave }: { entry: MemoryEntry; onSave: (title: string, text: string) => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(entry.title);
  const [text, setText] = useState(entry.text);
  if (!open) return <button type="button" data-testid="edit-memory" onClick={() => { setTitle(entry.title); setText(entry.text); setOpen(true); }} className="min-h-11 px-2 text-xs font-bold text-[#70466d] underline">Modifica testo</button>;
  return <form data-testid="memory-edit-form" onSubmit={(event) => { event.preventDefault(); if (!title.trim() || !text.trim()) return; onSave(title, text); setOpen(false); }} className="mt-2 rounded-lg bg-white p-2 text-xs ring-1 ring-pink-200">
    <p>Modifichi solo le parole, non l'evento o la data.</p>
    <label className="mt-1 block font-bold">Titolo<input data-testid="memory-edit-title" required maxLength={80} value={title} onChange={(event) => setTitle(event.target.value)} className="mt-1 w-full rounded-lg border border-pink-200 p-2 font-normal" /></label>
    <label className="mt-1 block font-bold">Testo<textarea data-testid="memory-edit-text" required maxLength={180} value={text} onChange={(event) => setText(event.target.value)} className="mt-1 w-full rounded-lg border border-pink-200 p-2 font-normal" rows={2} /></label>
    <div className="flex gap-3"><button type="submit" data-testid="save-memory-edit" disabled={!title.trim() || !text.trim()} className="min-h-11 font-bold text-emerald-800 underline disabled:opacity-50">Salva</button><button type="button" onClick={() => setOpen(false)} className="min-h-11 font-bold underline">Annulla</button></div>
  </form>;
}
