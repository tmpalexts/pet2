<div align="center">

# Nina, Buddy e Cookie

**Tre amici di peluche che vivono sul tuo schermo, imparano il tuo nome e si affezionano a te.**

### [▶ Prova la demo nel browser](https://tmpalexts.github.io/pet2/)

[![Demo online](https://img.shields.io/badge/demo-online-ec4899)](https://tmpalexts.github.io/pet2/)
[![Licenza MIT](https://img.shields.io/badge/licenza-MIT-10b981)](./LICENSE)
![Node.js 20 o 22](https://img.shields.io/badge/Node.js-20%20%7C%2022-6366f1)

<img src="./docs/immagini/buddy-pc.jpg" alt="Buddy, un cagnolino di peluche, seduto sulla panca davanti alla finestra sul mare" width="860">

</div>

Un animale virtuale in italiano, per telefono, tablet e computer. Si coccola, si nutre, si gioca con lui e gli si parla in chat. Le assenze non vengono mai punite: quando torni trovi un saluto, non un rimprovero.

La demo non richiede installazione né account. I progressi restano salvati nel tuo browser.

## I personaggi

| | |
| --- | --- |
| **Nina** | Gattina bianca e nera, dolce e coccolona |
| **Buddy** | Cagnolino golden, festoso e leale |
| **Cookie** | Coniglietto bianco e marrone, timido ma affettuoso |

Ognuno ha pose, voce e battute sue. Nome, carattere e dimensione si cambiano nelle Impostazioni.

## Cosa si può fare

- **Vivere nella stanza.** Il peluche passeggia sul tappeto, salta sulle panche, guarda il mare e dorme. Si accarezza, si solleva e si lancia con il dito o con il mouse.
- **Giocare.** Nove giochi guidati da te: agguato, pallina, scatola, corda, farfalla, percorsi, riporto, acqua e capricciosa. Con Buddy, che non fa dispetti, al posto della capricciosa c'è *Rosicchia*: gli scambi la pantofola con il suo osso. Si vince con 5 punti prima di perdere i 3 cuori. La prima volta due figure piccole mostrano il gesto da fare.
- **Prendersene cura.** Quattro barre mostrano pappa, cuore, energia e rabbia. Tenerlo in aria lo fa arrabbiare, una carezza lo calma e un dolcetto gliela fa passare subito.
- **Costruire il Legame.** Pappe, coccole e giochi vinti sbloccano tre regali da usare nella stanza: un cuscino, un giocattolo preferito e un angolo per riposare.
- **Chiacchierare.** Il peluche ricorda ciò che gli racconti, inventa indovinelli e racconta storie ambientate nella stanza. Se gli scrivi «Giochiamo?» propone i suoi giochi con un pulsante che li apre.
- **Giocare in famiglia.** Ogni persona ha il suo profilo, con ricordi, progressi e chat separati.

<div align="center">
<img src="./docs/immagini/nina-pappa.jpg" alt="Nina mangia dalla ciotola" width="230">
<img src="./docs/immagini/cookie-mare.jpg" alt="Cookie guarda il mare dalla finestra" width="230">
<img src="./docs/immagini/nina-nanna.jpg" alt="Nina dorme sul suo cuscino" width="230">
<br><br>
<img src="./docs/immagini/cookie-corda.jpg" alt="Cookie gioca al tiro alla fune" width="700">
</div>

## Come si gioca, in due figure

<div align="center">
<img src="./docs/immagini/come-si-gioca.jpg" alt="Tre telefoni: Nina, Buddy e Cookie iniziano un gioco e in alto due piccole figure mostrano che cosa fare" width="860">
</div>

Le figure compaiono da sole nei giochi che non conosci ancora, senza fermare la partita. Se ne vanno al primo punto o dopo 12 secondi, e tornano con il pulsante «?». [Le figure di tutti i giochi](./docs/immagini/figure-dei-giochi.jpg).

## Installazione

Serve [Node.js](https://nodejs.org/) 20 o 22.

```bash
git clone https://github.com/tmpalexts/pet2.git
cd pet2
npm ci
npm run dev
```

Poi apri <http://localhost:5173>. Il database viene creato da solo al primo avvio, in `local-data/`.

La [guida completa](./README-LOCALE.md) spiega salvataggi, profili, impostazioni e regole di gioco.

## Demo e app a confronto

| | Demo online | App sul computer |
| --- | --- | --- |
| Installazione | Nessuna | Node.js |
| Stanza, giochi e regali | Sì | Sì |
| Salvataggi | Nel browser | Database SQLite sul computer |
| Chat | Motore integrato; a scelta AI online gratuita, Gemini, Groq o Ollama | AI online gratuita, motore integrato o altri servizi |

## Chat e privacy

- **Demo:** si parte dal motore integrato, che funziona nel browser e non invia i messaggi in rete. Finché non scegli, la chat propone l'AI gratuita e spiega dove vanno i messaggi; gli altri motori sono nelle Impostazioni. Scelta e chiave restano nel browser.
- **App:** il motore predefinito è un'AI online gratuita. Messaggi, nome e ricordi usati per rispondere arrivano a servizi esterni (OVHcloud e Kilo Gateway), e alcuni fornitori possono registrarli. Quando non sono raggiungibili risponde il motore integrato.
- **Per tenere tutto sul computer,** per esempio con i bambini, scegli il motore offline in **Impostazioni → Motore AI della chat**.

Il peluche non sostituisce una persona. Se qualcuno scrive di volersi fare del male, la risposta è preparata in anticipo, non passa dall'AI online e invita a parlare con una persona fidata o a chiamare il **112** (per i più giovani anche il **Telefono Azzurro, 19696**).

## Sviluppo

| Comando | Cosa fa |
| --- | --- |
| `npm run dev` | Avvia l'app in sviluppo |
| `npm run typecheck` | Controlla i tipi TypeScript |
| `npm test` | Esegue i test unitari e di integrazione |
| `npm run build` | Compila l'app in `client/dist/` |
| `npm run preview` | Avvia la versione compilata su <http://localhost:4173> |
| `npm run build:demo` | Ricrea la demo in `docs/` |

Per controllare le immagini e le animazioni dei peluche apri `pose.html` ([versione online](https://tmpalexts.github.io/pet2/docs/pose.html)).

L'app usa React, TypeScript, Vite, Tailwind CSS, SQLite e Drizzle.

| Cartella | Contenuto |
| --- | --- |
| `client/src/` | Interfaccia, scena, giochi e immagini |
| `client/src/engine/` | Movimento, umore e comportamento dei peluche |
| `client/src/demo/` | Versione senza server per la demo |
| `server/` | Regole di gioco, profili, salvataggi e chat |
| `shared/` | Regole comuni a client e server |
| `drizzle/` | Migrazioni del database |
| `tests/` | Test automatici |
| `sprite-src*/` | Immagini originali e di partenza |
| `docs/` | Demo pubblicata e immagini della documentazione |

Prima di proporre una modifica esegui `npm run typecheck`, `npm test` e `npm run build`.

## Licenza

Il progetto è distribuito con [licenza MIT](./LICENSE). Puoi usarlo, modificarlo, ridistribuirlo e **venderlo**, anche dentro un prodotto a pagamento, purché tu mantenga l'avviso di copyright e il testo della licenza.

Suoni e librerie di altri autori mantengono la loro licenza. Alcuni suoni richiedono di citare l'autore: conserva anche [`THIRD-PARTY-NOTICES.md`](./THIRD-PARTY-NOTICES.md).
