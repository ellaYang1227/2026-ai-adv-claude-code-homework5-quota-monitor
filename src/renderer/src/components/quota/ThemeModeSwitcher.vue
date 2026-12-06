<script setup lang="ts">
import { ThemeMode } from '@shared/types/models/settings.model';
import type { SelectOption } from '@/types/quota-view.types';

const themeMode = defineModel<ThemeMode>({ required: true });

const THEME_OPTION_LIST: SelectOption<ThemeMode>[] = [
  { value: ThemeMode.System, label: '系統' },
  { value: ThemeMode.Light, label: '亮色' },
  { value: ThemeMode.Dark, label: '暗色' },
];

const handleSelect = (mode: ThemeMode) => {
  themeMode.value = mode;
};
</script>

<template>
  <div class="theme-switcher" role="group" aria-label="外觀模式">
    <button
      v-for="option in THEME_OPTION_LIST"
      :key="option.value"
      type="button"
      class="theme-switcher__option"
      :class="{ 'theme-switcher__option--active': option.value === themeMode }"
      :aria-pressed="option.value === themeMode"
      @click="handleSelect(option.value)"
    >{{ option.label }}</button>
  </div>
</template>

<style scoped lang="scss">
.theme-switcher {
  display: flex;
  gap: 2px;
  padding: 3px;
  border: 1px solid var(--custom-color-line);
  border-radius: var(--custom-radius-md);
  background-color: var(--custom-color-panel);

  &__option {
    min-width: 3.25rem;
    height: var(--custom-control-height-sm);
    padding: 0 0.75rem;
    border: 0;
    border-radius: 7px;
    background: transparent;
    font-size: var(--custom-font-size-md);
    color: var(--custom-color-muted);
  }

  &__option--active {
    background-color: var(--custom-color-accent-dim);
    font-weight: 600;
    color: var(--custom-color-accent-text);
  }
}
</style>
