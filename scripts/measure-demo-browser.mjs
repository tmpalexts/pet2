#!/usr/bin/env node
/* Benchmark locale non invasivo: nessun dato personale, analytics o invio esterno. */
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({headless:true});
try {
  for(const viewport of [{width:390,height:844},{width:1280,height:800}]) {
    const page=await browser.newPage({viewport,serviceWorkers:'block'});
    const start=Date.now(), failures=[];
    page.on('pageerror',e=>failures.push(e.message));
    await page.goto(process.env.PET2_DEMO_URL || 'http://127.0.0.1:5174/',{waitUntil:'domcontentloaded'});
    await page.getByTestId('gate-species-nina').waitFor({state:'visible'});
    const firstScreenMs=Date.now()-start;
    await page.locator('input[name="name"]').fill('Tester');
    await page.getByRole('button',{name:'Inizia a giocare!'}).click();
    await page.getByTestId('first-minute-cuddle').waitFor();
    const gestureMs=Date.now()-start;
    const metrics=await page.evaluate(async()=>{
      const samples=[];let last=performance.now();
      await new Promise(resolve=>{let n=0;function frame(t){samples.push(t-last);last=t;if(++n<120)requestAnimationFrame(frame);else resolve();}requestAnimationFrame(frame);});
      const resources=performance.getEntriesByType('resource');
      const local=resources.filter(r=>new URL(r.name).origin===location.origin);
      const sum=(predicate)=>local.filter(predicate).reduce((a,r)=>a+r.transferSize,0);
      const sorted=samples.filter(x=>x>0).sort((a,b)=>a-b);
      return {localRequests:local.length,externalRequests:resources.length-local.length,jsTransferBytes:sum(r=>/\.js(?:\?|$)/.test(r.name)),cssTransferBytes:sum(r=>/\.css(?:\?|$)/.test(r.name)),allTransferBytes:sum(()=>true),sourceArchiveRequested:resources.some(r=>/nina-sorgenti\.zip/.test(r.name)),frameMedianMs:Math.round(sorted[Math.floor(sorted.length/2)]*10)/10};
    });
    if(failures.length) throw new Error(`Errori pagina: ${failures.join('; ')}`);
    console.log(JSON.stringify({viewport:`${viewport.width}x${viewport.height}`,firstScreenMs,firstGestureAvailableMs:gestureMs,...metrics}));
    await page.close();
  }
} finally {await browser.close();}
