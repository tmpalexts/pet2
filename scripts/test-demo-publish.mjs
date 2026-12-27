import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {publishDemoBuild} from './lib/publish-demo.mjs';
const root=fs.mkdtempSync(path.join(os.tmpdir(),'pet2-demo-'));
try {
 const dest=path.join(root,'docs'), stage=path.join(root,'stage');
 fs.mkdirSync(path.join(dest,'assets'),{recursive:true});fs.writeFileSync(path.join(dest,'assets','old.js'),'old');
 fs.writeFileSync(path.join(dest,'index.html'),'old index');fs.writeFileSync(path.join(dest,'pose.html'),'old pose');fs.writeFileSync(path.join(dest,'extra.md'),'untouched');
 fs.mkdirSync(path.join(stage,'assets'),{recursive:true});fs.writeFileSync(path.join(stage,'assets','new.js'),'new');fs.writeFileSync(path.join(stage,'index.html'),'new index');
 assert.throws(()=>publishDemoBuild(stage,dest),/incompleta/);
 assert.equal(fs.readFileSync(path.join(dest,'index.html'),'utf8'),'old index');assert.ok(fs.existsSync(path.join(dest,'assets','old.js')));
 fs.writeFileSync(path.join(stage,'pose.html'),'new pose');
 const rename=fs.renameSync;
 try {fs.renameSync=(from,to)=>{if(from===path.join(stage,'pose.html'))throw new Error('errore simulato');return rename(from,to);};assert.throws(()=>publishDemoBuild(stage,dest),/errore simulato/);} finally {fs.renameSync=rename;}
 assert.equal(fs.readFileSync(path.join(dest,'index.html'),'utf8'),'old index');
 assert.equal(fs.readFileSync(path.join(dest,'pose.html'),'utf8'),'old pose');
 assert.ok(fs.existsSync(path.join(dest,'assets','old.js')),'asset precedenti ripristinati');
 // I file mossi nella prima prova sono stati rimossi durante il rollback: rigenera lo staging.
 fs.rmSync(stage,{recursive:true,force:true});fs.mkdirSync(path.join(stage,'assets'),{recursive:true});
 fs.writeFileSync(path.join(stage,'assets','new.js'),'new');fs.writeFileSync(path.join(stage,'index.html'),'new index');fs.writeFileSync(path.join(stage,'pose.html'),'new pose');
 publishDemoBuild(stage,dest);
 assert.equal(fs.readFileSync(path.join(dest,'index.html'),'utf8'),'new index');assert.equal(fs.readFileSync(path.join(dest,'pose.html'),'utf8'),'new pose');
 assert.ok(fs.existsSync(path.join(dest,'assets','new.js')));assert.ok(!fs.existsSync(path.join(dest,'assets','old.js')));
 assert.equal(fs.readFileSync(path.join(dest,'extra.md'),'utf8'),'untouched');assert.ok(fs.existsSync(path.join(dest,'.nojekyll')));
 console.log('✓ Pubblicazione demo: build incompleta non cancella la versione precedente');
} finally {fs.rmSync(root,{recursive:true,force:true});}
