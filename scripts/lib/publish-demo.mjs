import fs from 'node:fs';
import path from 'node:path';

/** Sostituisce solo asset e pagine compilate. Se la pubblicazione fallisce, ripristina il vecchio output. */
export function publishDemoBuild(stage, out) {
  const names=['assets','index.html','pose.html'];
  for (const name of names) {
    const target=path.join(stage,name);
    if (!fs.existsSync(target) || (name === 'assets' ? !fs.statSync(target).isDirectory() : !fs.statSync(target).isFile())) {
      throw new Error(`Demo incompleta: manca ${name}; la versione precedente resta intatta.`);
    }
  }
  fs.mkdirSync(out,{recursive:true});
  const backup=fs.mkdtempSync(path.join(path.dirname(out),'.demo-backup-'));
  const old=[],installed=[];
  try {
    for(const name of names) {
      const target=path.join(out,name), source=path.join(stage,name), previous=path.join(backup,name);
      if(fs.existsSync(target)) {fs.renameSync(target,previous);old.push(name);}
      fs.renameSync(source,target);installed.push(name);
    }
    fs.writeFileSync(path.join(out,'.nojekyll'),'');
  } catch(error) {
    const failures=[];
    for(const name of installed.reverse()) try {fs.rmSync(path.join(out,name),{recursive:true,force:true});} catch(e) {failures.push(String(e));}
    for(const name of old.reverse()) try {fs.renameSync(path.join(backup,name),path.join(out,name));} catch(e) {failures.push(String(e));}
    if(failures.length) throw new Error(`Pubblicazione interrotta; ripristino incompleto in ${backup}: ${failures.join('; ')}`,{cause:error});
    fs.rmSync(backup,{recursive:true,force:true});
    throw error;
  }
  fs.rmSync(backup,{recursive:true,force:true});
}
