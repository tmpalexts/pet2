import { useEffect, useRef, useState } from "react";
import type { PetId } from "../../../../shared/gameCatalog";
import { MEMORY_CARDS } from "../../../../shared/memoryAlbum";
import nina from "../../assets/frames/idle-0.webp";
import buddy from "../../assets/buddy/idle-0.webp";
import cookie from "../../assets/coniglio/idle-0.webp";
import room from "../../assets/stanza-nina-wide.webp";
import { postcardDetails } from "./postcardDetails";

const ART: Record<PetId, string> = { nina, buddy, cookie };

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Immagine non disponibile"));
    image.src = src;
  });
}

/** PNG creato interamente sul dispositivo: non contiene chat, nome della persona o date. */
export function MemoryPostcard({ pet, cardId, onClose }: { pet: PetId; cardId: string; onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const details = postcardDetails(pet, cardId, MEMORY_CARDS);

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    if (!details) { setStatus("error"); return; }
    Promise.all([loadImage(room), loadImage(ART[pet])]).then(([background, character]) => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (cancelled || !canvas || !ctx) { if (!cancelled) setStatus("error"); return; }
      ctx.fillStyle = "#fff9f5"; ctx.fillRect(0, 0, 900, 1100);
      ctx.save(); ctx.beginPath(); ctx.rect(45, 45, 810, 690); ctx.clip();
      const scale = Math.max(810 / background.width, 690 / background.height);
      ctx.drawImage(background, 450 - background.width * scale / 2, 390 - background.height * scale / 2, background.width * scale, background.height * scale);
      ctx.fillStyle = "rgba(255,246,239,.12)"; ctx.fillRect(45, 45, 810, 690);
      const petScale = Math.min(480 / character.width, 480 / character.height);
      ctx.drawImage(character, 450 - character.width * petScale / 2, 690 - character.height * petScale, character.width * petScale, character.height * petScale);
      ctx.restore();
      ctx.textAlign = "center"; ctx.fillStyle = "#a62f6a"; ctx.font = "bold 25px sans-serif";
      ctx.fillText("UN PICCOLO MOMENTO INSIEME", 450, 810, 770);
      ctx.fillStyle = "#4c2940"; ctx.font = "bold 53px sans-serif";
      ctx.fillText(details.title, 450, 891, 770);
      ctx.fillStyle = "#856577"; ctx.font = "30px sans-serif";
      ctx.fillText(`Un ricordo con ${details.characterName}`, 450, 962, 770);
      ctx.fillStyle = "#c37e9f"; ctx.font = "26px sans-serif";
      ctx.fillText("Nina · Buddy · Cookie", 450, 1040, 770);
      setStatus("ready");
    }).catch(() => { if (!cancelled) setStatus("error"); });
    return () => { cancelled = true; };
  }, [pet, cardId]);

  const download = () => {
    const canvas = canvasRef.current;
    if (!canvas || status !== "ready") return;
    try { canvas.toBlob((blob) => {
      if (!blob) { setStatus("error"); return; }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url; link.download = "un-piccolo-ricordo.png";
      document.body.appendChild(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    }, "image/png"); } catch { setStatus("error"); }
  };

  return (
    <div data-testid="postcard-preview" className="mt-2 rounded-xl bg-white p-3 ring-2 ring-pink-200">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-extrabold text-[#5a2b47]">La tua cartolina</h4>
        <button type="button" onClick={onClose} aria-label="Chiudi anteprima cartolina" className="min-h-11 min-w-11 rounded-full bg-pink-50 text-xl text-[#6b2f50]">×</button>
      </div>
      <p className="mb-2 text-xs leading-snug text-[#7a5b6d]">Creata sul tuo dispositivo, senza chat, nome personale o data. Scegli tu se condividerla dopo averla salvata.</p>
      <canvas ref={canvasRef} width={900} height={1100} aria-label="Anteprima della cartolina" className={`mx-auto w-full max-w-[270px] rounded-lg ${status === "ready" ? "" : "hidden"}`} />
      {status === "loading" && <p role="status" className="text-xs text-[#7a5b6d]">Preparo la cartolina…</p>}
      {status === "error" && <p role="alert" className="text-xs text-red-700">Non riesco a creare la cartolina. Chiudi e riprova.</p>}
      <button type="button" data-testid="download-postcard" onClick={download} disabled={status !== "ready"} className="mt-2 min-h-11 w-full rounded-full bg-pink-700 px-4 text-sm font-extrabold text-white disabled:opacity-50">Salva immagine PNG</button>
    </div>
  );
}
