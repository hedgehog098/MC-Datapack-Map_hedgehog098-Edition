import {launchBrowser, PREVIEW_URL} from './helpers.mjs'
import assert from 'node:assert/strict'
const browser=await launchBrowser()
try{
 const page=await browser.newPage()
 await page.goto(new URL('cleanup.html',PREVIEW_URL).href)
 // An older cleanup page could leave version 1 with no object stores.
 await page.evaluate(()=>new Promise((resolve,reject)=>{
  const r=indexedDB.open('keyval-store')
  r.onsuccess=()=>{r.result.close();resolve()};r.onerror=()=>reject(r.error)
 }))
 page.once('dialog',d=>d.accept());await page.locator('#clear').click()
 await page.waitForFunction(()=>document.querySelector('#status').textContent.startsWith('清理完成'))
 await page.evaluate(async()=>{
  localStorage.setItem('mc-datapack-map:v1:world','test');localStorage.setItem('unrelated','keep')
  await caches.open('vanilla-datapack-cache');await caches.open('unrelated')
  const root=await navigator.storage.getDirectory(),file=await root.getFileHandle('test-pack.zip',{create:true})
  await root.getFileHandle('shared-name.zip',{create:true})
  const db=await new Promise(resolve=>{const r=indexedDB.open('keyval-store');r.onupgradeneeded=()=>r.result.createObjectStore('keyval');r.onsuccess=()=>resolve(r.result)})
  await new Promise(resolve=>{const t=db.transaction('keyval','readwrite'),s=t.objectStore('keyval');s.put([{storedInOpfs:true}],'recent-datapacks-meta');s.put([file],'recent-datapacks-handle');s.put([{kind:'zip',file:new File([],'shared-name.zip')}],'active-datapacks-v1');s.put('keep','unrelated');t.oncomplete=resolve});db.close()
 })
 page.once('dialog',d=>d.dismiss());await page.locator('#clear').click()
 assert.equal(await page.evaluate(()=>localStorage.getItem('mc-datapack-map:v1:world')),'test')
 page.once('dialog',d=>d.accept());await page.locator('#clear').click()
 await page.waitForFunction(()=>document.querySelector('#status').textContent.startsWith('清理完成'))
 const result=await page.evaluate(async()=>{
  const db=await new Promise(resolve=>{const r=indexedDB.open('keyval-store');r.onsuccess=()=>resolve(r.result)})
  const values=await new Promise(resolve=>{const r=db.transaction('keyval').objectStore('keyval').getAll();r.onsuccess=()=>resolve(r.result)});db.close()
  let file=false;try{await(await navigator.storage.getDirectory()).getFileHandle('test-pack.zip');file=true}catch{}
  const shared=await (await navigator.storage.getDirectory()).getFileHandle('shared-name.zip')
  return {shared:shared.name,app:localStorage.getItem('mc-datapack-map:v1:world'),other:localStorage.getItem('unrelated'),caches:await caches.keys(),values,file}
 })
 assert.deepEqual(result,{shared:'shared-name.zip',app:null,other:'keep',caches:['unrelated'],values:['keep'],file:false})
 console.log('PASS: cancelled cleanup preserves data; confirmed cleanup removes app settings, IndexedDB records, OPFS copy and cache; unrelated data retained')
}finally{await browser.close()}
