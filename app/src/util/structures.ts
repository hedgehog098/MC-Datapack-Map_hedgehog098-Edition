import { BlockPos, Identifier, Json, Rotation, StructurePoolElement, StructureTemplatePool, WorldgenStructure } from 'deepslate'

const startPools = new WeakMap<WorldgenStructure, string>()

/** Deepslate 0.25 only accepts tags or arrays in a structure's biome holder set. */
export function parseWorldgenStructure(obj: unknown, dimensionPaddingEnabled = true) {
    const root = {...(Json.readObject(obj) ?? {})}
    if (typeof root.biomes === 'string' && !root.biomes.startsWith('#')) {
        root.biomes = [root.biomes]
    }
    if (!dimensionPaddingEnabled) delete root.dimension_padding
    const structure = WorldgenStructure.fromJson(root)
    if (structure instanceof WorldgenStructure.JigsawStructure && typeof root.start_pool === 'string' && !root.start_jigsaw_name) {
        startPools.set(structure, root.start_pool)
    }
    return structure
}

// Maximum horizontal offset of the reported point from its candidate chunk origin.
export function generationPointPadding(structure: WorldgenStructure): number {
    if (!(structure instanceof WorldgenStructure.JigsawStructure)) return 8
    const poolId = startPools.get(structure)
    if (!poolId) return Infinity
    const pool = StructureTemplatePool.REGISTRY.get(Identifier.parse(poolId))
    if (!pool) return Infinity
    let padding = 0
    try {
        for (const {element} of pool.rawTemplates) {
            if (element instanceof StructurePoolElement.EmptyPoolElement) continue
            const [min, max] = element.getBoundingBox(BlockPos.ZERO, Rotation.NONE)
            // Quarter turns swap or negate these axes. Generation truncates the
            // translated midpoint toward zero, so round the offset outwards.
            padding = Math.max(padding, Math.ceil(Math.abs(min[0] + max[0]) / 2), Math.ceil(Math.abs(min[2] + max[2]) / 2))
        }
    } catch {
        // A template with unknown geometry can still be checked by the locator.
        return Infinity
    }
    return padding
}

export function supportedStructure(s: WorldgenStructure): boolean {
    return !(s instanceof WorldgenStructure.MineshaftStructure || s instanceof WorldgenStructure.NetherFossilStructure || s instanceof WorldgenStructure.OceanMonumentStructure || s instanceof WorldgenStructure.RuinedPortalStructure)
}
