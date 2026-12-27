import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({headless:true});
try {
 const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'}); const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.PET2_DEMO_URL || 'http://127.0.0.1:5174/');
 await page.getByTestId('gate-species-nina').waitFor();await page.locator('input[name="name"]').fill('Tester');
 await page.getByRole('button',{name:'Inizia a giocare!'}).click();await page.getByTestId('first-minute-skip').click();
 await page.waitForFunction(()=>{const d=JSON.parse(localStorage.getItem('nina-demo-v1')||'{}');return !!d.pets?.[d.active]?.mindJson});
 await page.addInitScript(()=>{
   if(sessionStorage.getItem('habit-injected'))return;
   const d=JSON.parse(localStorage.getItem('nina-demo-v1')||'{}'),r=d.pets?.[d.active];if(!r)return;
   const m=JSON.parse(r.mindJson);m.mondo.preferenze.nina={food:'pesce',foodKnown:true,game:'pallina',gameKnown:true,gameWins:{pallina:2}};
   r.mindJson=JSON.stringify(m);localStorage.setItem('nina-demo-v1',JSON.stringify(d));sessionStorage.setItem('habit-injected','1');
 });
 await page.reload({waitUntil:'domcontentloaded'});await page.getByTestId('open-moments').click({timeout:15000});
 await page.getByTestId('habit-behavior').getByText(/giocare da solo/).waitFor();
 await page.getByTestId('reset-habits').click();await page.getByTestId('confirm-reset-habits').click();
 await page.getByTestId('habit-behavior').getByText(/Dopo due vittorie/).waitFor();
 await page.waitForTimeout(3000);await page.reload({waitUntil:'domcontentloaded'});
 await page.getByTestId('open-moments').click({timeout:15000});await page.getByTestId('habit-behavior').getByText(/Dopo due vittorie/).waitFor();
 const data=await page.evaluate(()=>{const d=JSON.parse(localStorage.getItem('nina-demo-v1'));return JSON.parse(d.pets[d.active].mindJson).mondo.preferenze.nina});
 assert.ok(data.habitEpoch>0);assert.equal(data.gameKnown,false);assert.equal(data.foodKnown,true);assert.deepEqual(errors,[]);
 console.log('✓ Abitudini: spiegazione, reset e persistenza nel browser');
} finally {await browser.close();}
