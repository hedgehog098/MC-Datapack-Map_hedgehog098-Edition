import {launchBrowser, DEV_URL} from './helpers.mjs'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {basename, join} from 'node:path'
const browser=await launchBrowser()
try {
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.stack)})
 await page.addInitScript(()=>{delete window.showOpenFilePicker;localStorage.setItem('mc-datapack-map:v1:world',JSON.stringify({mc_version:'26_2',seed:'14894165874615341',dimension:'minecraft:overworld',world_preset:'minecraft:normal'}))})
 await page.goto(DEV_URL)
 await page.locator('.coordinate-jump').waitFor({timeout:60000})
 const state=fn=>page.locator('#map').evaluate((el,code)=>new Function('s',`return (${code})(s)`)(el.__vueParentComponent.setupState),fn.toString())
 const files=process.env.DATAPACK_DIR ? ['Terralith_26.2_v2.6.4.zip','Structory_Towers_v1.0.17.zip','Incendium_26.2_v5.5.1.zip'].map(name=>join(process.env.DATAPACK_DIR,name)) : ['tests/fixtures/persistence-fixture.zip']
 for(const path of files) {
  const name=basename(path)
  await page.evaluate(async ({name,base64})=>{
   const {Datapack}=await import('/node_modules/.vite/deps/mc-datapack-loader.js')
   const file=new File([Uint8Array.from(atob(base64),c=>c.charCodeAt(0))],name)
   document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('datapacks').addDatapack(Datapack.fromZipFile(file,107),{kind:'zip',file})
  },{name,base64:(await readFile(path)).toString('base64')})
  await page.waitForTimeout(3000)
  await page.waitForFunction(()=>!document.querySelector('#map').__vueParentComponent.setupState.loadedDimensionStore.loading,null,{timeout:60000})
 }
 await page.reload()
 await page.locator('.coordinate-jump').waitFor({timeout:60000})
 assert.equal(await page.evaluate(async()=>{
  const {takeRestoredDatapacks}=await import('/src/util/datapackPersistence.ts')
  return takeRestoredDatapacks().length
 }),0,'the active store should have consumed the startup file references')
 await state(s=>{s.searchStore.structures.add('minecraft:stronghold');s.searchStore.structures.add('minecraft:fortress')})
 await state(s=>{s.settingsStore.dimension=s.settingsStore.dimension.constructor.parse('minecraft:the_nether')})
 await page.waitForTimeout(5000)
 console.log(await state(s=>({loading:s.markerLoading,total:s.markerTotal,errors:s.markerErrors,revision:s.loadedDimensionStore.revision,worldLoading:s.loadedDimensionStore.loading})))
 assert.equal(await state(s=>s.markerLoading),false)
 assert.equal(await state(s=>s.settingsStore.dimension.toString()),'minecraft:the_nether')
 assert.ok(await state(s=>s.loadedDimensionStore.revision)>=2)
 await state(s=>{s.map.panBy([120,80],{animate:false})})
 await page.waitForTimeout(500)
 assert.equal(await page.locator('.marker-loading').count(),0)
 const painted=await page.locator('canvas.leaflet-tile').evaluateAll(canvases=>canvases.some(c=>c.getContext('2d').getImageData(128,128,1,1).data[3]>0))
 assert.ok(painted,'Nether tiles should render after restoring datapacks')
 // Preparation failures must end the spinner, and a later update must recover.
 await state(s=>{
  const original=s.loadedDimensionStore.getBiomeSource
  s.loadedDimensionStore.getBiomeSource=()=>{throw Error('Injected preparation failure')}
  s.updateMarkers()
  s.loadedDimensionStore.getBiomeSource=original
 })
 assert.equal(await state(s=>s.markerLoading),false)
 assert.equal(await state(s=>s.markerErrors),1)
 await state(s=>s.updateMarkers())
 await page.waitForFunction(()=>!document.querySelector('#map').__vueParentComponent.setupState.markerLoading)
 assert.equal(await state(s=>s.markerErrors),0)
 assert.deepEqual(errors,[])
 console.log('PASS: saved datapacks, dimension switch, painted tiles, marker failure recovery')
} finally {await browser.close()}
