<script setup lang="ts" generic="T extends string | number">
import type { SelectOption } from '@/types/quota-view.types';

const props = defineProps<{
  /** 欄位上方的標籤 */
  label: string
  optionList: SelectOption<T>[]
  isMono?: boolean
}>();

const modelValue = defineModel<T>({ required: true });

const handleChange = (event: Event) => {
  const index = (event.target as HTMLSelectElement).selectedIndex;
  const option = props.optionList[index];
  if (option !== undefined) modelValue.value = option.value;
};
</script>

<template>
  <label class="base-select">
    <span class="base-select__label">{{ label }}</span>
    <span class="base-select__control">
      <select
        class="base-select__input"
        :class="{ 'base-select__input--mono': isMono }"
        @change="handleChange"
      >
        <option
          v-for="option in optionList"
          :key="option.value"
          :selected="option.value === modelValue"
        >{{ option.label }}</option>
      </select>
      <svg class="base-select__chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M6 9l6 6 6-6" />
      </svg>
    </span>
  </label>
</template>

<style scoped lang="scss">
@use '@/assets/styles/abstracts' as *;

.base-select {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;

  &__label {
    font-family: $custom-font-family-mono;
    font-size: var(--custom-font-size-xs);
    letter-spacing: 0.1em;
    color: var(--custom-color-muted);
  }

  &__control {
    position: relative;
    display: block;
  }

  &__input {
    width: 100%;
    height: var(--custom-control-height);
    padding: 0 2.5rem 0 0.75rem;
    border: 1px solid var(--custom-color-line-hi);
    border-radius: var(--custom-radius-md);
    background-color: var(--custom-color-panel-hi);
    font-family: $custom-font-family-body;
    font-size: var(--custom-font-size-base);
    color: var(--custom-color-text);
    cursor: pointer;
    appearance: none;
  }

  &__input--mono {
    font-family: $custom-font-family-mono;
  }

  &__chevron {
    position: absolute;
    top: 50%;
    right: 0.875rem;
    color: var(--custom-color-muted);
    pointer-events: none;
    transform: translateY(-50%);
  }
}
</style>
