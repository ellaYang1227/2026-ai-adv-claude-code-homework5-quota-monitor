<script setup lang="ts">
import { PROVIDER_META } from '@shared/constants/PROVIDER_META';
import type { QuotaWindowItem } from '@/types/quota-view.types';
import { formatCountdown, formatResetClock } from '@/utils/format-time';

defineProps<{
  itemList: QuotaWindowItem[]
  now: Date
}>();

const getCode = (item: QuotaWindowItem) => `${PROVIDER_META[item.providerId].code}-${item.window.code}`;

/** 工具名稱與額度名稱的各段（例如 Antigravity、Gemini 模型、每週上限），每段不拆行，只在段落之間換行 */
const getNameSegmentList = (item: QuotaWindowItem) => [PROVIDER_META[item.providerId].name, ...item.window.label.split(' · ')];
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
      <span class="reset-strip__head">
        <span class="reset-strip__code" :title="getCode(item)">{{ getCode(item) }}</span>
        <span class="reset-strip__head-suffix">· 距離重置</span>
      </span>
      <span class="reset-strip__countdown" :class="{ 'reset-strip__countdown--next': index === 0 }">
        {{ formatCountdown(item.window.resetsAt, now) }}
      </span>
      <span class="reset-strip__name">
        <template v-for="(segment, segmentIndex) in getNameSegmentList(item)" :key="segmentIndex">
          <span v-if="segmentIndex > 0" class="reset-strip__separator"> · </span>
          <span class="reset-strip__segment">{{ segment }}</span>
        </template>
      </span>
      <span class="reset-strip__clock">{{ formatResetClock(item.window.resetsAt, now) }} 重置</span>
    </div>
  </section>
</template>

<style scoped lang="scss">
@use '@/assets/styles/abstracts' as *;

.reset-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
  overflow: hidden;
  border: 1px solid var(--custom-color-line);
  border-radius: var(--custom-radius-lg);
  background-color: var(--custom-color-panel);

  &__empty {
    padding: 1rem 1.25rem;
    font-size: var(--custom-font-size-md);
    color: var(--custom-color-muted);
  }

  // 每格畫右側與下方的分隔線；最外圈的線會被外框的 overflow: hidden 裁掉，換行後的第二排也有分隔
  &__item {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    min-width: 0;
    padding: 1rem 1.25rem;
    box-shadow: 1px 0 0 var(--custom-color-line), 0 1px 0 var(--custom-color-line);
  }

  // 中文會改用備用字型、行高不同，以文字基線對齊，避免「距離重置」比代碼低
  &__head {
    display: flex;
    gap: 0.375rem;
    align-items: baseline;
    min-width: 0;
    font-family: $custom-font-family-mono;
    font-size: var(--custom-font-size-xs);
    letter-spacing: 0.08em;
    color: var(--custom-color-muted);
    white-space: nowrap;
  }

  &__code {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &__head-suffix {
    flex: none;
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

  &__name {
    font-size: var(--custom-font-size-md);
    color: var(--custom-color-body);
  }

  &__segment {
    white-space: nowrap;
  }

  &__separator {
    color: var(--custom-color-muted);
  }

  &__clock {
    font-family: $custom-font-family-mono;
    font-size: var(--custom-font-size-sm);
    font-variant-numeric: tabular-nums;
    color: var(--custom-color-muted);
  }
}
</style>
