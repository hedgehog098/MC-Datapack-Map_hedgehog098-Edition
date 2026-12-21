import {launchBrowser, DEV_URL, PREVIEW_URL} from './helpers.mjs'
import assert from 'node:assert/strict'
const browser = await launchBrowser()
try {
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/mcicons/**',async request=>{await new Promise(r=>setTimeout(r,1000));await request.abort()})
 await page.goto(DEV_URL)
 await page.locator('.coordinate-jump').waitFor({timeout:60000})
 const state=fn=>page.locator('#map').evaluate((el,code)=>new Function('s',`return (${code})(s)`)(el.__vueParentComponent.setupState),fn.toString())
 await state(s=>{s.searchStore.structures.add('minecraft:village_plains');s.searchStore.priorities['minecraft:village_plains']='high';s.map.setZoom(-3,{animate:false})})
 await page.locator('.image-loading').waitFor({timeout:30000})
 await page.waitForFunction(()=>document.querySelector('#map').__vueParentComponent.setupState.imageErrors>0)
 assert.match(await page.locator('.info.unsupported').innerText(),/图片失败/)
 await state(s=>{s.searchStore.structures.clear()})
 await page.waitForTimeout(250)
 assert.equal(await state(s=>s.imageLoading),0);assert.equal(await state(s=>s.imageErrors),0)
 // The finite concentric-ring placement also works, independent of visible icon selection.
 await state(s=>{s.routeStore.selected=['minecraft:stronghold'];s.routeStore.limit=4;s.routeStore.radius=10000;void s.routeStore.start()})
 await page.waitForFunction(()=>!document.querySelector('#map').__vueParentComponent.setupState.routeStore.running,null,{timeout:120000})
 const rare=await state(s=>({count:s.routeStore.results.length,status:s.routeStore.status,error:s.routeStore.error,stops:s.routeStore.results.map(p=>({...p}))}))
 assert.equal(rare.error,'');assert.equal(rare.count,4);assert.equal(rare.status,'limit')
 assert.ok(rare.stops.every(p=>p.id==='minecraft:stronghold'&&Math.hypot(p.x,p.z)<=10000))
 await page.evaluate(async()=>{
  const source=await (await fetch('/src/util/structures.ts')).text()
  const url=source.match(/from "([^"]*deepslate[^"]*)"/)[1]
  const {WorldgenRegistries,StructureSet}=await import(url)
  const id=WorldgenRegistries.NOISE.keys()[0], setId=StructureSet.REGISTRY.keys()[0]
  window.registryCheck={WorldgenRegistries,StructureSet,id,setId,noise:WorldgenRegistries.NOISE.get(id),set:StructureSet.REGISTRY.get(setId)}
 })
 // Coalesce rapid seed reloads and publish only the final loaded registry.
 await state(s=>{s.settingsStore.seed=1n;s.settingsStore.seed=2n;s.settingsStore.seed=3n})
 await page.waitForFunction(()=>{const s=document.querySelector('#map').__vueParentComponent.setupState;return !s.loadedDimensionStore.loading&&s.loadedDimensionStore.revision>=2},null,{timeout:60000})
 assert.equal(await page.evaluate(()=>{const c=window.registryCheck;return c.noise===c.WorldgenRegistries.NOISE.get(c.id)}),true)
 assert.equal(await page.evaluate(()=>{const c=window.registryCheck;return c.set===c.StructureSet.REGISTRY.get(c.setId)}),false)
 await state(s=>{s.routeStore.selected=['minecraft:village_plains'];s.routeStore.limit=1;void s.routeStore.start()})
 await page.waitForFunction(()=>!document.querySelector('#map').__vueParentComponent.setupState.routeStore.running,null,{timeout:60000})
 assert.equal(await state(s=>s.routeStore.error),'')
 assert.equal(await state(s=>s.routeStore.results.length),1)
 await page.evaluate(async()=>{
  const stores=document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s
  stores.get('datapacks').invalidateRegistries()
  await stores.get('loaded_dimension').reload()
 })
 assert.equal(await page.evaluate(()=>{const c=window.registryCheck;return c.noise===c.WorldgenRegistries.NOISE.get(c.id)}),false)
 const failure = await page.evaluate(async()=>{
  const stores=document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s
  const packs=stores.get('datapacks'), world=stores.get('loaded_dimension')
  const composite=packs.composite_datapack, original=composite.getIds
  composite.getIds=function(location){
   if(location.location==='worldgen/biome') throw Error('biome enumeration failed')
   return original.call(this,location)
  }
  packs.invalidateRegistries()
  let timer
  const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('reload did not settle')),15000)})
  try { await Promise.race([world.reload(),timeout]); return {} }
  catch(error) { return {message:error.message, loading:world.loading, failed:world.loadError} }
  finally { clearTimeout(timer); composite.getIds=original }
 })
 assert.deepEqual(failure,{message:'biome enumeration failed',loading:false,failed:true})
 await state(s=>s.loadedDimensionStore.reload())
 assert.equal(await state(s=>s.loadedDimensionStore.loadError),false)
 const startup = await browser.newPage()
 await startup.route('**/vanilla_datapacks/*.zip', r => r.abort(), {times:1})
 await startup.goto(DEV_URL)
 await startup.getByRole('alert').getByRole('button',{name:'重载包'}).click()
 await startup.locator('.coordinate-jump').waitFor({timeout:60000})
 await startup.close()
 assert.deepEqual(errors,[])
 console.log(JSON.stringify({passed:true,checks:['pending icon image notice','failed icon image notice','removed icon status cleanup','sparse concentric-ring structures','rapid seed changes followed by valid search','registry enumeration rejection and retry','startup retry after vanilla ZIP download failure'],rare,errors}))
} finally {await browser.close()}
