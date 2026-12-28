import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({headless:true});
try {
  const page = await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
  const errors=[]; page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.PET2_DEMO_URL || 'http://127.0.0.1:5174/');
  await page.getByTestId('gate-species-nina').waitFor();
  await page.locator('input[name="name"]').fill('Tester');
  await page.getByRole('button',{name:'Inizia a giocare!'}).click();
  await page.getByTestId('first-minute-skip').click();
  await page.waitForFunction(()=>{const d=JSON.parse(localStorage.getItem('nina-demo-v1')||'{}');return !!d.pets?.[d.active]?.mindJson});
  await page.addInitScript(()=>{
    if (sessionStorage.getItem('test-sick-injected')) return;
    const d=JSON.parse(localStorage.getItem('nina-demo-v1')||'{}');
    if (!d.pets?.[d.active]) return;
    const row=d.pets[d.active], mind=JSON.parse(row.mindJson), bond=JSON.parse(row.bondJson);
    mind.mondo.salute.nina={...(mind.mondo.salute.nina||{}),malato:'volo',pills:2,riposo:0};
    bond.points.nina=7; bond.best={...bond.best,nina:10}; bond.debiti={nina:{meta:10,ritardi:2}};
    row.mindJson=JSON.stringify(mind);row.bondJson=JSON.stringify(bond);row.sleeping=false;
    localStorage.setItem('nina-demo-v1',JSON.stringify(d));sessionStorage.setItem('test-sick-injected','1');
  });
  await page.reload({waitUntil:'domcontentloaded'});
  const pill=page.getByTestId('pill');
  await pill.waitFor({state:'visible',timeout:25000});
  assert.match(await pill.getAttribute('aria-label'),/gratuitamente/);
  await page.getByTestId('health-note').getByText(/gratuita/).waitFor();
  await pill.click();
  await page.waitForFunction(()=>{
    const d=JSON.parse(localStorage.getItem('nina-demo-v1')||'{}'), row=d.pets?.[d.active];
    if(!row)return false;
    const h=JSON.parse(row.mindJson).mondo.salute.nina,b=JSON.parse(row.bondJson);
    return !h.malato && h.riposo===0 && !row.sleeping && b.points.nina===10 && !b.debiti?.nina;
  },null,{timeout:15000});
  await page.addInitScript(()=>{
    if (sessionStorage.getItem('test-legacy-rest')) return;
    const d=JSON.parse(localStorage.getItem('nina-demo-v1')||'{}'), row=d.pets?.[d.active];
    if (!row) return;
    const mind=JSON.parse(row.mindJson);
    mind.mondo.salute.nina={...mind.mondo.salute.nina,pills:3,riposo:Date.now()+1800000};
    row.mindJson=JSON.stringify(mind);row.sleeping=true;
    localStorage.setItem('nina-demo-v1',JSON.stringify(d));sessionStorage.setItem('test-legacy-rest','1');
  });
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>{
    const d=JSON.parse(localStorage.getItem('nina-demo-v1')||'{}'), row=d.pets?.[d.active];
    return row && !row.sleeping && JSON.parse(row.mindJson).mondo.salute.nina.riposo===0;
  },null,{timeout:15000});
  const dock = page.getByRole('navigation', {name:/Cosa vuoi fare con/});
  assert.equal(await dock.locator('button').first().getAttribute('data-testid'), 'food-menu-button');
  assert.equal(await page.getByTestId('groom-button').count(), 0);
  await page.getByTestId('care-menu-button').click();
  await page.getByTestId('care-belly').waitFor({state:'visible'});
  assert(await page.getByTestId('care-belly').isDisabled(), 'i grattini sotto soglia non sono abilitati');
  assert.deepEqual(errors,[]);
  console.log('✓ Cura gratuita, terza pastiglia senza blocco e migrazione nel browser');
} finally { await browser.close(); }
