<script setup lang="ts">
import { computed } from 'vue';
import { PROVIDER_META } from '@shared/constants/PROVIDER_META';
import { ProviderStatus } from '@shared/types/models/quota.model';
import BaseButton from '@/components/base/BaseButton.vue';
import type { ProviderView } from '@/types/quota-view.types';

const props = withDefaults(defineProps<{
  provider: ProviderView
  isCompact?: boolean
  isSyncing?: boolean
}>(), {
  isCompact: false,
  isSyncing: false,
});

const emit = defineEmits<{
  recheck: []
  /** 不再監控（未登入）或隱藏卡片（未安裝） */
  dismiss: []
}>();

const DEFAULT_OFFLINE_MESSAGE = '無法自動讀取用量，目前只顯示官方額度規則。工具會持續嘗試讀取，成功後自動顯示。';

const meta = computed(() => PROVIDER_META[props.provider.id]);
const isOffline = computed(() => props.provider.status === ProviderStatus.Offline);
const isSignedOut = computed(() => props.provider.status === ProviderStatus.SignedOut);
const isNotFound = computed(() => props.provider.status === ProviderStatus.NotFound);
const offlineMessage = computed(() => props.provider.errorMessage ?? DEFAULT_OFFLINE_MESSAGE);
</script>

<template>
  <!-- 無法讀取：警告色 -->
  <p v-if="isOffline && isCompact" class="provider-notice__line" :title="offlineMessage">
    無法自動讀取用量，僅顯示額度規則
  </p>
  <div v-else-if="isOffline" class="provider-notice provider-notice--warn" role="status">
    <svg class="provider-notice__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" /><path d="M12 7v6" /><path d="M12 16.5v.5" />
    </svg>
    <span class="provider-notice__text">{{ offlineMessage }}</span>
  </div>

  <!-- 未登入：主色 -->
  <div
    v-else-if="isSignedOut"
    class="provider-notice provider-notice--accent"
    :class="{ 'provider-notice--compact': isCompact }"
  >
    <div class="provider-notice__body">
      <svg class="provider-notice__icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 9l3 3-3 3" /><path d="M13 15h4" />
      </svg>
      <div class="provider-notice__content">
        <span class="provider-notice__title">{{ isCompact ? '已安裝，請在終端機執行' : `已安裝 ${meta.name} CLI，尚未登入` }}</span>
        <span v-if="!isCompact" class="provider-notice__text">登入後即可顯示 5 小時與每週用量。請在終端機執行：</span>
        <code v-if="meta.loginCommand" class="provider-notice__command">{{ meta.loginCommand }}</code>
      </div>
    </div>
    <div class="provider-notice__actions">
      <BaseButton variant="primary" :size="isCompact ? 'sm' : 'md'" :is-disabled="isSyncing" @click="emit('recheck')">重新偵測</BaseButton>
      <BaseButton v-if="!isCompact" @click="emit('dismiss')">不監控此工具</BaseButton>
    </div>
  </div>

  <!-- 未安裝：中性色 -->
  <div
    v-else-if="isNotFound"
    class="provider-notice provider-notice--neutral"
    :class="{ 'provider-notice--compact': isCompact }"
  >
    <div class="provider-notice__body">
      <svg class="provider-notice__icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" /><path d="M5.6 5.6l12.8 12.8" />
      </svg>
      <div class="provider-notice__content">
        <span class="provider-notice__title">{{ isCompact ? '這台電腦未安裝，不會提醒' : `這台電腦未安裝 ${meta.name}` }}</span>
        <span v-if="!isCompact" class="provider-notice__text">未安裝的工具不會提醒，也不計入「最需注意」。安裝並登入後點重新偵測即可開始監控。</span>
      </div>
    </div>
    <div class="provider-notice__actions">
      <BaseButton :size="isCompact ? 'sm' : 'md'" :is-disabled="isSyncing" @click="emit('recheck')">重新偵測</BaseButton>
      <BaseButton v-if="!isCompact" variant="ghost" @click="emit('dismiss')">隱藏此卡片</BaseButton>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/abstracts' as *;

.provider-notice {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
  padding: 1.125rem;
  border: 1px solid;
  border-radius: 12px;

  &--warn {
    flex-direction: row;
    gap: 0.625rem;
    align-items: flex-start;
    padding: 0.75rem 0.875rem;
    border-color: var(--custom-color-warn);
    border-radius: var(--custom-radius-md);
    background-color: var(--custom-color-warn-dim);
    color: var(--custom-color-warn);
  }

  &--accent {
    border-color: var(--custom-color-accent);
    background-color: var(--custom-color-accent-dim);
    color: var(--custom-color-accent-text);
  }

  &--neutral {
    border-color: var(--custom-color-line-hi);
    background-color: var(--custom-color-panel-hi);
    color: var(--custom-color-muted);
  }

  &--compact {
    flex-direction: row;
    gap: 0.625rem;
    align-items: center;
    justify-content: space-between;
    padding: 0.625rem 0.75rem;
    border-radius: var(--custom-radius-md);
  }

  &__body {
    display: flex;
    gap: 0.75rem;
    align-items: flex-start;
    min-width: 0;
  }

  &--compact &__body {
    gap: 0.625rem;
    align-items: center;
  }

  &__icon {
    flex: none;
    margin-top: 2px;
  }

  &__content {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    min-width: 0;
  }

  &__title {
    font-size: 0.9375rem;
    font-weight: 600;
    color: var(--custom-color-text);
  }

  &--compact &__title {
    font-size: var(--custom-font-size-sm);
  }

  &__text {
    font-family: $custom-font-family-body;
    font-size: var(--custom-font-size-md);
    line-height: 1.6;
    color: var(--custom-color-body);
  }

  &__command {
    margin-top: 0.5rem;
    padding: 0.625rem 0.75rem;
    border: 1px solid var(--custom-color-line);
    border-radius: 8px;
    background-color: var(--custom-color-panel-hi);
    font-size: var(--custom-font-size-base);
    color: var(--custom-color-accent-text);
    user-select: all;
  }

  &--compact &__command {
    margin-top: 0;
    padding: 0;
    border: 0;
    background: transparent;
    font-size: var(--custom-font-size-sm);
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  &__line {
    font-size: var(--custom-font-size-sm);
    color: var(--custom-color-body);
  }
}
</style>
