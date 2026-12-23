import { useId } from "react";

/**
 * Illustrazioni vettoriali degli oggetti interattivi della scena (ciotola, giocattoli,
 * particelle di cibo/affetto/sonno e cielo della nanna).
 * Tutti gli id dei gradienti sono univoci grazie a useId, così più copie sullo schermo
 * non vanno mai in conflitto fra loro.
 */

type PetKind = "nina" | "buddy" | "cookie";

export type ParticleArtKind =
  | "heart" | "fish" | "yarn" | "star" | "bone" | "ball"
  | "carrot" | "anger" | "tear" | "sweat" | "sparkle" | "zzz";

/* ------------------------------------------------------------------ */
/* CIOTOLA — ceramica morbida con zampina, fondo gommato, cibo per specie */
/* viewBox 112x78: il fondo della ciotola tocca il pavimento a y = 72, centro x = 56 */
/* ------------------------------------------------------------------ */
export function FoodBowlIllustration({ character }: { character: PetKind }) {
  const u = `fb${useId().replace(/:/g, "")}`;
  return (
    <div className="bowl-drop pointer-events-none h-full w-full select-none" aria-hidden="true">
      <svg width="100%" height="100%" viewBox="0 0 112 78" fill="none" className="overflow-visible">
        <defs>
          <linearGradient id={`${u}-body`} x1="14" y1="46" x2="98" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#b83b5e" />
            <stop offset="0.24" stopColor="#ea6488" />
            <stop offset="0.42" stopColor="#fa93ae" />
            <stop offset="0.64" stopColor="#ef7092" />
            <stop offset="1" stopColor="#b63a5d" />
          </linearGradient>
          <linearGradient id={`${u}-rim`} x1="56" y1="13" x2="56" y2="37" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#fffdfc" />
            <stop offset="0.55" stopColor="#fde8ee" />
            <stop offset="1" stopColor="#f5c6d5" />
          </linearGradient>
          <radialGradient id={`${u}-well`} cx="0.5" cy="0.35" r="0.7">
            <stop offset="0" stopColor="#f7b1c4" />
            <stop offset="1" stopColor="#b94668" />
          </radialGradient>
          <radialGradient id={`${u}-shadow`} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#4a221d" stopOpacity="0.3" />
            <stop offset="0.65" stopColor="#4a221d" stopOpacity="0.14" />
            <stop offset="1" stopColor="#4a221d" stopOpacity="0" />
          </radialGradient>
          {character === "cookie" && (
            <>
              <linearGradient id={`${u}-carrot`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#fdba74" />
                <stop offset="0.55" stopColor="#fb923c" />
                <stop offset="1" stopColor="#ea580c" />
              </linearGradient>
              <linearGradient id={`${u}-leaf`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#86efac" />
                <stop offset="1" stopColor="#22c55e" />
              </linearGradient>
            </>
          )}
          {character === "buddy" && (
            <>
              <linearGradient id={`${u}-kib`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#fbbf24" />
                <stop offset="0.5" stopColor="#d97706" />
                <stop offset="1" stopColor="#92400e" />
              </linearGradient>
              <linearGradient id={`${u}-bis`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#fffbeb" />
                <stop offset="0.6" stopColor="#fde68a" />
                <stop offset="1" stopColor="#d9a441" />
              </linearGradient>
            </>
          )}
          {character === "nina" && (
            <>
              <linearGradient id={`${u}-fish`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#e0f2fe" />
                <stop offset="0.45" stopColor="#7dd3fc" />
                <stop offset="1" stopColor="#0284c7" />
              </linearGradient>
              <linearGradient id={`${u}-sal`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#fda4af" />
                <stop offset="1" stopColor="#f43f5e" />
              </linearGradient>
            </>
          )}
        </defs>

        {/* Ombra morbida sul pavimento */}
        <ellipse cx="56" cy="71" rx="48" ry="7.5" fill={`url(#${u}-shadow)`} />

        {/* Base gommata antiscivolo */}
        <ellipse cx="56" cy="68.5" rx="28" ry="4.4" fill="#5b2538" />
        <ellipse cx="56" cy="67.2" rx="27" ry="3.6" fill="#7c3450" />

        {/* Corpo esterno della ciotola */}
        <path
          d="M 14 24 C 15 46 25 66 56 66 C 87 66 97 46 98 24 Z"
          fill={`url(#${u}-body)`}
        />
        {/* Lucentezza ceramica sinistra */}
        <path d="M 23 31 C 24.5 44 30 55 39 59" stroke="#ffffff" strokeOpacity="0.42" strokeWidth="5.5" strokeLinecap="round" />
        <path d="M 26 34 C 27 42 30 48 34 52" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="2" strokeLinecap="round" />

        {/* Orlo esterno bianco-panna e interno concavo */}
        <ellipse cx="56" cy="24" rx="43" ry="11.5" fill={`url(#${u}-rim)`} />
        <ellipse cx="56" cy="24.5" rx="37" ry="8.4" fill={`url(#${u}-well)`} />

        {/* Cibo dentro la ciotola: si muove appena quando il pet sgranocchia */}
        <g className="bowl-nibble" style={{ transformOrigin: "56px 26px" }}>
          {character === "cookie" && (
            <>
              {/* Letto di fieno profumato */}
              <ellipse cx="56" cy="26" rx="33" ry="7" fill="#c99b3b" />
              {[
                "M28 25 Q 44 20 70 25", "M34 29 Q 55 23 82 27", "M30 23 Q 52 28 78 21",
                "M42 29 Q 62 20 86 24", "M24 27 Q 40 31 64 26", "M38 22 Q 60 27 76 23",
                "M46 30 Q 56 22 68 28",
              ].map((d, i) => (
                <path key={i} d={d} stroke={i % 2 ? "#f5d77b" : "#e7bd54"} strokeWidth="1.6" strokeLinecap="round" />
              ))}
              {/* Spicchi di carota freschi */}
              {[
                { x: 39, y: 23, r: -24 },
                { x: 53, y: 26, r: 14 },
                { x: 68, y: 23, r: -10 },
                { x: 59, y: 21, r: 34 },
                { x: 74, y: 27, r: 28 },
              ].map((p, i) => (
                <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.r})`}>
                  <path d="M-8 0 Q -9 -4 -4 -4.5 L 7 -3 Q 11 -1 8 2.5 L -4 4 Q -8 4 -8 0 Z" fill={`url(#${u}-carrot)`} stroke="#c2410c" strokeWidth="0.9" />
                  <path d="M-3 -2.5 L 3 -2" stroke="#ffedd5" strokeOpacity="0.8" strokeWidth="1.2" strokeLinecap="round" />
                </g>
              ))}
              {/* Foglioline verdi fresche */}
              <path d="M42 21 C36 15 35 11 38 11 C41 12 44 16 44 21 Z" fill={`url(#${u}-leaf)`} />
              <path d="M44 21 C44 14 48 10 51 11 C52 14 48 19 46 21 Z" fill={`url(#${u}-leaf)`} />
              <path d="M69 21 C70 14 75 12 78 14 C78 17 73 20 70 22 Z" fill={`url(#${u}-leaf)`} />
            </>
          )}

          {character === "buddy" && (
            <>
              <ellipse cx="56" cy="26" rx="32" ry="6.8" fill="#8a4b17" />
              {[
                [30, 25, 7, 4.8, -18], [42, 22, 7.5, 5, 12], [54, 27, 7.5, 5, -8],
                [67, 24, 7.5, 5, 20], [80, 26, 6.8, 4.6, -15], [36, 28, 6.8, 4.5, 8],
                [47, 28, 7, 4.6, -20], [62, 28, 7, 4.6, 10], [75, 22, 6.4, 4.4, -6],
                [26, 23, 5.8, 4.2, 15], [60, 22, 6.5, 4.5, -12],
              ].map(([x, y, rx, ry, r], i) => (
                <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
                  <ellipse cx="0" cy="0.8" rx={rx} ry={ry} fill="#5b2a0c" opacity="0.35" />
                  <ellipse cx="0" cy="0" rx={rx} ry={ry} fill={`url(#${u}-kib)`} stroke="#78350f" strokeWidth="0.8" />
                  <ellipse cx={-rx * 0.25} cy={-ry * 0.35} rx={rx * 0.4} ry={ry * 0.3} fill="#fde68a" opacity="0.6" />
                </g>
              ))}
              {/* Biscotto a forma di osso in evidenza */}
              <g transform="translate(56 22) rotate(-12) scale(1.45)">
                <path
                  d="M -4 -2 C -5.5 -4.6 -9 -3 -7.4 -0.6 C -8.6 1.4 -5.4 3.8 -3.8 1.8 L 3.8 1.8 C 5.4 3.8 8.6 1.4 7.4 -0.6 C 9 -3 5.5 -4.6 4 -2 Z"
                  fill={`url(#${u}-bis)`}
                  stroke="#b45309"
                  strokeWidth="1"
                  strokeLinejoin="round"
                />
                <circle cx="-1.4" cy="-0.2" r="0.55" fill="#d97706" opacity="0.7" />
                <circle cx="1.4" cy="0.3" r="0.55" fill="#d97706" opacity="0.7" />
              </g>
            </>
          )}

          {character === "nina" && (
            <>
              <ellipse cx="56" cy="26.5" rx="32" ry="6.5" fill="#d97b58" />
              {[
                [33, 25, -15], [45, 28, 12], [60, 28, -8], [72, 26, 18], [63, 23, 22], [40, 22, -22],
              ].map(([x, y, r], i) => (
                <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
                  <path d="M-6 0 C -4 -4 3 -4 6 0 C 3 4 -4 4 -6 0 Z" fill={`url(#${u}-sal)`} stroke="#be123c" strokeWidth="0.8" />
                  <path d="M-3 -1.5 Q 0 -2.5 3 -1.2" stroke="#ffe4e6" strokeWidth="1" strokeLinecap="round" fill="none" />
                </g>
              ))}
              {/* Pescezzurro carino appena sopra il cibo */}
              <g transform="translate(56 21) rotate(-8)">
                <path d="M 11 0 L 20 -6 C 18.5 -2 18.5 2 20 6 Z" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.1" strokeLinejoin="round" />
                <path d="M -14 0 C -9 -7.5 5 -7.5 13 0 C 5 7.5 -9 7.5 -14 0 Z" fill={`url(#${u}-fish)`} stroke="#0369a1" strokeWidth="1.2" />
                <path d="M -3 -4.8 C 1 -7 6 -5.5 8 -3.6" stroke="#e0f2fe" strokeWidth="1.6" strokeLinecap="round" fill="none" />
                <circle cx="-8.5" cy="-1.2" r="1.5" fill="#0f172a" />
                <circle cx="-9" cy="-1.7" r="0.5" fill="#ffffff" />
              </g>
            </>
          )}
        </g>

        {/* Spessore dell'orlo anteriore sopra il cibo */}
        <path
          d="M 13 24 C 13 31.5 32.2 37.5 56 37.5 C 79.8 37.5 99 31.5 99 24 C 98 29.8 79.5 34 56 34 C 32.5 34 14 29.8 13 24 Z"
          fill={`url(#${u}-rim)`}
        />
        <path
          d="M 13.2 24 C 13.2 31.3 32.2 37.2 56 37.2 C 79.8 37.2 98.8 31.3 98.8 24"
          stroke="#ffffff" strokeOpacity="0.75" strokeWidth="1.6" strokeLinecap="round" fill="none"
        />

        {/* Zampina pittata sul davanti della ciotola */}
        <g transform="translate(56 52)" fill="#fff1f5" opacity="0.95">
          <ellipse cx="0" cy="2.6" rx="5.2" ry="4.2" />
          <circle cx="-6.4" cy="-2.4" r="2.1" />
          <circle cx="-2.2" cy="-5.4" r="2.2" />
          <circle cx="2.2" cy="-5.4" r="2.2" />
          <circle cx="6.4" cy="-2.4" r="2.1" />
        </g>

        {/* Soffice profumino che sale (vapore/aroma) */}
        {[
          { x: 42, d: "0s" },
          { x: 56, d: "0.7s" },
          { x: 70, d: "1.35s" },
        ].map((s, i) => (
          <path
            key={i}
            className="bowl-aroma"
            style={{ animationDelay: s.d }}
            d={`M ${s.x} 16 C ${s.x - 4} 11 ${s.x + 4} 7 ${s.x} 2`}
            stroke="#ffffff"
            strokeOpacity="0.85"
            strokeWidth="2.3"
            strokeLinecap="round"
            fill="none"
          />
        ))}
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* GIOCATTOLI — senza più rotellina bianca da bottone!                     */
/* viewBox 96x96: contatto a terra a y = 82 (x = 48); centro rotazione (48,59) */
/* ------------------------------------------------------------------ */
export type ToyVariant = "default" | "special";

export function ToyPropIllustration({ character, variant = "default" }: { character: PetKind; variant?: ToyVariant }) {
  const u = `ty${useId().replace(/:/g, "")}`;

  if (variant === "special") {
    return <SpecialToyIllustration character={character} />;
  }

  if (character === "buddy") {
    return (
      <svg width="100%" height="100%" viewBox="0 0 96 96" fill="none" className="overflow-visible drop-shadow-[0_3px_4px_rgba(50,30,15,0.22)]" aria-hidden="true">
        <defs>
          <radialGradient id={`${u}-felt`} cx="0.34" cy="0.28" r="0.75">
            <stop offset="0" stopColor="#f7fee7" />
            <stop offset="0.32" stopColor="#d9f99d" />
            <stop offset="0.68" stopColor="#a3e635" />
            <stop offset="1" stopColor="#4d7c0f" />
          </radialGradient>
          <clipPath id={`${u}-clip`}>
            <circle cx="48" cy="59" r="23" />
          </clipPath>
        </defs>
      <g transform="translate(48 82) scale(0.86) translate(-48 -82)">
        {/* Alone lanuginoso del feltro */}
        <circle cx="48" cy="59" r="24.4" fill="#bef264" opacity="0.4" />
        <circle cx="48" cy="59" r="23" fill={`url(#${u}-felt)`} />
        <g clipPath={`url(#${u}-clip)`}>
          {/* Cuciture curve classiche della pallina da tennis */}
          {[
            "M 29 39 C 43 49 43 69 29 79",
            "M 67 39 C 53 49 53 69 67 79",
          ].map((d, i) => (
            <g key={i}>
              <path d={d} stroke="#3f6212" strokeOpacity="0.32" strokeWidth="6.4" strokeLinecap="round" fill="none" />
              <path d={d} stroke="#fefce8" strokeWidth="4.8" strokeLinecap="round" fill="none" />
              <path d={d} stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" fill="none" />
            </g>
          ))}
          {/* Grana del feltro */}
          {[
            [36, 40], [48, 38], [57, 43], [39, 50], [49, 48], [58, 52], [35, 58],
            [46, 59], [55, 62], [40, 67], [51, 69], [62, 68], [46, 75], [33, 68], [60, 34], [43, 33],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r={i % 2 ? 0.75 : 0.95} fill={i % 3 ? "#3f6212" : "#ecfccb"} opacity="0.2" />
          ))}
        </g>
        <ellipse cx="39" cy="46" rx="7.5" ry="4" transform="rotate(-32 39 46)" fill="#ffffff" opacity="0.5" />
        <circle cx="48" cy="59" r="23" stroke="#4d7c0f" strokeOpacity="0.35" strokeWidth="1.2" />
      </g>
    </svg>
    );
  }

  if (character === "cookie") {
    return (
      <svg width="100%" height="100%" viewBox="0 0 96 96" fill="none" className="overflow-visible drop-shadow-[0_3px_4px_rgba(60,30,15,0.2)]" aria-hidden="true">
        <defs>
          <linearGradient id={`${u}-cb`} x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0" stopColor="#fed7aa" />
            <stop offset="0.32" stopColor="#fb923c" />
            <stop offset="0.75" stopColor="#f97316" />
            <stop offset="1" stopColor="#c2410c" />
          </linearGradient>
          <linearGradient id={`${u}-cl1`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#86efac" />
            <stop offset="1" stopColor="#16a34a" />
          </linearGradient>
          <linearGradient id={`${u}-cl2`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#bbf7d0" />
            <stop offset="0.5" stopColor="#4ade80" />
            <stop offset="1" stopColor="#15803d" />
          </linearGradient>
        </defs>
      <g transform="translate(48 82) scale(0.95) translate(-48 -82)">
        {/* Carota-giocattolo in stoffa morbida appoggiata di sbieco sul pavimento */}
        <g transform="rotate(-24 48 78)">
          {/* Foglie morbide dietro la spalla della carota */}
          <path d="M48 44 C35 40 24 31 25 22 C32 20 43 30 48 44 Z" fill={`url(#${u}-cl1)`} stroke="#15803d" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M49 44 C44 28 48 14 55 12 C62 19 57 34 49 44 Z" fill={`url(#${u}-cl2)`} stroke="#15803d" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M50 44 C56 30 69 25 75 28 C74 36 62 42 50 44 Z" fill={`url(#${u}-cl1)`} stroke="#15803d" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M48 40 C40 33 33 28 28 25" stroke="#dcfce7" strokeOpacity="0.65" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M50 40 C51 29 53 22 54 17" stroke="#f0fdf4" strokeOpacity="0.7" strokeWidth="1.3" strokeLinecap="round" />

          {/* Corpo della carota */}
          <path
            d="M 48 40 C 33 40 31.5 48 34 57 C 37 66 43 75 46.6 80 C 47.6 81.6 49.4 81.6 50.6 79.8 C 55 72.5 61 63 62.5 55 C 64 46 62 40 48 40 Z"
            fill={`url(#${u}-cb)`}
            stroke="#c2410c"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Cuciture giocattolo di stoffa */}
          <path d="M 35.2 48 C 36 58 41 69 46 77" stroke="#9a3412" strokeOpacity="0.4" strokeWidth="1.1" strokeDasharray="2.2 2.2" strokeLinecap="round" />
          <path d="M 40 52 Q 47 54.5 54 52" stroke="#c2410c" strokeOpacity="0.55" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M 40 61 Q 46 63 52 61" stroke="#c2410c" strokeOpacity="0.55" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M 43 69 Q 47 70.2 50 69" stroke="#c2410c" strokeOpacity="0.5" strokeWidth="1.5" strokeLinecap="round" />
          {/* Ricamo a cuore sul davanti */}
          <path d="M47.5 58 C44 55.2 42.4 53 43.5 51.3 C44.5 49.8 46.8 50.2 47.5 51.8 C48.2 50.2 50.5 49.8 51.5 51.3 C52.6 53 51 55.2 47.5 58 Z" transform="translate(-2 -2) scale(1.05)" fill="#fff7ed" opacity="0.9" />
          {/* Lucentezza morbida */}
          <ellipse cx="41" cy="48" rx="3.2" ry="6" transform="rotate(8 41 48)" fill="#ffffff" opacity="0.35" />
          {/* Collaretto delle foglie */}
          <ellipse cx="48" cy="42" rx="12" ry="4.2" fill="#ea580c" stroke="#c2410c" strokeWidth="1" />
        </g>
      </g>
    </svg>
    );
  }

  // Nina: gomitolo con filo che si srotola a terra
  return (
    <svg width="100%" height="100%" viewBox="0 0 96 96" fill="none" className="overflow-visible drop-shadow-[0_3px_4px_rgba(80,15,45,0.22)]" aria-hidden="true">
      <defs>
        <radialGradient id={`${u}-yb`} cx="0.34" cy="0.28" r="0.75">
          <stop offset="0" stopColor="#ffe4ef" />
          <stop offset="0.3" stopColor="#f9a8d4" />
          <stop offset="0.7" stopColor="#ec4899" />
          <stop offset="1" stopColor="#9d174d" />
        </radialGradient>
        <linearGradient id={`${u}-ys`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fbcfe8" />
          <stop offset="1" stopColor="#f472b6" />
        </linearGradient>
        <clipPath id={`${u}-clip`}>
          <circle cx="48" cy="59" r="23" />
        </clipPath>
      </defs>
      <g transform="translate(48 82) scale(0.92) translate(-48 -82)">

      {/* Gomitolo */}
      <circle cx="48" cy="59" r="23" fill={`url(#${u}-yb)`} />
      <g clipPath={`url(#${u}-clip)`}>
        {[
          "M 20 43 Q 48 54 76 40",
          "M 18 52 Q 48 65 78 49",
          "M 19 62 Q 48 74 77 60",
          "M 23 72 Q 48 81 73 70",
          "M 32 34 Q 42 59 31 82",
          "M 45 33 Q 54 59 45 85",
          "M 58 35 Q 68 59 59 83",
          "M 23 75 C 36 52 56 41 73 38",
          "M 26 82 C 42 63 60 53 75 50",
          "M 26 38 Q 51 48 73 66",
        ].map((d, i) => (
          <g key={i}>
            <path d={d} stroke="#861144" strokeOpacity="0.3" strokeWidth="4.2" fill="none" strokeLinecap="round" />
            <path d={d} stroke={`url(#${u}-ys)`} strokeWidth="2.7" fill="none" strokeLinecap="round" />
            <path d={d} transform="translate(0 -0.7)" stroke="#fff1f2" strokeOpacity="0.65" strokeWidth="0.85" fill="none" strokeLinecap="round" />
          </g>
        ))}
      </g>
      <circle cx="48" cy="59" r="23" stroke="#9d174d" strokeOpacity="0.45" strokeWidth="1.3" />
      <ellipse cx="38" cy="46" rx="8.5" ry="4.6" transform="rotate(-30 38 46)" fill="#ffffff" opacity="0.38" />

      {/* Filo srotolato che fa le anelline morbide sul pavimento */}
      <path d="M 65 78 C 72 86 85 81 86 85 C 87 89.5 74 90 73 85.5 C 72 82 78 81 80 83" stroke="#9d174d" strokeOpacity="0.45" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M 65 77.5 C 72 85.5 85 80.5 86 84.5 C 87 89 74 89.5 73 85 C 72 81.5 78 80.5 80 82.5" stroke="#f472b6" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M 79.5 82.2 L 82.5 80.8 M 79.8 83 L 83 82.6" stroke="#fbcfe8" strokeWidth="1.1" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/**
 * Variante «regalo di Legame» sbloccabile del giocattolo: stessa viewBox 96x96, stesso punto di contatto
 * (48, 82) e stesso pivot (48, 59) del giocattolo classico, così fisica, contatti e rotazione restano identici.
 * - Nina: gomitolo bicolore lavanda & crema con campanellino dorato.
 * - Buddy: pallina azzurro tenue con stelline dorate.
 * - Cookie: carota di peluche rossa corallo brillante con stellina ricamata.
 */
function SpecialToyIllustration({ character }: { character: PetKind }) {
  const u = `tsp${useId().replace(/:/g, "")}`;

  if (character === "buddy") {
    const star = (cx: number, cy: number, r: number) => {
      const pts: string[] = [];
      for (let i = 0; i < 10; i++) {
        const ang = -Math.PI / 2 + (i * Math.PI) / 5;
        const rad = i % 2 === 0 ? r : r * 0.46;
        pts.push(`${(cx + Math.cos(ang) * rad).toFixed(2)} ${(cy + Math.sin(ang) * rad).toFixed(2)}`);
      }
      return `M ${pts.join(" L ")} Z`;
    };
    return (
      <svg width="100%" height="100%" viewBox="0 0 96 96" fill="none" className="overflow-visible drop-shadow-[0_3px_4px_rgba(15,45,70,0.22)]" aria-hidden="true">
        <defs>
          <radialGradient id={`${u}-felt`} cx="0.34" cy="0.28" r="0.75">
            <stop offset="0" stopColor="#f0f9ff" />
            <stop offset="0.32" stopColor="#bae6fd" />
            <stop offset="0.7" stopColor="#38bdf8" />
            <stop offset="1" stopColor="#0369a1" />
          </radialGradient>
          <clipPath id={`${u}-clip`}><circle cx="48" cy="59" r="23" /></clipPath>
        </defs>
        <g transform="translate(48 82) scale(0.86) translate(-48 -82)">
          <circle cx="48" cy="59" r="24.4" fill="#bae6fd" opacity="0.4" />
          <circle cx="48" cy="59" r="23" fill={`url(#${u}-felt)`} />
          <g clipPath={`url(#${u}-clip)`}>
            {["M 29 39 C 43 49 43 69 29 79", "M 67 39 C 53 49 53 69 67 79"].map((d, i) => (
              <g key={i}>
                <path d={d} stroke="#0369a1" strokeOpacity="0.3" strokeWidth="6.4" strokeLinecap="round" fill="none" />
                <path d={d} stroke="#fef9c3" strokeWidth="4.8" strokeLinecap="round" fill="none" />
              </g>
            ))}
            <path d={star(44, 54, 8)} fill="#fde047" stroke="#ca8a04" strokeWidth="1" />
            <path d={star(61, 45, 5)} fill="#fef08a" stroke="#ca8a04" strokeWidth="0.8" />
            <path d={star(59, 73, 4.5)} fill="#fef08a" stroke="#ca8a04" strokeWidth="0.8" />
            <path d={star(34, 71, 4)} fill="#fde047" stroke="#ca8a04" strokeWidth="0.7" />
          </g>
          <ellipse cx="39" cy="46" rx="7.5" ry="4" transform="rotate(-32 39 46)" fill="#ffffff" opacity="0.55" />
          <circle cx="48" cy="59" r="23" stroke="#0369a1" strokeOpacity="0.4" strokeWidth="1.2" />
        </g>
      </svg>
    );
  }

  if (character === "cookie") {
    return (
      <svg width="100%" height="100%" viewBox="0 0 96 96" fill="none" className="overflow-visible drop-shadow-[0_3px_4px_rgba(95,18,38,0.22)]" aria-hidden="true">
        <defs>
          <linearGradient id={`${u}-cb`} x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0" stopColor="#ffe4e6" />
            <stop offset="0.3" stopColor="#fb7185" />
            <stop offset="0.72" stopColor="#f43f5e" />
            <stop offset="1" stopColor="#be123c" />
          </linearGradient>
          <linearGradient id={`${u}-cl`} x1="0" y1="0" x2="0.5" y2="1">
            <stop offset="0" stopColor="#d9f99d" />
            <stop offset="0.6" stopColor="#4ade80" />
            <stop offset="1" stopColor="#15803d" />
          </linearGradient>
        </defs>
        <g transform="translate(48 82) scale(0.95) translate(-48 -82)">
          <g transform="rotate(-24 48 78)">
            <path d="M48 44 C35 40 24 31 25 22 C32 20 43 30 48 44 Z" fill={`url(#${u}-cl)`} stroke="#15803d" strokeWidth="1.3" strokeLinejoin="round" />
            <path d="M49 44 C44 28 48 14 55 12 C62 19 57 34 49 44 Z" fill={`url(#${u}-cl)`} stroke="#15803d" strokeWidth="1.3" strokeLinejoin="round" />
            <path d="M50 44 C56 30 69 25 75 28 C74 36 62 42 50 44 Z" fill={`url(#${u}-cl)`} stroke="#15803d" strokeWidth="1.3" strokeLinejoin="round" />
            <path d="M 48 40 C 33 40 31.5 48 34 57 C 37 66 43 75 46.6 80 C 47.6 81.6 49.4 81.6 50.6 79.8 C 55 72.5 61 63 62.5 55 C 64 46 62 40 48 40 Z" fill={`url(#${u}-cb)`} stroke="#9f1239" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M 35.2 48 C 36 58 41 69 46 77" stroke="#ffe4e6" strokeOpacity="0.65" strokeWidth="1.1" strokeDasharray="2.2 2.2" strokeLinecap="round" />
            <path d="M 40 52 Q 47 54.5 54 52" stroke="#fecdd3" strokeOpacity="0.75" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M 40 61 Q 46 63 52 61" stroke="#fecdd3" strokeOpacity="0.75" strokeWidth="1.5" strokeLinecap="round" />
            {/* Stellina dorata ricamata al posto del cuore */}{" "}
            <path d="M46 54.5 L47.2 57 L49.9 57.3 L47.9 59.2 L48.4 61.8 L46 60.5 L43.6 61.8 L44.1 59.2 L42.1 57.3 L44.8 57 Z" fill="#fef08a" stroke="#ca8a04" strokeWidth="0.8" />
            <ellipse cx="41" cy="48" rx="3.2" ry="6" transform="rotate(8 41 48)" fill="#ffffff" opacity="0.38" />
            <ellipse cx="48" cy="42" rx="12" ry="4.2" fill="#e11d48" stroke="#9f1239" strokeWidth="1" />
          </g>
        </g>
      </svg>
    );
  }

  // Nina: gomitolo lavanda & crema bicolore con campanellino dorato
  return (
    <svg width="100%" height="100%" viewBox="0 0 96 96" fill="none" className="overflow-visible drop-shadow-[0_3px_4px_rgba(65,35,95,0.22)]" aria-hidden="true">
      <defs>
        <radialGradient id={`${u}-yb`} cx="0.34" cy="0.28" r="0.75">
          <stop offset="0" stopColor="#f5f3ff" />
          <stop offset="0.3" stopColor="#ddd6fe" />
          <stop offset="0.7" stopColor="#a78bfa" />
          <stop offset="1" stopColor="#6d28d9" />
        </radialGradient>
        <linearGradient id={`${u}-bell`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fef9c3" />
          <stop offset="0.5" stopColor="#facc15" />
          <stop offset="1" stopColor="#b45309" />
        </linearGradient>
        <clipPath id={`${u}-clip`}><circle cx="48" cy="59" r="23" /></clipPath>
      </defs>
      <g transform="translate(48 82) scale(0.92) translate(-48 -82)">
        <circle cx="48" cy="59" r="23" fill={`url(#${u}-yb)`} />
        <g clipPath={`url(#${u}-clip)`}>
          {[
            "M 20 43 Q 48 54 76 40", "M 18 52 Q 48 65 78 49", "M 19 62 Q 48 74 77 60",
            "M 23 72 Q 48 81 73 70", "M 32 34 Q 42 59 31 82", "M 45 33 Q 54 59 45 85", "M 58 35 Q 68 59 59 83",
          ].map((d, i) => (
            <g key={i}>
              <path d={d} stroke="#5b21b6" strokeOpacity="0.28" strokeWidth="4.2" fill="none" strokeLinecap="round" />
              <path d={d} stroke={i % 2 === 0 ? "#fffbeb" : "#ede9fe"} strokeWidth="2.6" fill="none" strokeLinecap="round" />
            </g>
          ))}
          <path d="M 26 78 C 40 58 58 48 74 44" stroke="#fef3c7" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
        <circle cx="48" cy="59" r="23" stroke="#5b21b6" strokeOpacity="0.4" strokeWidth="1.3" />
        <ellipse cx="38" cy="46" rx="8.5" ry="4.6" transform="rotate(-30 38 46)" fill="#ffffff" opacity="0.45" />
        {/* Campanellino dorato legato al filo di lana */}
        <path d="M61 76 C64 72 67 73 67 77" stroke="#ede9fe" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <circle cx="69" cy="80" r="5.6" fill={`url(#${u}-bell)`} stroke="#92400e" strokeWidth="1.1" />
        <circle cx="67.2" cy="78.2" r="1.5" fill="#fffbeb" opacity="0.85" />
        <ellipse cx="69" cy="82.4" rx="2.8" ry="0.9" fill="#78350f" opacity="0.75" />
        {/* Filo lavanda che si srotola morbido sul pavimento */}
        <path d="M 30 78 C 24 85 14 82 14 85 C 14 88.5 26 88 27 84" stroke="#a78bfa" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* PARTICELLE / EFFETTI — niente più emoji sfocate del sistema operativo  */
/* ------------------------------------------------------------------ */
export function ParticleArt({ kind }: { kind: ParticleArtKind }) {
  const u = `pt${useId().replace(/:/g, "")}`;

  if (kind === "heart") {
    return (
      <svg width="100%" height="100%" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={`${u}-h`} x1="8" y1="5" x2="24" y2="27" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#fda4af" />
            <stop offset="0.45" stopColor="#f43f5e" />
            <stop offset="1" stopColor="#be123c" />
          </linearGradient>
        </defs>
        <path d="M16 27.5 C6 19.8 3 15 5.2 10.2 C7.2 5.8 13 5.8 16 10.2 C19 5.8 24.8 5.8 26.8 10.2 C29 15 26 19.8 16 27.5 Z" fill={`url(#${u}-h)`} stroke="#9f1239" strokeWidth="0.8" />
        <ellipse cx="9.8" cy="11" rx="3" ry="2.1" transform="rotate(-28 9.8 11)" fill="#ffffff" opacity="0.65" />
        <circle cx="8" cy="14.5" r="0.9" fill="#ffffff" opacity="0.5" />
      </svg>
    );
  }

  if (kind === "fish") {
    return (
      <svg width="100%" height="100%" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={`${u}-f`} x1="6" y1="8" x2="22" y2="25" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#fed7aa" />
            <stop offset="0.5" stopColor="#fb923c" />
            <stop offset="1" stopColor="#ea580c" />
          </linearGradient>
        </defs>
        <g transform="rotate(-14 16 16)">
          <path d="M 21 16 L 30 9 C 28.2 14 28.2 18 30 23 Z" fill="#f97316" stroke="#c2410c" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M 2.5 16 C 6.5 8.5 17 8.5 22.5 16 C 17 23.5 6.5 23.5 2.5 16 Z" fill={`url(#${u}-f)`} stroke="#c2410c" strokeWidth="1.4" />
          <path d="M 9 10.5 C 12 8.2 16 9 18.5 11" stroke="#ffedd5" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="7.5" cy="14.8" r="1.9" fill="#1e293b" />
          <circle cx="6.9" cy="14.1" r="0.65" fill="#ffffff" />
          <path d="M 4.5 18.2 Q 6.5 19.5 8.5 18.6" stroke="#9a3412" strokeWidth="1.1" strokeLinecap="round" fill="none" />
        </g>
      </svg>
    );
  }

  if (kind === "bone") {
    return (
      <svg width="100%" height="100%" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={`${u}-b`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fffbeb" />
            <stop offset="0.6" stopColor="#fde68a" />
            <stop offset="1" stopColor="#f59e0b" />
          </linearGradient>
        </defs>
        <g transform="rotate(-26 16 16)">
          <path
            d="M 9.5 12.5 C 8 8 2.5 9.5 4.4 13.6 C 1.8 16 4.5 21.5 8.2 18.8 L 23.8 18.8 C 27.5 21.5 30.2 16 27.6 13.6 C 29.5 9.5 24 8 22.5 12.5 Z"
            fill={`url(#${u}-b)`}
            stroke="#b45309"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M 10 14.8 L 21.5 14.8" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  if (kind === "carrot") {
    return (
      <svg width="100%" height="100%" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={`${u}-c`} x1="0" y1="0" x2="1" y2="0.3">
            <stop offset="0" stopColor="#fdba74" />
            <stop offset="0.5" stopColor="#fb923c" />
            <stop offset="1" stopColor="#ea580c" />
          </linearGradient>
        </defs>
        <g transform="rotate(-22 16 18)">
          <path d="M15 10 C10 8 8 3 10 2 C12 2.5 14 6 15 10 Z" fill="#4ade80" stroke="#15803d" strokeWidth="1.1" />
          <path d="M16 10 C14 5 16 1 18 1 C20 3 18.5 7 16.5 10 Z" fill="#22c55e" stroke="#15803d" strokeWidth="1.1" />
          <path d="M17 10 C19 5 24 4 25 6 C24 8.5 20 10 17 10 Z" fill="#4ade80" stroke="#15803d" strokeWidth="1.1" />
          <path d="M 16 9 C 8.5 9 8.5 14 11 19 C 13 23 15 26.5 15.6 27.8 C 15.9 28.6 16.5 28.6 16.8 27.8 C 18 24.5 21 20 22 15 C 23.5 10.5 22 9 16 9 Z" fill={`url(#${u}-c)`} stroke="#c2410c" strokeWidth="1.3" />
          <path d="M12 14 L 17 15 M 13 19 L 17.5 19.6 M 14.5 23 L 17.2 23.2" stroke="#c2410c" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  if (kind === "yarn") {
    return (
      <svg width="100%" height="100%" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id={`${u}-y`} cx="0.35" cy="0.3" r="0.75">
            <stop offset="0" stopColor="#fce7f3" />
            <stop offset="0.45" stopColor="#f472b6" />
            <stop offset="1" stopColor="#be185d" />
          </radialGradient>
        </defs>
        <circle cx="14" cy="15" r="11" fill={`url(#${u}-y)`} stroke="#9d174d" strokeWidth="1.2" />
        <path d="M 3.5 11 Q 14 15.5 24.5 10 M 4 16 Q 14 20 24 15 M 7 21 Q 14 24 22 20 M 11 4.5 Q 15 14 11 25.5 M 17 5 Q 21 14 18 26" stroke="#fbcfe8" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        <path d="M 20 24 C 24 29 29 24 29.5 27" stroke="#ec4899" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        <ellipse cx="10" cy="9" rx="3" ry="2" transform="rotate(-30 10 9)" fill="#ffffff" opacity="0.5" />
      </svg>
    );
  }

  if (kind === "ball") {
    return (
      <svg width="100%" height="100%" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id={`${u}-t`} cx="0.35" cy="0.3" r="0.75">
            <stop offset="0" stopColor="#f7fee7" />
            <stop offset="0.45" stopColor="#bef264" />
            <stop offset="1" stopColor="#4d7c0f" />
          </radialGradient>
        </defs>
        <circle cx="16" cy="16" r="12" fill={`url(#${u}-t)`} stroke="#4d7c0f" strokeWidth="1.1" />
        <path d="M 8 6.5 C 14 11.5 14 20.5 8 25.5 M 24 6.5 C 18 11.5 18 20.5 24 25.5" stroke="#fefce8" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        <ellipse cx="11" cy="9.5" rx="3" ry="2" transform="rotate(-30 11 9.5)" fill="#ffffff" opacity="0.55" />
      </svg>
    );
  }

  if (kind === "star" || kind === "sparkle") {
    return (
      <svg width="100%" height="100%" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={`${u}-s`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fef9c3" />
            <stop offset="0.55" stopColor="#facc15" />
            <stop offset="1" stopColor="#f59e0b" />
          </linearGradient>
        </defs>
        <path d="M15 2 C16.8 10 18 11.2 26 13 C18 14.8 16.8 16 15 24 C13.2 16 12 14.8 4 13 C12 11.2 13.2 10 15 2 Z" fill={`url(#${u}-s)`} stroke="#d97706" strokeWidth="0.8" strokeLinejoin="round" />
        <path d="M25 20 L26.2 24.2 L30.5 25.4 L26.2 26.6 L25 30.8 L23.8 26.6 L19.5 25.4 L23.8 24.2 Z" transform="scale(0.85) translate(3.5 1)" fill="#fbbf24" />
        <circle cx="25.5" cy="5.5" r="2" fill="#fde047" />
      </svg>
    );
  }

  if (kind === "anger") {
    return (
      <svg width="100%" height="100%" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        {[0, 90, 180, 270].map((deg) => (
          <g key={deg} transform={`rotate(${deg} 16 16)`}>
            <path d="M 4 11 C 4 5.5 7 3 12 3" stroke="#e11d48" strokeWidth="4" strokeLinecap="round" fill="none" />
          </g>
        ))}
      </svg>
    );
  }

  if (kind === "tear") {
    return (
      <svg width="100%" height="100%" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={`${u}-tr`} x1="16" y1="3" x2="16" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#bae6fd" />
            <stop offset="0.55" stopColor="#38bdf8" />
            <stop offset="1" stopColor="#0284c7" />
          </linearGradient>
        </defs>
        <path d="M 16 2.5 C 21.5 10 26 14.5 26 20 A 10 10 0 1 1 6 20 C 6 14.5 10.5 10 16 2.5 Z" fill={`url(#${u}-tr)`} stroke="#0369a1" strokeWidth="0.8" />
        <path d="M 10.5 19 C 10.5 15.5 12.5 13 14 11" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="2.4" strokeLinecap="round" />
        <ellipse cx="21" cy="22" rx="2.5" ry="1.4" fill="#ffffff" opacity="0.4" />
      </svg>
    );
  }

  if (kind === "sweat") {
    return (
      <svg width="100%" height="100%" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={`${u}-sw`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e0f2fe" />
            <stop offset="0.5" stopColor="#38bdf8" />
            <stop offset="1" stopColor="#0284c7" />
          </linearGradient>
        </defs>
        <path d="M 11 9 C 14.5 14 18 17 18 21.5 A 7 7 0 1 1 4 21.5 C 4 17 7.5 14 11 9 Z" fill={`url(#${u}-sw)`} stroke="#0369a1" strokeWidth="1" />
        <path d="M 24 4 C 27 8 29 10.5 29 13.8 A 5 5 0 1 1 19 13.8 C 19 10.5 21 8 24 4 Z" fill={`url(#${u}-sw)`} stroke="#0369a1" strokeWidth="1" />
        <path d="M 8 20 Q 8 17 10 15.5" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.85" />
        <path d="M 22 12 Q 22 10 23.5 8.8" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.8" />
      </svg>
    );
  }

  if (kind === "zzz") {
    return (
      <svg width="100%" height="100%" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={`${u}-m`} x1="4" y1="8" x2="22" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#e0e7ff" />
            <stop offset="1" stopColor="#818cf8" />
          </linearGradient>
        </defs>
        <path d="M 19.5 11.5 A 10 10 0 1 0 27 27 A 8 8 0 0 1 19.5 11.5 Z" fill={`url(#${u}-m)`} stroke="#4f46e5" strokeWidth="1" />
        <text x="20" y="13" fontSize="13" fontWeight="900" fontFamily="ui-rounded, system-ui, sans-serif" fill="#4f46e5" stroke="#ffffff" strokeWidth="2.6" paintOrder="stroke">Z</text>
        <text x="10" y="7" fontSize="9" fontWeight="900" fontFamily="ui-rounded, system-ui, sans-serif" fill="#818cf8" stroke="#ffffff" strokeWidth="2" paintOrder="stroke">z</text>
      </svg>
    );
  }
}

/* ------------------------------------------------------------------ */
/* CIELO DELLA NANNA — luna dorata luminosa e stelline a 4 punte        */
/* ------------------------------------------------------------------ */
const NIGHT_STARS = [
  { left: "8%", top: "12%", s: 18, delay: "0s" },
  { left: "19%", top: "24%", s: 12, delay: "0.6s" },
  { left: "34%", top: "9%", s: 20, delay: "1.1s" },
  { left: "47%", top: "18%", s: 13, delay: "0.3s" },
  { left: "58%", top: "8%", s: 16, delay: "1.6s" },
  { left: "12%", top: "38%", s: 13, delay: "0.9s" },
  { left: "29%", top: "33%", s: 11, delay: "1.9s" },
  { left: "66%", top: "30%", s: 14, delay: "0.4s" },
];

export function SleepSkyArt() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Notte blu indaco con alone lunare dalla finestra sulla destra */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_78%_22%,rgba(199,210,254,0.34)_0%,rgba(67,56,202,0.24)_34%,rgba(30,27,75,0.46)_100%)]" />
      {/* Luna luminosa e morbida */}
      <div className="absolute right-[13%] top-[12%] h-24 w-24">
        <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(254,243,199,0.5)_0%,rgba(253,230,138,0.2)_38%,rgba(253,230,138,0)_70%)]" />
        <svg width="96" height="96" viewBox="0 0 96 96" fill="none" className="absolute inset-0 h-full w-full">
          <defs>
            <radialGradient id="night-moon-g" cx="0.38" cy="0.35" r="0.7">
              <stop offset="0" stopColor="#fffbeb" />
              <stop offset="0.55" stopColor="#fde68a" />
              <stop offset="1" stopColor="#f59e0b" />
            </radialGradient>
          </defs>
          <path d="M 59 20 C 42 23 29 37 31 54 C 33 71 50 79 65 74 C 72 72 77 67 79 61 C 63 66 49 56 49 41 C 49 31 53 24 59 20 Z" fill="url(#night-moon-g)" />
          <circle cx="53" cy="31" r="2.4" fill="#fffbeb" opacity="0.8" />
        </svg>
      </div>
      {/* Stelline scintillanti */}
      {NIGHT_STARS.map((st, i) => (
        <span key={i} className="twinkle absolute" style={{ left: st.left, top: st.top, width: st.s, height: st.s, animationDelay: st.delay }}>
          <svg width={st.s} height={st.s} viewBox="0 0 24 24" fill="none">
            <path d="M 12 1 C 13.5 7.8 16.2 10.5 23 12 C 16.2 13.5 13.5 16.2 12 23 C 10.5 16.2 7.8 13.5 1 12 C 7.8 10.5 10.5 7.8 12 1 Z" fill="#fef3c7" />
          </svg>
        </span>
      ))}
    </div>
  );
}
