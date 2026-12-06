<script setup lang="ts">
import { computed } from 'vue';
import type { ProviderId } from '@shared/types/models/quota.model';
import BaseSegmentMeter from '@/components/base/BaseSegmentMeter.vue';
import type { QuotaWindowView } from '@/types/quota-view.types';
import { formatCountdown, formatResetClock } from '@/utils/format-time';
import { formatPercent, getUsageTone } from '@/utils/usage-tone';
import { getShortWindowLabel } from '@/utils/window-label';

const props = withDefaults(defineProps<{
  providerId: ProviderId
  window: QuotaWindowView
  now: Date
  /** 系統匣使用的精簡版 */
  isCompact?: boolean
}>(), {
  isCompact: false,
});

const tone = computed(() => getUsageTone(props.window.usedPercent));
// 75% 以上才把數字上色，避免整個畫面都是主色
const isToneVisible = computed(() => tone.value === 'warn' || tone.value === 'crit');
const percentText = computed(() => formatPercent(props.window.usedPercent));
const shortLabel = computed(() => getShortWindowLabel(props.providerId, props.window.id, props.window.label));
const hasReset = computed(() => props.window.resetsAt !== null);
const resetClockText = computed(() => formatResetClock(props.window.resetsAt, props.now));
const countdownText = computed(() => formatCountdown(props.window.resetsAt, props.now));
const resetText = computed(() => {
  if (props.window.usedPercent === null) return props.isCompact ? props.window.ruleText : '無法取得';
  return hasReset.value ? `${resetClockText.value} 重置` : '重置時間未知';
});
</script>

<template>
  <div v-if="isCompact" class="window-meter window-meter--compact">
    <div class="window-meter__compact-head">
      <span class="window-meter__compact-label">{{ shortLabel }}</span>
      <span class="window-meter__compact-value" :class="{ [`window-meter__value--${tone}`]: isToneVisible }">
        {{ percentText }} · {{ resetText }}
      </span>
    </div>
    <BaseSegmentMeter :used-percent="window.usedPercent" :label="window.label" />
  </div>

  <div v-else class="window-meter">
    <div class="window-meter__head">
      <div class="window-meter__titles">
        <span class="window-meter__code">{{ window.code }}</span>
        <span class="window-meter__label">{{ window.label }}</span>
      </div>
      <span
        class="window-meter__percent"
        :class="{ [`window-meter__value--${tone}`]: isToneVisible, 'window-meter__percent--idle': tone === 'idle' }"
      >{{ percentText }}</span>
    </div>
    <BaseSegmentMeter :used-percent="window.usedPercent" :label="window.label" />
    <div class="window-meter__foot">
      <span>{{ window.ruleText }}</span>
      <span>
        {{ resetText }}
        <template v-if="hasReset && window.usedPercent !== null"> · 剩 {{ countdownText }}</template>
      </span>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/abstracts' as *;

.window-meter {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;

  &--compact {
    gap: 0.3125rem;
  }

  &__head,
  &__compact-head,
  &__foot {
    display: flex;
    gap: 0.5rem;
    justify-content: space-between;
  }

  &__head {
    align-items: flex-end;
  }

  &__titles {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  &__code {
    font-family: $custom-font-family-mono;
    font-size: 0.625rem;
    letter-spacing: 0.14em;
    color: var(--custom-color-muted);
  }

  &__label {
    font-size: var(--custom-font-size-base);
    font-weight: 600;
  }

  &__percent {
    font-family: $custom-font-family-mono;
    font-size: var(--custom-font-size-metric);
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    line-height: 1;
  }

  &__percent--idle {
    color: var(--custom-color-muted);
  }

  &__value--warn {
    color: var(--custom-color-warn);
  }

  &__value--crit {
    color: var(--custom-color-crit);
  }

  &__foot,
  &__compact-head {
    font-family: $custom-font-family-mono;
    font-size: var(--custom-font-size-xs);
  }

  &__foot {
    color: var(--custom-color-muted);
  }

  &__compact-label {
    color: var(--custom-color-body);
  }

  &__compact-value {
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
}
</style>
