<script setup lang="ts">
import { computed } from 'vue';
import { PROVIDER_META } from '@shared/constants/PROVIDER_META';
import { ProviderStatus } from '@shared/types/models/quota.model';
import BaseStatusChip from '@/components/base/BaseStatusChip.vue';
import ProviderNotice from '@/components/quota/ProviderNotice.vue';
import QuotaWindowMeter from '@/components/quota/QuotaWindowMeter.vue';
import type { ProviderView } from '@/types/quota-view.types';

const props = defineProps<{
  provider: ProviderView
  now: Date
  isSyncing: boolean
}>();

const emit = defineEmits<{
  recheck: []
}>();

const meta = computed(() => PROVIDER_META[props.provider.id]);
const isConnected = computed(() => props.provider.status === ProviderStatus.Live || props.provider.status === ProviderStatus.Offline);
const planText = computed(() => {
  if (!isConnected.value) return '';
  return props.provider.plan ?? '方案未知';
});
</script>

<template>
  <div class="tray-row">
    <div class="tray-row__head">
      <div class="tray-row__identity">
        <span class="tray-row__code" :class="{ 'tray-row__code--muted': !isConnected }">{{ meta.code }}</span>
        <h2 class="tray-row__name" :class="{ 'tray-row__name--muted': provider.status === 'notFound' }">{{ meta.name }}</h2>
        <span v-if="planText" class="tray-row__plan">{{ planText }}</span>
      </div>
      <BaseStatusChip :status="provider.status" is-compact />
    </div>
    <ProviderNotice :provider="provider" :is-syncing="isSyncing" is-compact @recheck="emit('recheck')" />
    <QuotaWindowMeter
      v-for="window in provider.windowList"
      :key="window.id"
      :provider-id="provider.id"
      :window="window"
      :now="now"
      is-compact
    />
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/abstracts' as *;

.tray-row {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
  padding: 0.875rem 0;
  border-bottom: 1px solid var(--custom-color-line);

  &:last-child {
    border-bottom: 0;
  }

  &__head {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    justify-content: space-between;
  }

  &__identity {
    display: flex;
    gap: 0.5rem;
    align-items: center;
  }

  &__code {
    font-family: $custom-font-family-mono;
    font-size: var(--custom-font-size-xs);
    font-weight: 600;
    color: var(--custom-color-accent-text);
  }

  &__code--muted {
    color: var(--custom-color-muted);
  }

  &__name {
    font-size: 0.9375rem;
    font-weight: 700;
  }

  &__name--muted {
    color: var(--custom-color-body);
  }

  &__plan {
    font-family: $custom-font-family-mono;
    font-size: var(--custom-font-size-xs);
    color: var(--custom-color-muted);
  }
}
</style>
