import {launchBrowser, DEV_URL} from './helpers.mjs'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const browser=await launchBrowser()
const world=JSON.stringify(['26_2','471480205331863603','minecraft:overworld','minecraft:normal',[['vanilla']]])
const memories=[{world,created:1700000000000,origin:{x:100,z:-100},stops:[{id:'terralith:mage_tower_spring',x:-9,z:17},{id:'minecraft:village_plains',x:80,z:-8}]},{world:world.replace('471480205331863603','-123'),created:1699999999000,origin:{x:0,z:0},stops:[{id:'minecraft:igloo',x:0,z:0}]}]
try {
 const page=await browser.newPage({acceptDownloads:true}),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(m=>{if (!sessionStorage.getItem('memory-fixture')) {localStorage.setItem('mc-datapack-map:v1:route-memory',JSON.stringify(m));sessionStorage.setItem('memory-fixture','1')};localStorage.setItem('mc-datapack-map:v1:route-nether-coordinates','true')},memories)
 await page.goto(DEV_URL)
 await page.locator('.coordinate-jump').waitFor({timeout:60000})
 await page.locator('.route-search > summary').click()
 await page.locator('.memories > summary').click()
 assert.equal(await page.locator('.export-route').count(),2)
 const before=await page.evaluate(()=>localStorage.getItem('mc-datapack-map:v1:route-memory'))
 async function download(index){
  const pending=page.waitForEvent('download')
  await page.locator('.export-route').nth(index).click()
  const file=await pending
  assert.equal(file.suggestedFilename(),'route.json')
  const result=JSON.parse(await readFile(await file.path(),'utf8'))
  await file.delete()
  return result
 }
 const a=await download(0),b=await download(0),c=await download(1)
 assert.deepEqual(a,b)
 assert.equal(a.world.seed,'471480205331863603')
 assert.equal(a.stops[0].x,-9);assert.equal(a.stops[0].z,17)
 assert.deepEqual(a.stops.map(p=>p.structureType),memories[0].stops.map(p=>p.id))
 assert.equal(c.world.seed,'-123');assert.notEqual(c.routeId,a.routeId)
 assert.equal(await page.evaluate(()=>localStorage.getItem('mc-datapack-map:v1:route-memory')),before)
 page.once('dialog',dialog=>dialog.dismiss())
 await page.locator('.delete-memory').first().click()
 assert.equal(await page.locator('.memory').count(),2)
 assert.equal(await page.evaluate(()=>localStorage.getItem('mc-datapack-map:v1:route-memory')),before)
 page.once('dialog',dialog=>dialog.accept())
 await page.locator('.delete-memory').first().click()
 assert.equal(await page.locator('.memory').count(),1)
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mc-datapack-map:v1:route-memory'))),[memories[1]])
 await page.reload()
 await page.locator('.coordinate-jump').waitFor({timeout:60000})
 assert.equal(await page.locator('.memory').count(),1)
 for(const dimension of ['minecraft:the_nether','minecraft:the_end','minecraft:overworld']) {
  const select=page.getByLabel('维度',{exact:true})
  const index=await select.locator('option').evaluateAll((options,d)=>options.findIndex(o=>o._value.toString()===d),dimension)
  assert.ok(index>=0)
  await select.selectOption({index})
  await page.waitForFunction(d=>JSON.parse(localStorage.getItem('mc-datapack-map:v1:world')).dimension===d,dimension)
  await page.goto(DEV_URL)
  await page.locator('.coordinate-jump').waitFor({timeout:60000})
  assert.equal(await page.getByLabel('维度',{exact:true}).locator('option:checked').evaluate(o=>o._value.toString()),dimension)
 }
 assert.deepEqual(errors,[])
 console.log('PASS route.json downloads: original world, order, stable IDs, both memories, unchanged storage')
}finally{await browser.close()}
