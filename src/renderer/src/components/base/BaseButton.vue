<script setup lang="ts">
withDefaults(defineProps<{
  /** default：一般；primary：實心主色；accent：主色外框；ghost：透明 */
  variant?: 'default' | 'primary' | 'accent' | 'ghost'
  size?: 'md' | 'sm'
  isDisabled?: boolean
}>(), {
  variant: 'default',
  size: 'md',
  isDisabled: false,
});
</script>

<template>
  <button
    type="button"
    class="base-button"
    :class="[`base-button--${variant}`, `base-button--${size}`]"
    :disabled="isDisabled"
  >
    <slot />
  </button>
</template>

<style scoped lang="scss">
.base-button {
  display: inline-flex;
  flex: none;
  gap: 0.5rem;
  align-items: center;
  justify-content: center;
  height: var(--custom-control-height);
  padding: 0 1rem;
  border: 1px solid var(--custom-color-line);
  border-radius: var(--custom-radius-md);
  background-color: var(--custom-color-panel-hi);
  font-size: var(--custom-font-size-base);
  color: var(--custom-color-text);
  white-space: nowrap;
  transition: border-color 0.15s, background-color 0.15s;

  &:hover:not(:disabled) {
    border-color: var(--custom-color-line-hi);
  }

  &:disabled {
    opacity: 0.6;
  }

  &--sm {
    height: var(--custom-control-height-sm);
    padding: 0 0.75rem;
    border-radius: var(--custom-radius-sm);
    font-size: var(--custom-font-size-sm);
  }

  &--primary {
    border-color: var(--custom-color-accent);
    background-color: var(--custom-color-accent);
    font-weight: 600;
    color: var(--custom-color-accent-on);
  }

  &--accent {
    border-color: var(--custom-color-accent);
    background-color: var(--custom-color-accent-dim);
    font-weight: 600;
    color: var(--custom-color-accent-text);
  }

  &--ghost {
    background-color: transparent;
    color: var(--custom-color-body);
  }

  &--primary:hover:not(:disabled),
  &--accent:hover:not(:disabled) {
    border-color: var(--custom-color-accent-text);
  }
}
</style>
