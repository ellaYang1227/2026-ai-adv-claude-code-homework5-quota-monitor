<script setup lang="ts">
defineProps<{
  isSpinning?: boolean
}>();
</script>

<template>
  <svg
    class="sync-icon"
    :class="{ 'sync-icon--spinning': isSpinning }"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M21 12a9 9 0 1 1-2.64-6.36" />
    <path d="M21 3v6h-6" />
  </svg>
</template>

<style scoped lang="scss">
.sync-icon {
  flex: none;

  &--spinning {
    animation: sync-icon-spin 1s linear infinite;
  }
}

@keyframes sync-icon-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
