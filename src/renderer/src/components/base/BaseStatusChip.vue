<script setup lang="ts">
import { computed } from 'vue';
import type { ProviderStatus } from '@shared/types/models/quota.model';
import { PROVIDER_STATUS_META } from '@/constants/PROVIDER_STATUS_META';

const props = withDefaults(defineProps<{
  status: ProviderStatus
  /** 系統匣用較小、中文的標籤 */
  isCompact?: boolean
}>(), {
  isCompact: false,
});

const meta = computed(() => PROVIDER_STATUS_META[props.status]);
const text = computed(() => {
  // 系統匣：連線中與無法讀取維持代碼，其餘狀態用中文較好懂
  const isCodeStatus = meta.value.tone !== 'muted';
  return props.isCompact && !isCodeStatus ? meta.value.text : meta.value.code;
});
</script>

<template>
  <span
    class="status-chip"
    :class="[`status-chip--${meta.tone}`, { 'status-chip--compact': isCompact }]"
  >{{ text }}</span>
</template>

<style scoped lang="scss">
@use '@/assets/styles/abstracts' as *;

.status-chip {
  flex: none;
  padding: 0.25rem 0.5rem;
  border: 1px solid currentColor;
  border-radius: var(--custom-radius-sm);
  font-family: $custom-font-family-mono;
  font-size: var(--custom-font-size-xs);
  font-weight: 600;
  letter-spacing: 0.1em;
  white-space: nowrap;

  &--accent {
    color: var(--custom-color-accent-text);
  }

  &--warn {
    color: var(--custom-color-warn);
  }

  &--muted {
    color: var(--custom-color-muted);
  }

  &--compact {
    padding: 0.1875rem 0.375rem;
    font-size: 0.625rem;
  }
}
</style>
