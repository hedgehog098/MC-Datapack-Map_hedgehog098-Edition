<script setup lang="ts">
import { onBeforeMount, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import Collapsable from './components/Collapsable.vue';
import MainMap from './components/MainMap.vue';
import Sidebar from './components/Sidebar.vue';
import { useLoadedDimensionStore } from './stores/useLoadedDimensionStore';
import { useUiStore } from './stores/useUiStore';
import Popup from './components/Popup.vue';
import ModrinthMenu from './components/modrinth/ModrinthMenu.vue';

const { t } = useI18n()
const loaded = ref(false)

const uiStore = useUiStore()

const loadedDimensionStore = useLoadedDimensionStore()
// Re-open the pack sources on retry, including failed ZIP download promises.
const retryWorld = () => window.location.reload()
onBeforeMount(async () => {
  try {
    await loadedDimensionStore.reload()
    loaded.value = true
  } catch (error) {
    console.error('World load failed', error)
  }
})

</script>

<template>
  <div class="layout" v-if="loaded">
    <Collapsable>
      <Sidebar />
    </Collapsable>
    <MainMap />
  </div>
  <div class="layout loading" v-else>
    <div v-if="loadedDimensionStore.loadError" class="load-error" role="alert">
      <p>{{ t('local.visibility.worldError') }}</p>
      <button @click="retryWorld">{{ t('menu.reload_datapacks.title') }}</button>
    </div>
    <p v-else>Loading...</p>
  </div>
</template>

<style scoped>
.layout {
  width: 100%;
  height: 100%;
  display: flex;
}

.loading{
  font-size: 5rem;
  color: white;
  align-items: center;
  justify-content: center;
}

.load-error { font-size: 1rem; text-align: center; }

p{
  height: fit-content;
}
</style>
