<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';
import { RouterView } from 'vue-router';
import { useQuotaStore } from '@/stores/quotaStore';

const quotaStore = useQuotaStore();

onMounted(() => quotaStore.init());
onUnmounted(() => quotaStore.dispose());
</script>

<template>
  <RouterView />
</template>
