<script setup lang="ts">
import { PROVIDER_META } from '@shared/constants/PROVIDER_META';
import type { QuotaWindowItem } from '@/types/quota-view.types';
import { formatCountdown, formatResetClock } from '@/utils/format-time';

defineProps<{
  itemList: QuotaWindowItem[]
  now: Date
}>();
</script>

<template>
  <section class="reset-strip" aria-label="即將重置">
    <p v-if="itemList.length === 0" class="reset-strip__empty">
      目前沒有可讀取的重置時間；連線的工具同步後會顯示在這裡。
    </p>
    <div
      v-for="(item, index) in itemList"
      :key="`${item.providerId}-${item.window.id}`"
      class="reset-strip__item"
    >
      <span class="reset-strip__code">{{ PROVIDER_META[item.providerId].code }}-{{ item.window.code }} · 距離重置</span>
      <span class="reset-strip__countdown" :class="{ 'reset-strip__countdown--next': index === 0 }">
        {{ formatCountdown(item.window.resetsAt, now) }}
      </span>
      <span class="reset-strip__detail">
        {{ PROVIDER_META[item.providerId].name }} · {{ item.window.label }} · {{ formatResetClock(item.window.resetsAt, now) }}
      </span>
    </div>
  </section>
</template>

<style scoped lang="scss">
@use '@/assets/styles/abstracts' as *;

.reset-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(14.375rem, 1fr));
  overflow: hidden;
  border: 1px solid var(--custom-color-line);
  border-radius: var(--custom-radius-lg);
  background-color: var(--custom-color-panel);

  &__empty {
    padding: 1rem 1.25rem;
    font-size: var(--custom-font-size-md);
    color: var(--custom-color-muted);
  }

  &__item {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    padding: 1rem 1.25rem;
    border-right: 1px solid var(--custom-color-line);
  }

  &__code {
    font-family: $custom-font-family-mono;
    font-size: var(--custom-font-size-xs);
    letter-spacing: 0.12em;
    color: var(--custom-color-muted);
  }

  &__countdown {
    font-family: $custom-font-family-mono;
    font-size: var(--custom-font-size-metric);
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    color: var(--custom-color-text);
  }

  &__countdown--next {
    color: var(--custom-color-accent-text);
  }

  &__detail {
    font-size: var(--custom-font-size-md);
    color: var(--custom-color-body);
  }
}
</style>
