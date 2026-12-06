<script setup lang="ts">
import { computed } from 'vue';
import type { ThemeMode } from '@shared/types/models/settings.model';
import BaseButton from '@/components/base/BaseButton.vue';
import BaseSyncIcon from '@/components/base/BaseSyncIcon.vue';
import ThemeModeSwitcher from '@/components/quota/ThemeModeSwitcher.vue';

const props = defineProps<{
  liveCount: number
  totalCount: number
  syncedAtText: string
  isSyncing: boolean
}>();

const emit = defineEmits<{
  sync: []
  hide: []
  openAlertSettings: []
}>();

const themeMode = defineModel<ThemeMode>('themeMode', { required: true });

const hasLiveSource = computed(() => props.liveCount > 0);
</script>

<template>
  <header class="app-header">
    <div class="app-header__brand">
      <div class="app-header__logo">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
          <path d="M4 18V12" /><path d="M9 18V8" /><path d="M14 18v-4" /><path d="M19 18V5" />
        </svg>
      </div>
      <div class="app-header__titles">
        <span class="app-header__eyebrow">QUOTA // MONITOR</span>
        <h1 class="app-header__title">AI 額度監控</h1>
      </div>
    </div>

    <div class="app-header__actions">
      <span class="app-header__sync-status" aria-live="polite">
        <span class="app-header__dot" :class="{ 'app-header__dot--live': hasLiveSource }" />
        {{ liveCount }}/{{ totalCount }} 來源連線 · {{ isSyncing ? '同步中…' : syncedAtText }}
      </span>
      <ThemeModeSwitcher v-model="themeMode" />
      <BaseButton @click="emit('openAlertSettings')">通知設定</BaseButton>
      <BaseButton @click="emit('hide')">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="2" /><path d="M14 16h4" /><path d="M12 8v5" /><path d="M9.5 10.5L12 13l2.5-2.5" />
        </svg>
        縮到系統匣
      </BaseButton>
      <BaseButton variant="accent" :is-disabled="isSyncing" @click="emit('sync')">
        <BaseSyncIcon :is-spinning="isSyncing" />
        {{ isSyncing ? '同步中' : '立即同步' }}
      </BaseButton>
    </div>
  </header>
</template>

<style scoped lang="scss">
@use '@/assets/styles/abstracts' as *;

.app-header {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 1.25rem;
  border-bottom: 1px solid var(--custom-color-line);

  &__brand {
    display: flex;
    gap: 0.875rem;
    align-items: center;
  }

  &__logo {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 2.75rem;
    height: 2.75rem;
    border: 1px solid var(--custom-color-line-hi);
    border-radius: var(--custom-radius-md);
    background-color: var(--custom-color-panel);
    color: var(--custom-color-accent);
  }

  &__titles {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  &__eyebrow {
    font-family: $custom-font-family-mono;
    font-size: var(--custom-font-size-xs);
    letter-spacing: 0.18em;
    color: var(--custom-color-muted);
  }

  &__title {
    font-size: var(--custom-font-size-2xl);
    font-weight: 700;
    letter-spacing: -0.01em;
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.625rem;
    align-items: center;
  }

  &__sync-status {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    height: var(--custom-control-height-sm);
    padding: 0 0.75rem;
    border: 1px solid var(--custom-color-line);
    border-radius: 8px;
    background-color: var(--custom-color-panel);
    font-family: $custom-font-family-mono;
    font-size: var(--custom-font-size-sm);
    color: var(--custom-color-body);
  }

  &__dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background-color: var(--custom-color-muted);
  }

  &__dot--live {
    background-color: var(--custom-color-accent);
    box-shadow: 0 0 8px var(--custom-color-accent);
  }
}
</style>
