<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { RELEASE_PAGE_URL } from '@shared/constants/APP_LINKS';

const version = ref<string | null>(null);

const handleOpenReleases = () => window.quotaApi.openExternal(RELEASE_PAGE_URL);

onMounted(async () => {
  version.value = await window.quotaApi.getAppVersion();
});
</script>

<template>
  <footer class="app-footer">
    <span v-if="version !== null">AI 額度監控 v{{ version }}</span>
    <a :href="RELEASE_PAGE_URL" class="app-footer__link" @click.prevent="handleOpenReleases">版本紀錄 ↗</a>
  </footer>
</template>

<style scoped lang="scss">
@use '@/assets/styles/abstracts' as *;

.app-footer {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  justify-content: center;
  align-items: center;
  font-family: $custom-font-family-mono;
  font-size: var(--custom-font-size-xs);
  color: var(--custom-color-muted);

  &__link {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
    color: var(--custom-color-accent-text);
  }
}
</style>
