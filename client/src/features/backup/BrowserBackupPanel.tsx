import { useRef, useState } from "react";
import { MAX_BACKUP_BYTES, parseBrowserBackup, readBrowserBackup, restoreBrowserBackup, type BrowserBackup } from "./browserBackup";

export function BrowserBackupPanel() {
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ backup: BrowserBackup; profiles: number } | null>(null);
  const [message, setMessage] = useState("");
  const exportBackup = () => {
    try {
      const json = JSON.stringify(readBrowserBackup(window.localStorage), null, 2);
      const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
      const link = document.createElement("a"); link.href = url; link.download = "nina-backup.json";
      document.body.appendChild(link); link.click(); link.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      setMessage("Copia preparata. Conservala in un posto privato.");
    } catch (error) { setMessage((error as Error).message || "Non riesco a creare la copia."); }
  };
  const selectFile = async (file?: File) => {
    setPending(null); setMessage("");
    if (!file) return;
    try {
      if (file.size > MAX_BACKUP_BYTES) throw new Error("Il file è troppo grande (massimo 10 MB).");
      setPending(parseBrowserBackup(await file.text()));
    } catch (error) { setMessage((error as Error).message || "File non valido."); }
    finally { if (input.current) input.current.value = ""; }
  };
  const restore = () => {
    if (!pending) return;
    try {
      restoreBrowserBackup(window.localStorage, pending.backup);
      try { window.sessionStorage.removeItem("nina-client-profile-id"); } catch { /* ricarica comunque */ }
      window.location.reload();
    } catch (error) { setPending(null); setMessage((error as Error).message || "Ripristino non riuscito."); }
  };
  return (
    <section data-testid="browser-backup" className="mt-4 rounded-2xl bg-emerald-50 p-3 ring-1 ring-emerald-200" aria-labelledby="backup-title">
      <h4 id="backup-title" className="font-display text-[15px] font-extrabold text-emerald-950">Copia dei progressi</h4>
      <p className="mt-1 text-xs leading-snug text-emerald-950">Scarica una copia di tutti i profili di questa demo, chat e ricordi compresi. Il file non è cifrato: tienilo privato. Impostazioni e consenso AI non sono inclusi.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" data-testid="backup-export" onClick={exportBackup} className="min-h-11 rounded-full bg-emerald-700 px-4 text-xs font-extrabold text-white">Scarica copia</button>
        <button type="button" data-testid="backup-choose" onClick={() => input.current?.click()} className="min-h-11 rounded-full bg-white px-4 text-xs font-extrabold text-emerald-900 ring-1 ring-emerald-300">Scegli copia da ripristinare</button>
        <input ref={input} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void selectFile(e.currentTarget.files?.[0])} />
      </div>
      {pending && <div className="mt-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-950 ring-1 ring-amber-300" data-testid="backup-confirm">
        <p><strong>Attenzione:</strong> il file contiene {pending.profiles} {pending.profiles === 1 ? "profilo" : "profili"}. Il ripristino sostituisce tutti i profili e i progressi della demo in questo browser e ricarica la pagina. Prima scarica una copia attuale e chiudi le altre schede del gioco.</p>
        <div className="mt-2 flex flex-wrap gap-2"><button type="button" onClick={restore} className="min-h-11 rounded-full bg-amber-800 px-4 font-extrabold text-white">Sì, sostituisci e ricarica</button><button type="button" onClick={() => setPending(null)} className="min-h-11 rounded-full bg-white px-4 font-bold">Annulla</button></div>
      </div>}
      {message && <p role="status" className="mt-2 text-xs font-semibold text-emerald-950">{message}</p>}
    </section>
  );
}
