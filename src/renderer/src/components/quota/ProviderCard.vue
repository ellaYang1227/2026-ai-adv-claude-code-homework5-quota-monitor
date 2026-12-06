<script setup lang="ts">
import { computed } from 'vue';
import { PROVIDER_META } from '@shared/constants/PROVIDER_META';
import { ProviderStatus } from '@shared/types/models/quota.model';
import BaseStatusChip from '@/components/base/BaseStatusChip.vue';
import ProviderNotice from '@/components/quota/ProviderNotice.vue';
import QuotaRuleDetails from '@/components/quota/QuotaRuleDetails.vue';
import QuotaWindowMeter from '@/components/quota/QuotaWindowMeter.vue';
import type { ProviderView } from '@/types/quota-view.types';

const props = defineProps<{
  provider: ProviderView
  now: Date
  isSyncing: boolean
}>();

const emit = defineEmits<{
  recheck: []
  dismiss: []
}>();

const meta = computed(() => PROVIDER_META[props.provider.id]);
const isNotFound = computed(() => props.provider.status === ProviderStatus.NotFound);
const planText = computed(() => {
  if (isNotFound.value) return '—';
  return props.provider.plan ?? '方案未知';
});
const sourceText = computed(() => {
  if (props.provider.status === ProviderStatus.SignedOut) return `${props.provider.id} · 未登入`;
  if (isNotFound.value) return `${props.provider.id} · 未安裝`;
  return props.provider.source || props.provider.id;
});
</script>

<template>
  <article class="provider-card" :class="{ 'provider-card--dimmed': isNotFound }">
    <div class="provider-card__head">
      <div class="provider-card__identity">
        <span class="provider-card__badge">{{ meta.code }}</span>
        <div class="provider-card__titles">
          <h2 class="provider-card__name">{{ meta.name }}</h2>
          <span class="provider-card__plan">{{ meta.vendor }} · {{ planText }}</span>
        </div>
      </div>
      <BaseStatusChip :status="provider.status" />
    </div>

    <div class="provider-card__body">
      <ProviderNotice
        :provider="provider"
        :is-syncing="isSyncing"
        @recheck="emit('recheck')"
        @dismiss="emit('dismiss')"
      />
      <QuotaWindowMeter
        v-for="window in provider.windowList"
        :key="window.id"
        :provider-id="provider.id"
        :window="window"
        :now="now"
      />
    </div>

    <QuotaRuleDetails :provider-id="provider.id" :source-text="sourceText" />
  </article>
</template>

<style scoped lang="scss">
@use '@/assets/styles/abstracts' as *;

.provider-card {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--custom-color-line);
  border-radius: var(--custom-radius-lg);
  background-color: var(--custom-color-panel);

  &--dimmed {
    border-style: dashed;
    border-color: var(--custom-color-line-hi);
    background-color: transparent;
  }

  &__head {
    display: flex;
    gap: 0.75rem;
    align-items: center;
    justify-content: space-between;
    padding: 1rem 1.25rem;
    border-bottom: 1px solid var(--custom-color-line);
  }

  &__identity {
    display: flex;
    gap: 0.75rem;
    align-items: center;
  }

  &__badge {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 2.25rem;
    height: 2.25rem;
    border: 1px solid var(--custom-color-line-hi);
    border-radius: 8px;
    background-color: var(--custom-color-panel-hi);
    font-family: $custom-font-family-mono;
    font-size: var(--custom-font-size-sm);
    font-weight: 600;
    color: var(--custom-color-accent-text);
  }

  &--dimmed &__badge {
    color: var(--custom-color-muted);
  }

  &__titles {
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  &__name {
    font-size: var(--custom-font-size-xl);
    font-weight: 700;
  }

  &__plan {
    font-family: $custom-font-family-mono;
    font-size: var(--custom-font-size-xs);
    color: var(--custom-color-muted);
  }

  &__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 1.25rem;
    padding: 1.125rem 1.25rem;
  }
}
</style>
