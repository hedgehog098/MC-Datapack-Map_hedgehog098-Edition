import type {RouteMemory} from './structureRoutes.js'

async function fingerprint(value: unknown): Promise<string> {
    const bytes = new TextEncoder().encode(JSON.stringify(value))
    const digest = await crypto.subtle.digest('SHA-256', bytes)
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
}

/** Export the saved snapshot, never the currently selected world or displayed Nether coordinates. */
export async function exportRoute(memory: RouteMemory) {
    const snapshot: RouteMemory = JSON.parse(JSON.stringify(memory))
    const world = JSON.parse(snapshot.world)
    if (!Array.isArray(world) || world.length !== 5 ||
        !world.slice(0, 4).every(v => typeof v === 'string' && v.length > 0) ||
        !/^-?\d+$/.test(world[1]) || !Array.isArray(world[4]) ||
        !Number.isFinite(snapshot.created) || !Number.isFinite(snapshot.origin?.x) || !Number.isFinite(snapshot.origin?.z) ||
        !Array.isArray(snapshot.stops) || !snapshot.stops.every(p => typeof p.id === 'string' && p.id.length > 0 && Number.isFinite(p.x) && Number.isFinite(p.z))) {
        throw new Error('Invalid route memory')
    }
    const [versionKey, seed, dimension, preset, datapackSources] = world
    const worldId = `world-${await fingerprint(world)}`
    const stops = await Promise.all(snapshot.stops.map(async (p, index) => ({
        order: index + 1,
        id: `structure-${await fingerprint([worldId, p.id, p.x, p.z])}`,
        structureType: p.id,
        x: p.x,
        z: p.z,
    })))
    const origin = {x: snapshot.origin.x, z: snapshot.origin.z}
    return {
        schemaVersion: 1,
        routeId: `route-${await fingerprint([worldId, snapshot.created, origin, stops])}`,
        createdAt: new Date(snapshot.created).toISOString(),
        world: {
            id: worldId,
            identityKind: 'generation-settings-fingerprint',
            minecraftVersion: versionKey.replaceAll('_', '.'),
            versionKey,
            seed,
            dimension,
            preset,
            datapackSources,
        },
        coordinates: {
            unit: 'block',
            dimension,
            kind: 'predicted-structure-generation-point',
            verifiedInGame: false,
        },
        origin,
        routeKind: 'open',
        stops,
    }
}
