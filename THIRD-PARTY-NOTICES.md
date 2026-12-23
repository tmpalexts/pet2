# Materiali di terze parti

Il progetto è distribuito con [licenza MIT](./LICENSE). I materiali elencati qui appartengono ad altri autori e mantengono la loro licenza. Tutte permettono l'uso commerciale e la rivendita: **chi ridistribuisce il progetto deve conservare questo file**.

## Suoni

I 50 file in `client/src/assets/sounds/` sono ricavati da registrazioni pubblicate su Freesound e OpenGameArt. L'elenco completo, file per file, con le modifiche fatte, è in [`CREDITS.md`](./client/src/assets/sounds/CREDITS.md) e si legge anche nell'app, in Impostazioni.

**CC BY 4.0: è obbligatorio citare l'autore.** Licenza: <https://creativecommons.org/licenses/by/4.0/>

| Registrazione | Autore | Fonte |
| --- | --- | --- |
| small dog barks.wav | Zabuhailo | <https://freesound.org/people/Zabuhailo/sounds/166268/> |
| Small Dog Bark 01 | noctaro | <https://freesound.org/people/noctaro/sounds/242414/> |
| Small Dog Bark 02 | noctaro | <https://freesound.org/people/noctaro/sounds/242413/> |
| Rabbit Squeaking 1 | kessir | <https://freesound.org/people/kessir/sounds/385850/> |
| Rabbit Squeaking and Sneezing | kessir | <https://freesound.org/people/kessir/sounds/385849/> |
| 20091122.rabbit.carrot.flac | dobroide | <https://freesound.org/people/dobroide/sounds/84141/> |

Tutte le altre registrazioni sono CC0 1.0 (pubblico dominio).

## Librerie incluse nell'app o usate per eseguirla

| Libreria | Copyright | Licenza |
| --- | --- | --- |
| React, React DOM, Scheduler | Meta Platforms, Inc. and affiliates | MIT |
| TanStack Query | 2021-present Tanner Linsley | MIT |
| Zod | 2025 Colin McDonnell | MIT |
| better-sqlite3 | 2017 Joshua Wise | MIT |
| Tailwind CSS | Tailwind Labs, Inc. | MIT |
| tailwindcss-safe-area | 2021 mvllow | MIT |
| Drizzle ORM | Drizzle Team | [Apache 2.0](./licenses/Apache-2.0.txt) |

Il testo della licenza MIT è quello riportato in [`LICENSE`](./LICENSE), con i titolari indicati nella tabella. Le altre dipendenze, con le loro licenze, sono elencate in `package-lock.json` e si scaricano con `npm ci`.

## Servizi esterni

I servizi AI facoltativi (OVHcloud, Kilo Gateway, Google Gemini, Groq, Ollama) non fanno parte del progetto e la licenza MIT non li copre: prima di usarli in un prodotto commerciale vanno controllate le loro condizioni.
