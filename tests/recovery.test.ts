import assert from "node:assert/strict";
import { healthy, finishRecovery, mergeHealthForSync, recoveryActive, takePill } from "../shared/illness";
import { createWorld, healthOf, withHealth } from "../shared/homeWorld";
import { createBrowserBackend } from "../client/src/demo/browserBackend";
import type { AnimalMind } from "../shared/animalMind";

const start=1_800_000_000_000;
for (const pet of ["nina","buddy","cookie"] as const) {
  let h=healthy();
  for(let i=1;i<=5;i++) {
    h=takePill({...h,malato:"volo"},start+i*1000);
    assert.equal(h.malato,null,`${pet}: cura ${i}`);
    assert.equal(h.riposo,0,`${pet}: nessun riposo obbligatorio dopo ${i} cure`);
    assert.equal(recoveryActive(h,start+i*1000),false);
  }
}
const legacy={...healthy(),pills:3,riposo:start+1_800_000,ciclo:start-1000};
const migrated=finishRecovery(legacy,start);
assert.deepEqual([migrated.riposo,migrated.pills],[0,0],"un vecchio riposo attivo finisce subito");
assert.deepEqual(finishRecovery(migrated,start),migrated,"migrazione idempotente");
const freshCure=takePill({...healthy(),malato:"volo",ciclo:start},start+10_000);
for(const merged of [mergeHealthForSync(freshCure,legacy,start+10_001),mergeHealthForSync(legacy,freshCure,start+10_001)]) {
  assert.equal(merged.riposo,0,"una sync vecchia non riapre il blocco");
  assert.equal(merged.malato,null,"una sync vecchia non annulla la cura più recente");
}
assert.equal(mergeHealthForSync(migrated,legacy,start).riposo,0,"la stessa vecchia copia non riapre il blocco");

/* Azioni realmente condivise da demo e app locale, con salvataggio legacy già esistente. */
for (const pet of ["nina","buddy","cookie"] as const) {
  const storage=new Map<string,string>();
  const backend=createBrowserBackend({getItem:k=>storage.get(k)??null,setItem:(k,v)=>{storage.set(k,v);}});
  const run=<T>(name:string,args:unknown={},id?:string)=>backend.executeAction(name,args,id) as Promise<T>;
  type State={character:string;sleeping:boolean;mind:AnimalMind;bond:Record<string,{points:number}>};
  const {activeId}=await run<{activeId:string}>("profileList");
  await run("profileConfirmName",{id:activeId,name:"Test"},activeId);
  await run("chooseCharacter",{character:pet},activeId);
  const initial=(await run<{state:State}>("getState",{},activeId)).state;
  const now=Date.now();
  const w=withHealth(initial.mind.mondo ?? createWorld(now),pet,{...healthy(),malato:"volo",pills:2});
  await run("animalSync",{mind:{...initial.mind,mondo:w}},activeId);
  const sick=(await run<{state:State}>("getState",{},activeId)).state;
  const result=(await run<{state:State}>("health",{event:"pill"},activeId)).state;
  assert.equal(healthOf(result.mind.mondo,pet).malato,null,`${pet}: guarito`);
  assert.equal(healthOf(result.mind.mondo,pet).riposo,0,`${pet}: nessun timer`);
  assert.equal(result.sleeping,false,`${pet}: non si addormenta forzatamente`);
  assert.equal(result.bond[pet]!.points,sick.bond[pet]!.points,`${pet}: punti invariati`);
  await run("animalSync",{mind:sick.mind},activeId);
  const afterStale=(await run<{state:State}>("getState",{},activeId)).state;
  assert.equal(healthOf(afterStale.mind.mondo,pet).malato,null,`${pet}: copia precedente non annulla la cura`);

  const data=JSON.parse(storage.get("nina-demo-v1")!);
  const row=data.pets[activeId], oldMind=JSON.parse(row.mindJson);
  oldMind.mondo.salute[pet]={...healthy(),pills:3,riposo:now+1_800_000,ciclo:now};
  row.mindJson=JSON.stringify(oldMind);row.sleeping=true;
  storage.set("nina-demo-v1",JSON.stringify(data));
  const loaded=(await run<{state:State}>("getState",{},activeId)).state;
  assert.equal(loaded.sleeping,false,`${pet}: vecchio blocco rimosso`);
  assert.equal(healthOf(loaded.mind.mondo,pet).riposo,0,`${pet}: vecchio timestamp cancellato`);
  await run("animalSync",{mind:oldMind},activeId);
  const afterOld=(await run<{state:State}>("getState",{},activeId)).state;
  assert.equal(afterOld.sleeping,false,`${pet}: la vecchia sync non riaddormenta`);
  assert.equal(healthOf(afterOld.mind.mondo,pet).riposo,0,`${pet}: la vecchia sync non ripristina il blocco`);
}

/* La nanna normale non viene confusa con un vecchio blocco di un altro personaggio. */
{
  const storage=new Map<string,string>();
  const backend=createBrowserBackend({getItem:k=>storage.get(k)??null,setItem:(k,v)=>{storage.set(k,v);}});
  const run=<T>(name:string,args:unknown={},id?:string)=>backend.executeAction(name,args,id) as Promise<T>;
  const {activeId}=await run<{activeId:string}>("profileList");
  await run("profileConfirmName",{id:activeId,name:"Test"},activeId);
  const data=JSON.parse(storage.get("nina-demo-v1")!); const row=data.pets[activeId];
  const mind=JSON.parse(row.mindJson); const now=Date.now();
  mind.mondo = withHealth(mind.mondo ?? createWorld(now),"buddy",{...healthy(),pills:3,riposo:now+1_800_000});
  row.mindJson=JSON.stringify(mind); row.sleeping=true; row.character="nina"; storage.set("nina-demo-v1",JSON.stringify(data));
  const result=(await run<{state:{sleeping:boolean;mind:AnimalMind}}>("getState",{},activeId)).state;
  assert.equal(result.sleeping,true,"la nanna volontaria dell'altro personaggio resta");
  assert.equal(healthOf(result.mind.mondo,"buddy").riposo,0,"si migra anche il personaggio non attivo");
}
console.log("✓ Cure: nessun blocco nuovo, migrazione legacy e sync obsolete");
