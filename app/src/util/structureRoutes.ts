export type Point = {x: number, z: number}
export type RouteStop = Point & {id: string}
export type RouteMemory = {world: string, created: number, origin: Point, stops: RouteStop[]}
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const stopKey = (p: RouteStop) => `${p.id}|${p.x}|${p.z}`
export function rememberedKeys(memories: RouteMemory[], world: string): Set<string> {
    return new Set(memories.filter(m => m.world === world).flatMap(m => m.stops.map(stopKey)))
}
export function rememberRun(memories: RouteMemory[], run: RouteMemory): RouteMemory[] {
    return run.stops.length ? [run, ...memories].slice(0, 2) : memories
}
export function routeLength(origin: Point, stops: Point[]): number {
    let previous = origin, length = 0
    for (const stop of stops) { length += distance(previous, stop); previous = stop }
    return length
}
// Open route from a fixed starting point. Nearest neighbour followed by 2-opt;
// this is a TSP heuristic, not a guarantee of the global optimum.
export function optimizeRoute(origin: Point, stops: RouteStop[]): RouteStop[] {
    const remaining = [...stops], route: RouteStop[] = []
    let previous = origin
    while (remaining.length) {
        let best = 0
        for (let i = 1; i < remaining.length; i++) if (distance(previous, remaining[i]) < distance(previous, remaining[best])) best = i
        previous = remaining.splice(best, 1)[0]
        route.push(previous as RouteStop)
    }
    for (let pass = 0; pass < 30; pass++) {
        let improved = false
        for (let i = 0; i < route.length - 1; i++) for (let j = i + 1; j < route.length; j++) {
            const a = i ? route[i - 1] : origin, b = route[i], c = route[j], d = route[j + 1]
            const oldLength = distance(a, b) + (d ? distance(c, d) : 0)
            const newLength = distance(a, c) + (d ? distance(b, d) : 0)
            if (newLength + 1e-7 < oldLength) {
                route.splice(i, j - i + 1, ...route.slice(i, j + 1).reverse())
                improved = true
            }
        }
        if (!improved) break
    }
    return route
}
export type ScanBounds = {minX: number, minZ: number, maxX: number, maxZ: number}
export function parseSearchBounds(values: {minX: string, maxX: string, minZ: string, maxZ: string}): ScanBounds {
    const number = (value: string, fallback: number) => value.trim() === '' ? fallback : Number(value)
    const bounds = {minX: number(values.minX, -Infinity), maxX: number(values.maxX, Infinity), minZ: number(values.minZ, -Infinity), maxZ: number(values.maxZ, Infinity)}
    for (const key of ['minX', 'maxX', 'minZ', 'maxZ'] as const) {
        if (values[key].trim() && !Number.isFinite(bounds[key])) throw new Error('Invalid coordinate range')
    }
    if (bounds.minX > bounds.maxX || bounds.minZ > bounds.maxZ) throw new Error('Invalid coordinate range')
    return bounds
}
export type ScanProgress = {checked: number, found: number, ring: number}
export type ScanOptions = {origin: Point, radius: number, limit: number, minDistance: number, excluded: Set<string>, bounds?: ScanBounds}
export function* squareRing(ring: number, cells?: ScanBounds): Generator<[number, number]> {
    const minX = Math.max(-ring, cells?.minX ?? -ring), maxX = Math.min(ring, cells?.maxX ?? ring)
    const minZ = Math.max(-ring, cells?.minZ ?? -ring), maxZ = Math.min(ring, cells?.maxZ ?? ring)
    if (minX > maxX || minZ > maxZ) return
    for (let x = minX; x <= maxX; x++) {
        if (minZ === -ring) yield [x, -ring]
        if (ring > 0 && maxZ === ring) yield [x, ring]
    }
    for (let z = Math.max(1 - ring, minZ); z <= Math.min(ring - 1, maxZ); z++) {
        if (minX === -ring) yield [-ring, z]
        if (maxX === ring) yield [ring, z]
    }
}
export async function scanLocations<C>(options: ScanOptions, adapter: {
    candidatePadding?(): number,
    candidates(bounds: ScanBounds): Iterable<C>,
    locate(candidate: C): RouteStop | undefined,
    cancelled(): boolean,
    progress(value: ScanProgress): void
}) {
    const {origin, radius, limit, minDistance, excluded} = options
    if (!Number.isInteger(limit) || limit < 1 || limit > 500 || !Number.isFinite(radius) || radius < 1 || radius > 1000000 || !Number.isFinite(minDistance) || minDistance < 0 || minDistance > radius || !Number.isFinite(origin.x) || !Number.isFinite(origin.z)) throw new Error('Invalid search limits')
    const bounds = options.bounds ?? {minX: -Infinity, maxX: Infinity, minZ: -Infinity, maxZ: Infinity}
    if (Object.values(bounds).some(Number.isNaN) || bounds.minX > bounds.maxX || bounds.minZ > bounds.maxZ) throw new Error('Invalid coordinate range')
    const results: RouteStop[] = [], seen = new Set(excluded)
    const cellSize = 2048
    const centerX = Math.floor(origin.x / cellSize), centerZ = Math.floor(origin.z / cellSize)
    const maxRing = Math.ceil(radius / cellSize) + 1
    let checked = 0, ring = 0, deadline = performance.now() + 8
    const progress = () => adapter.progress({checked, found: results.length, ring: Math.min(radius, (ring + 1) * cellSize)})
    const finish = (reason: 'limit' | 'radius' | 'outsideRange' | 'cancelled') => { progress(); return {stops: results, reason} }
    if (adapter.cancelled()) return finish('cancelled')
    const nearest = {x: Math.max(bounds.minX, Math.min(origin.x, bounds.maxX)), z: Math.max(bounds.minZ, Math.min(origin.z, bounds.maxZ))}
    if (distance(origin, nearest) > radius) return finish('outsideRange')
    const bounded = Object.values(bounds).some(Number.isFinite)
    const padding = bounded ? adapter.candidatePadding?.() ?? 0 : 0
    const cells = {
        minX: Math.floor((bounds.minX - padding) / cellSize) - centerX,
        maxX: Math.floor((bounds.maxX + padding) / cellSize) - centerX,
        minZ: Math.floor((bounds.minZ - padding) / cellSize) - centerZ,
        maxZ: Math.floor((bounds.maxZ + padding) / cellSize) - centerZ,
    }
    for (ring = 0; ring <= maxRing; ring++) for (const [dx, dz] of squareRing(ring, cells)) {
        if (adapter.cancelled()) return finish('cancelled')
        const minX = (centerX + dx) * cellSize, minZ = (centerZ + dz) * cellSize
        const maxX = minX + cellSize - 1, maxZ = minZ + cellSize - 1
        const nearX = Math.max(minX, Math.min(origin.x, maxX)), nearZ = Math.max(minZ, Math.min(origin.z, maxZ))
        if (distance(origin, {x: nearX, z: nearZ}) > radius + 32) continue
        if (minX > 30000000 || minZ > 30000000 || maxX < -30000000 || maxZ < -30000000) continue
        const scanMinX = Math.max(minX, bounds.minX - padding), scanMaxX = Math.min(maxX, bounds.maxX + padding)
        const scanMinZ = Math.max(minZ, bounds.minZ - padding), scanMaxZ = Math.min(maxZ, bounds.maxZ + padding)
        for (const candidate of adapter.candidates({minX: scanMinX, minZ: scanMinZ, maxX: scanMaxX, maxZ: scanMaxZ})) {
            if (adapter.cancelled()) return finish('cancelled')
            const stop = adapter.locate(candidate)
            checked++
            if (stop && stop.x >= bounds.minX && stop.x <= bounds.maxX && stop.z >= bounds.minZ && stop.z <= bounds.maxZ && Math.abs(stop.x) <= 30000000 && Math.abs(stop.z) <= 30000000 && distance(origin, stop) <= radius && !seen.has(stopKey(stop)) && results.every(p => distance(p, stop) >= minDistance)) {
                results.push(stop); seen.add(stopKey(stop))
                if (results.length >= limit) return finish('limit')
            }
            if (performance.now() >= deadline) {
                progress(); await new Promise(resolve => setTimeout(resolve, 0)); deadline = performance.now() + 8
            }
        }
        if (performance.now() >= deadline) {
            progress(); await new Promise(resolve => setTimeout(resolve, 0)); deadline = performance.now() + 8
        }
    }
    return finish('radius')
}
