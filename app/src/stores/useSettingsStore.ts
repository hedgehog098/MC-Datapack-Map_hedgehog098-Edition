import { Identifier } from "deepslate";
import { defineStore } from "pinia";
import { computed, ref, watch, watchEffect } from "vue";
import { useI18n } from "vue-i18n";
import { useDatapackStore } from "./useDatapackStore.js";
import { EventTracker } from "../util/EventTracker.js";
import { parseSeed, updateUrlParam, versionMetadata } from "../util.js";

import { readPreference, writePreference } from "../util/preferences.js";

export const useSettingsStore = defineStore('settings', () => {
    const defaults = {
        mc_version: "26_2",
        world_preset: "minecraft:normal",
        dimension: "minecraft:overworld",
        seed: "0"
    }

    const uri = window.location.search.substring(1)
    const saved = readPreference<Record<string, string>>('world', {})
    const validSaved = Object.fromEntries(Object.entries(saved ?? {}).filter(([key, value]) =>
        key in defaults && typeof value === 'string' && (key !== 'world_preset' && key !== 'dimension' || /^[a-z0-9_.-]+:[a-z0-9_./-]+$/.test(value))))
    const params = {...defaults, ...validSaved, ...Object.fromEntries(new URLSearchParams(uri))}

    if (versionMetadata[params.mc_version] === undefined){
        params.mc_version = defaults.mc_version
        updateUrlParam('mc_version')
    }

    const i18n = useI18n()

    const collator = computed(() => new Intl.Collator(i18n.locale.value.replace('_','-')))
    
    const dev_mode = ref(readPreference<boolean>('dev-mode', false) === true)
    const mc_version = ref(versionMetadata[params.mc_version] ? params.mc_version : defaults.mc_version)
    const world_preset = ref(Identifier.parse(params.world_preset))
    const dimension = ref(Identifier.parse(params.dimension))
    const showNetherCoordinates = ref(readPreference<boolean>('route-nether-coordinates', false) === true)
    const isOverworld = computed(() => dimension.value.toString() === 'minecraft:overworld')
    watch(showNetherCoordinates, value => writePreference('route-nether-coordinates', value))
    const seed = ref(parseSeed(params.seed))

    watch([mc_version, world_preset, dimension, seed], () => {
        writePreference('world', {mc_version: mc_version.value, world_preset: world_preset.value.toString(), dimension: dimension.value.toString(), seed: seed.value.toString()})
    }, {immediate: true, flush: 'sync'})
    watch(dev_mode, value => writePreference('dev-mode', value))
    watch(i18n.locale, value => writePreference('language', value), {immediate: true})

    const datapackStore = useDatapackStore()

    watch(mc_version, (new_version) => {
        updateUrlParam('mc_version', new_version, defaults.mc_version)
        EventTracker.track(`change_version/${new_version}`)
    })

    watch(world_preset, (new_preset) => {
        updateUrlParam('world_preset', new_preset.toString(), defaults.world_preset)
        EventTracker.track(`change_world_preset`)
    })

    watch(dimension, (new_dimension) => {
        updateUrlParam('dimension', new_dimension.toString(), defaults.dimension)
        EventTracker.track(`change_dimension`)
    })

    watch(dev_mode, (new_dev_mode) => {
        EventTracker.track(`change_dev_mode/${new_dev_mode}`)
    })

    watch(seed, (new_seed) => {
        updateUrlParam('seed', `${new_seed}`)
    })

    datapackStore.$subscribe(async () => {
        if ((await datapackStore.world_presets)?.findIndex((id) => id.toString() === world_preset.value.toString()) === -1) {
            world_preset.value = (await datapackStore.world_presets)[0]
        }

        if ((await datapackStore.dimensions)?.findIndex((id) => id.toString() === dimension.value.toString()) === -1) {
            dimension.value = (await datapackStore.dimensions)[0]
        }
    })

    watchEffect(() => {
        document.dir = i18n.t('locale.text_direction','ltr')
        document.documentElement.lang = i18n.locale.value
    })

    function getLocalizedName(type: string, id: Identifier, path_only: boolean){
        const fallbackString = path_only ? id.path : id.toString()
        if (dev_mode.value){
            return fallbackString
        }
        return i18n.t(`minecraft.${type}.${id.namespace}.${id.path.replace('/','.')}`, fallbackString)
    }


    return {showNetherCoordinates, isOverworld, mc_version, world_preset, dimension, seed, collator, dev_mode, getLocalizedName}
})
