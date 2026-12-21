import {test} from 'node:test'
import assert from 'node:assert/strict'
import {exportRoute} from '../../src/util/routeExport.ts'
const memory=()=>({world:JSON.stringify(['26_2','471480205331863603','minecraft:overworld','minecraft:normal',[['vanilla'],['zip','world.zip',12,34]]]),created:1700000000000,origin:{x:0,z:-1},stops:[{id:'terralith:mage_tower_spring',x:-9,z:17},{id:'minecraft:village_plains',x:88,z:-8}]})
test('route export preserves saved world, exact seed and original visit order without inventing geometry',async()=>{
 const m=memory(),before=structuredClone(m),result=await exportRoute(m)
 assert.deepEqual(m,before)
 assert.equal(result.schemaVersion,1)
 assert.equal(result.world.seed,'471480205331863603')
 assert.equal(result.world.minecraftVersion,'26.2')
 assert.equal(result.coordinates.dimension,'minecraft:overworld')
 assert.equal(result.coordinates.kind,'predicted-structure-generation-point')
 assert.equal(result.coordinates.verifiedInGame,false)
 assert.deepEqual(result.stops.map(p=>[p.order,p.structureType,p.x,p.z]),[[1,'terralith:mage_tower_spring',-9,17],[2,'minecraft:village_plains',88,-8]])
 for(const p of result.stops) for(const field of ['y','boundingBox','entrance','waypoints']) assert.equal(field in p,false)
 assert.deepEqual(await exportRoute(m),result)
})
test('stable structure IDs survive reordering; routes and worlds remain distinct',async()=>{
 const m=memory(),a=await exportRoute(m)
 m.stops.reverse();m.created++
 const b=await exportRoute(m)
 assert.equal(a.world.id,b.world.id);assert.notEqual(a.routeId,b.routeId)
 assert.equal(a.stops[0].id,b.stops[1].id)
 m.world=m.world.replace('minecraft:overworld','minecraft:the_nether')
 const c=await exportRoute(m)
 assert.notEqual(b.world.id,c.world.id);assert.notEqual(b.stops[0].id,c.stops[0].id)
})
test('export freezes input before hashing and refuses corrupt world metadata',async()=>{
 const m=memory(),promise=exportRoute(m);m.stops[0].x=999
 assert.equal((await promise).stops[0].x,-9)
 for(const world of ['bad','[]',JSON.stringify(['26_2',471480205331863603,'minecraft:overworld','minecraft:normal',[]])]) await assert.rejects(exportRoute({...memory(),world}))
})
