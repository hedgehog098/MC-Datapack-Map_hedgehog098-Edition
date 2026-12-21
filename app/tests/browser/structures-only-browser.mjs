import {launchBrowser, DEV_URL} from './helpers.mjs'
import assert from 'node:assert/strict'
const browser=await launchBrowser()
try {
 const page=await browser.newPage(), errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(DEV_URL)
 await page.locator('.coordinate-jump').waitFor({timeout:60000})
 const state=fn=>page.locator('#map').evaluate((el,code)=>new Function('s',`return (${code})(s)`)(el.__vueParentComponent.setupState),fn.toString())
 const toggle=page.getByRole('button',{name:'仅显示结构（停止群系底图计算）',exact:true})
 const before=await state(s=>({x:s.map.getCenter().lng,z:s.map.getCenter().lat,zoom:s.map.getZoom()}))
 await state(s=>{window.oldLayer=s.biomeLayer;s.searchStore.structures.add('minecraft:village_plains');s.searchStore.priorities['minecraft:village_plains']='high'})
 await toggle.click()
 assert.equal(await page.locator('canvas.leaflet-tile').count(),0)
 assert.equal(await page.evaluate(()=>window.oldLayer.workers.length),0)
 assert.equal(await state(s=>s.biomeLayer===undefined),true)
 await page.waitForFunction(()=>document.querySelector('.leaflet-marker-icon'))
 assert.deepEqual(await state(s=>({x:s.map.getCenter().lng,z:s.map.getCenter().lat,zoom:s.map.getZoom()})),before)
 await page.reload()
 await page.locator('.coordinate-jump').waitFor({timeout:60000})
 assert.equal(await toggle.getAttribute('aria-pressed'),'true')
 assert.equal(await state(s=>s.biomeLayer===undefined),true)
 for(let i=0;i<3;i++) {
  await toggle.click()
  await page.waitForFunction(()=>[...document.querySelectorAll('canvas.leaflet-tile')].some(c=>c.getContext('2d').getImageData(128,128,1,1).data[3]>0),null,{timeout:60000})
  assert.ok(await state(s=>s.biomeLayer.workers.length)>0)
  await toggle.click()
  assert.equal(await page.locator('canvas.leaflet-tile').count(),0)
 }
 assert.deepEqual(errors,[])
 console.log('PASS: workers released, tiles removed, view preserved, mode persisted, repeated biome rendering restored')
}finally{await browser.close()}
