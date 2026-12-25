<div align="center">

# Nina, Buddy e Cookie

**Tre amici di peluche che vivono sul tuo schermo, imparano il tuo nome e si affezionano a te.**

### [▶ Prova la demo nel browser](https://tmpalexts.github.io/pet2/)

[![Demo online](https://img.shields.io/badge/demo-online-ec4899)](https://tmpalexts.github.io/pet2/)
[![Licenza PolyForm Noncommercial](https://img.shields.io/badge/licenza-PolyForm%20Noncommercial-10b981)](./LICENSE)
![Node.js 20 o 22](https://img.shields.io/badge/Node.js-20%20%7C%2022-6366f1)

<img src="./docs/immagini/buddy-pc.jpg" alt="Buddy, un cagnolino di peluche, seduto sulla panca davanti alla finestra sul mare" width="860">

Ideato e diretto da **Clelia Vecchiet** · Realizzato da **tmpalexts** · [tmpalexts@gmail.com](mailto:tmpalexts@gmail.com)

</div>

Un animale virtuale in italiano, per telefono, tablet e computer. Si coccola, si nutre, si gioca con lui e gli si parla in chat. Le assenze non vengono mai punite: quando torni trovi un saluto, non un rimprovero.

La demo non richiede installazione né account. I progressi restano salvati nel tuo browser.

## I personaggi

| | |
| --- | --- |
| **Nina** | Gattina bianca e nera, dolce e coccolona |
| **Buddy** | Cagnolino golden, festoso e leale |
| **Cookie** | Coniglietto bianco e marrone, timido ma affettuoso |

Ognuno ha pose, voce e battute sue. Nome e dimensione si cambiano nelle Impostazioni, e lì si sceglie anche il carattere: Dolce, Esploratrice, Monella (per Buddy, che non fa dispetti, Rosicchione), Principessa, Giocherellona, Dormigliona o Equilibrata. Cambia quello che fa da solo, dove si mette, quello che dice, quante coccole vuole e come si muovono le barre.

## Cosa si può fare

- **Vivere nella stanza.** Il peluche passeggia sul tappeto, salta sulle panche, guarda il mare e dorme. Si accarezza e si solleva con il dito o con il mouse, e se il dito sta sul tappeto lo rincorre di corsa. Lanciarlo gli fa male.
- **Giocare.** Nove giochi guidati da te: agguato, pallina, scatola, corda, farfalla, nascondino, riporto, zampe bagnate e capricciosa. Si parte con la pallina e gli altri si conquistano uno alla volta. Ogni giorno se ne può provare uno ancora chiuso, a scelta. Con Buddy, che non fa dispetti, al posto della capricciosa c'è *Rosicchia*: gli scambi la pantofola con il suo osso. Si vince con 5 punti prima di perdere i 3 cuori. La prima volta due figure piccole mostrano il gesto da fare.
- **Prendersene cura.** Cinque barre mostrano pappa, cuore, energia, noia e rabbia. La noia sale stando fermi insieme e passa solo giocando: quando è alta si spalma sul tappeto e sbuffa. Tenerlo in aria lo fa arrabbiare, una carezza lo calma e un dolcetto gliela fa passare subito. Se lo si tiene su troppo a lungo può scappargli la pipì: succede di rado, al massimo una volta al giorno, e si pulisce con un tocco. Se vuoi rivederla, in «Gioca» c'è «Falla rifare». Le barre salgono sempre meno verso il massimo: per un Cuore pieno serve un po' di tutto, non venti carezze.
- **Trattarlo bene.** Tre lanci o arrabbiature ravvicinate, oppure la pappa dimenticata, e si ammala: si sdraia e non gioca. La pastiglia lo guarisce e costa 1 punto. Se il punto non torna entro 3 minuti di gioco se ne perde un altro e i giochi restano chiusi finché non si recupera. Dopo uno spavento sul tappeto c'è un cerotto: ne toglie uno su tre, gratis, e per il prossimo servono 5 minuti. La «Visita», una al giorno dalla scheda in alto, si fa prima: gli ascolti il cuore, dice come sta, e il prossimo spavento non conta.
- **Tre cure al giorno.** Pappa, coccole o gioco: alla terza arrivano 3 punti subito, in più dei 20 al giorno.
- **Cuori e stelle.** Escono solo quando gli fai qualcosa di bello o vinci. Da soli non compaiono.
- **Usare la stanza.** Toccando la tazza, il fiore, la finestra o i cuscini il peluche ci va, e la barra giusta sale. Vale anche rimettere a posto quello che è caduto.
- **Costruire il Legame.** Pappe, coccole, desideri e giochi vinti danno punti, fino a 20 al giorno. A ogni traguardo arriva un premio: un gioco nuovo, un regalo per la stanza (cuscino, giocattolo portafortuna, angolo per riposare) oppure i grattini sulla pancia, con il peluche che si sdraia e scalcia felice. Si vede sempre qual è il prossimo e quanto manca.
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
| Chat | AI online gratuita; a scelta motore integrato, Gemini, Groq o Ollama | AI online gratuita; a scelta motore integrato, Gemini, Groq, Ollama o altri servizi |

## Chat e privacy

- **Demo e app** usano subito un'AI online gratuita, senza chiavi e senza domande. Messaggi, nome e ricordi usati per rispondere arrivano a servizi esterni (OVHcloud e Kilo Gateway), e alcuni fornitori possono registrarli: non scrivere dati privati. Quando non sono raggiungibili risponde il motore integrato.
- **Per non usare la rete,** per esempio con i bambini, scegli il motore offline in **Impostazioni → Motore AI della chat**: i messaggi restano nel browser (demo) o sul computer (app).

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
| `python3 scripts/controlla-sprite.py --strict` | Controlla WebP, alpha, ritagli e ancoraggi; serve Pillow |

Per controllare le immagini e le animazioni dei peluche apri `pose.html` ([versione online](https://tmpalexts.github.io/pet2/docs/pose.html)). Il comando QA salva report e fogli di contatto in `.cache/sprite-qa/`, senza modificare gli asset.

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

Ideato e diretto da **Clelia Vecchiet**, realizzato da **tmpalexts**. © 2026 Clelia Vecchiet: tutti i diritti sul progetto sono suoi. Contatto: [tmpalexts@gmail.com](mailto:tmpalexts@gmail.com).

Codice, immagini e testi sono distribuiti con la licenza [PolyForm Noncommercial 1.0.0](./LICENSE).

- **Si può** usare, studiare, modificare e ridistribuire il progetto gratis per scopi non commerciali: a casa, per hobby, a scuola, in enti pubblici e associazioni benefiche.
- **Non si può** venderlo o usarlo in un prodotto o servizio commerciale. Per farlo serve un permesso scritto: scrivi a [tmpalexts@gmail.com](mailto:tmpalexts@gmail.com).
- Chi ne passa una copia, anche modificata, deve includere la licenza e le righe «Required Notice» del file [`NOTICE`](./NOTICE), con il nome di chi l'ha ideato.

Il codice è pubblico ma il progetto non è «open source» in senso stretto, perché quella definizione non permette di vietare l'uso commerciale.

Suoni e librerie di altri autori mantengono la loro licenza. Alcuni suoni richiedono di citare l'autore: conserva anche [`THIRD-PARTY-NOTICES.md`](./THIRD-PARTY-NOTICES.md).
