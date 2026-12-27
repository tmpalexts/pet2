import { createMemoryAlbum, deleteMemory, editMemory, memoryCardsFor, memoriesFor, parseMemoryAlbum, recordMemory } from "../shared/memoryAlbum";
import { createWorld, mergeWorldForSync } from "../shared/homeWorld";
const check = (v: unknown, msg: string) => { if (!v) throw new Error(msg); };
const now=1_800_000_000_000;
let album=createMemoryAlbum();
album=recordMemory(album,{pet:"nina",kind:"cuddle",at:now,title:"segretissimo",text:"contenuto personale",eventId:"a"});
album=recordMemory(album,{pet:"buddy",kind:"cuddle",at:now+1,title:"buddy resta",eventId:"a"});
const old=album, target=memoriesFor(album,"nina")[0]!;
const removed=deleteMemory(album,"nina",target.id);
check(!JSON.stringify(removed).includes("contenuto personale") && !JSON.stringify(removed).includes("segretissimo"),"contenuto tolto anche dalla copia permanente");
check(memoriesFor(removed,"buddy").length===1,"altri personaggi intatti");
check(!memoryCardsFor(removed,"nina").find(c=>c.kind==="cuddle")?.unlocked,"la cartolina non mostra il ricordo cancellato");
const oldWorld={...createWorld(now),album:old}, newWorld={...createWorld(now),album:removed};
for (const merged of [mergeWorldForSync(oldWorld,newWorld,now+2), mergeWorldForSync(newWorld,oldWorld,now+2)]) {
  check(!JSON.stringify(merged.album).includes("segretissimo"),"una copia vecchia non riporta il contenuto");
  check(merged.album?.deleted?.length===1,"segnaposto conservato");
}
check(memoriesFor(parseMemoryAlbum(JSON.stringify(removed)),"nina").length===0,"segnaposto serializzabile");
check(memoriesFor(recordMemory(removed,{pet:"nina",kind:"cuddle",at:now,title:"duplice",eventId:"a"}),"nina").length===0,"evento duplicato non ricrea il ricordo");
let updated=recordMemory(removed,{pet:"nina",kind:"cuddle",at:now+3,title:"un nuovo momento",eventId:"b"});
check(memoriesFor(updated,"nina").length===1 && memoryCardsFor(updated,"nina").find(c=>c.kind==="cuddle")?.unlocked,"un evento successivo valido rimane possibile");
console.log("✓ Cancellazione diario: sync vecchie, copie traguardo, eventi e personaggi");

const edited=editMemory(old,"nina",target.id,"Titolo corretto","Testo corretto",now+20);
check(memoriesFor(edited,"nina")[0]?.title === "Titolo corretto", "modifica del momento");
check(memoryCardsFor(edited,"nina").find(c=>c.kind==="cuddle")?.entry?.text === "Testo corretto", "modifica anche la copia permanente");
for (const merged of [mergeWorldForSync(oldWorld,{...oldWorld,album:edited},now+30),mergeWorldForSync({...oldWorld,album:edited},oldWorld,now+30)]) {
  check(memoriesFor(merged.album,"nina")[0]?.title === "Titolo corretto", "sync vecchia non annulla modifica");
}
const removedEdited=deleteMemory(edited,"nina",target.id);
check(!JSON.stringify(removedEdited).includes("Testo corretto"), "cancellazione elimina anche il testo modificato");
const conflict=editMemory(edited,"nina",target.id,"Nuovo", "Ultimo",now+21);
check(memoriesFor(mergeWorldForSync({...oldWorld,album:edited},{...oldWorld,album:conflict},now+30).album,"nina")[0]?.title === "Nuovo", "ultima modifica conservata");

/* Le azioni della demo usano le stesse Actions del server locale. */
{
  const { createBrowserBackend } = await import("../client/src/demo/browserBackend");
  const storage = new Map<string,string>();
  const backend = createBrowserBackend({getItem:key=>storage.get(key) ?? null,setItem:(key,value)=>{storage.set(key,value);}});
  const run = <T>(name:string,args:unknown={},id?:string) => backend.executeAction(name,args,id) as Promise<T>;
  const {activeId} = await run<{activeId:string}>("profileList");
  await run("profileConfirmName",{id:activeId,name:"Prova"},activeId);
  const before=await run<{state:{mind:import("../shared/animalMind").AnimalMind}}>("getState",{},activeId);
  const mind=before.state.mind, at=Date.now()+1000;
  const source={...createWorld(at),album:old};
  await run("animalSync",{mind:{...mind,ultimaVisitaMs:at,mondo:source}},activeId);
  await run("animalSync",{mind:{...mind,ultimaVisitaMs:at+1,mondo:{...source,album:edited}}},activeId);
  await run("animalSync",{mind:{...mind,ultimaVisitaMs:at+2,mondo:source}},activeId);
  let result=await run<{state:{mind:import("../shared/animalMind").AnimalMind}}>("getState",{},activeId);
  check(memoriesFor(result.state.mind.mondo?.album,"nina")[0]?.title === "Titolo corretto", "Actions mantengono modifica dopo sync vecchia");
  await run("animalSync",{mind:{...mind,ultimaVisitaMs:at+3,mondo:{...source,album:removedEdited}}},activeId);
  await run("animalSync",{mind:{...mind,ultimaVisitaMs:at+4,mondo:source}},activeId);
  result=await run("getState",{},activeId);
  check(memoriesFor(result.state.mind.mondo?.album,"nina").length === 0,"Actions mantengono cancellazione dopo sync vecchia");
  check(!JSON.stringify(result.state.mind.mondo?.album).includes("segretissimo"),"il testo vecchio non resta nel mondo salvato");
}
