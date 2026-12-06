<script setup lang="ts">
defineProps<{
  /** 給螢幕閱讀器的名稱 */
  label: string
  isDisabled?: boolean
}>();

const isChecked = defineModel<boolean>({ required: true });

const handleToggle = () => {
  isChecked.value = !isChecked.value;
};
</script>

<template>
  <button
    type="button"
    class="base-switch"
    role="switch"
    :aria-checked="isChecked"
    :aria-label="label"
    :disabled="isDisabled"
    @click="handleToggle"
  >
    <span class="base-switch__track" :class="{ 'base-switch__track--on': isChecked }">
      <span class="base-switch__knob" />
    </span>
  </button>
</template>

<style scoped lang="scss">
.base-switch {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 3.25rem;
  height: var(--custom-control-height);
  padding: 0;
  border: 0;
  background: transparent;

  &:disabled {
    opacity: 0.45;
  }

  &__track {
    position: relative;
    display: block;
    width: 2.5rem;
    height: 1.375rem;
    border: 1px solid var(--custom-color-line-hi);
    border-radius: 999px;
    background-color: var(--custom-color-segment-off);
    transition: background-color 0.15s, border-color 0.15s;
  }

  &__track--on {
    border-color: var(--custom-color-accent);
    background-color: var(--custom-color-accent);
    box-shadow: 0 0 calc(var(--custom-glow-strength) * 8px) color-mix(in srgb, var(--custom-color-accent) 33%, transparent);
  }

  &__knob {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 1rem;
    height: 1rem;
    border-radius: 50%;
    background-color: var(--custom-color-muted);
    transition: left 0.15s;
  }

  &__track--on &__knob {
    left: calc(100% - 1rem - 2px);
    background-color: var(--custom-color-accent-on);
  }
}
</style>
