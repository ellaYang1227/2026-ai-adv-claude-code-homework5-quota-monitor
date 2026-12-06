<script setup lang="ts">
import { computed } from 'vue';
import { getLitSegmentCount, getUsageTone, METER_SEGMENT_COUNT } from '@/utils/usage-tone';

const props = defineProps<{
  /** 已用百分比；null 代表讀不到用量，顯示虛線空格 */
  usedPercent: number | null
  /** 給螢幕閱讀器的名稱 */
  label: string
}>();

const tone = computed(() => getUsageTone(props.usedPercent));
const litCount = computed(() => getLitSegmentCount(props.usedPercent));
const segmentIndexList = Array.from({ length: METER_SEGMENT_COUNT }, (_, index) => index);
</script>

<template>
  <div
    class="segment-meter"
    :class="`segment-meter--${tone}`"
    role="meter"
    :aria-label="label"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-valuenow="usedPercent ?? undefined"
    :aria-valuetext="usedPercent === null ? '無法取得' : `${usedPercent}%`"
  >
    <span
      v-for="index in segmentIndexList"
      :key="index"
      class="segment-meter__segment"
      :class="{ 'segment-meter__segment--lit': index < litCount }"
    />
  </div>
</template>

<style scoped lang="scss">
.segment-meter {
  display: grid;
  grid-template-columns: repeat(20, minmax(0, 1fr));
  gap: 3px;
  height: 8px;
  color: var(--custom-color-accent);

  &--warn {
    color: var(--custom-color-warn);
  }

  &--crit {
    color: var(--custom-color-crit);
  }

  &__segment {
    border-radius: 2px;
    background-color: var(--custom-color-segment-off);
  }

  &__segment--lit {
    background-color: currentColor;
    // 暗色模式 glow-strength 為 1 才有光暈
    box-shadow: 0 0 calc(var(--custom-glow-strength) * 6px) color-mix(in srgb, currentColor 40%, transparent);
  }

  &--idle &__segment {
    border: 1px dashed var(--custom-color-line-hi);
    background-color: transparent;
  }
}
</style>
