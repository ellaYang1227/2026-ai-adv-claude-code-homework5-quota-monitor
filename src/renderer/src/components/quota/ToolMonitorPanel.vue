<script setup lang="ts">
import { computed } from 'vue';
import { PROVIDER_META, PROVIDER_ORDER } from '@shared/constants/PROVIDER_META';
import { ProviderStatus } from '@shared/types/models/quota.model';
import type { ProviderId } from '@shared/types/models/quota.model';
import BaseButton from '@/components/base/BaseButton.vue';
import BaseStatusChip from '@/components/base/BaseStatusChip.vue';
import BaseSwitch from '@/components/base/BaseSwitch.vue';
import type { ProviderView } from '@/types/quota-view.types';

const props = defineProps<{
  providerList: readonly ProviderView[]
  pausedProviderIdList: readonly ProviderId[]
  syncedAtText: string
  isSyncing: boolean
}>();

const emit = defineEmits<{
  recheck: []
  toggle: [providerId: ProviderId, isMonitored: boolean]
}>();

const STATUS_HINT: Record<ProviderStatus, string> = {
  [ProviderStatus.Live]: '已安裝 · 已登入',
  [ProviderStatus.Offline]: '已安裝 · 無法自動讀取用量',
  [ProviderStatus.SignedOut]: '已安裝 · 未登入',
  [ProviderStatus.NotFound]: '未安裝，安裝後重新偵測',
  [ProviderStatus.Paused]: '已關閉監控 · 不顯示、不提醒',
};

const rowList = computed(() =>
  PROVIDER_ORDER.map((id) => {
    const provider = props.providerList.find((item) => item.id === id);
    const isMonitored = !props.pausedProviderIdList.includes(id);
    return {
      id,
      name: PROVIDER_META[id].name,
      status: provider?.status ?? null,
      hint: provider ? STATUS_HINT[provider.status] : '偵測中…',
      isMonitored,
    };
  }),
);
</script>

<template>
  <section class="tool-panel" aria-labelledby="tool-panel-title">
    <div class="tool-panel__head">
      <h2 id="tool-panel-title" class="tool-panel__title">監控的工具</h2>
      <div class="tool-panel__meta">
        <span class="tool-panel__synced">上次偵測 {{ syncedAtText }}</span>
        <BaseButton size="sm" :is-disabled="isSyncing" @click="emit('recheck')">重新偵測</BaseButton>
      </div>
    </div>
    <ul class="tool-panel__list">
      <li v-for="row in rowList" :key="row.id" class="tool-panel__row">
        <span class="tool-panel__info">
          <span class="tool-panel__name">{{ row.name }}</span>
          <span class="tool-panel__hint">{{ row.hint }}</span>
        </span>
        <BaseStatusChip v-if="row.status" :status="row.status" />
        <BaseSwitch
          :model-value="row.isMonitored"
          :label="`監控 ${row.name}`"
          :is-disabled="isSyncing"
          @update:model-value="(isMonitored) => emit('toggle', row.id, isMonitored)"
        />
      </li>
    </ul>
  </section>
</template>

<style scoped lang="scss">
@use '@/assets/styles/abstracts' as *;

.tool-panel {
  display: flex;
  flex: 1 1 30rem;
  flex-direction: column;
  gap: 0.75rem;
  min-width: 0;
  padding: 1.25rem;
  border: 1px solid var(--custom-color-line);
  border-radius: var(--custom-radius-lg);
  background-color: var(--custom-color-panel);

  &__head {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    align-items: center;
    justify-content: space-between;
  }

  &__title {
    font-size: var(--custom-font-size-xl);
    font-weight: 700;
  }

  &__meta {
    display: flex;
    gap: 0.75rem;
    align-items: center;
  }

  &__synced {
    font-family: $custom-font-family-mono;
    font-size: var(--custom-font-size-xs);
    color: var(--custom-color-muted);
  }

  &__list {
    display: flex;
    flex-direction: column;
    gap: 0.625rem;
    padding: 0;
    margin: 0;
    list-style: none;
  }

  &__row {
    display: flex;
    gap: 0.75rem;
    align-items: center;
    min-height: 3.625rem;
    padding: 0.375rem 0.375rem 0.375rem 0.875rem;
    border: 1px solid var(--custom-color-line);
    border-radius: var(--custom-radius-md);
    background-color: var(--custom-color-panel-hi);
  }

  &__info {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 2px;
  }

  &__name {
    font-weight: 600;
  }

  &__hint {
    font-size: var(--custom-font-size-sm);
    color: var(--custom-color-muted);
  }
}
</style>
