<script setup lang="ts">
import { computed } from 'vue';
import { ProviderStatus } from '@shared/types/models/quota.model';
import type { ProviderId } from '@shared/types/models/quota.model';
import type { ResetReminder, ThemeMode } from '@shared/types/models/settings.model';
import AppFooter from '@/components/layout/AppFooter.vue';
import AppHeader from '@/components/layout/AppHeader.vue';
import SettingsPanel from '@/components/quota/SettingsPanel.vue';
import ProviderCard from '@/components/quota/ProviderCard.vue';
import ResetStrip from '@/components/quota/ResetStrip.vue';
import ToolMonitorPanel from '@/components/quota/ToolMonitorPanel.vue';
import { useNow } from '@/composables/useNow';
import { useQuotaStore } from '@/stores/quotaStore';
import { formatSyncedAgo } from '@/utils/format-time';

const quotaStore = useQuotaStore();
const now = useNow(15_000);

const liveCount = computed(() => quotaStore.visibleProviderList.filter((provider) => provider.status === ProviderStatus.Live).length);
const syncedAtText = computed(() => formatSyncedAgo(quotaStore.snapshot.syncedAt, now.value));
const isSyncing = computed(() => quotaStore.snapshot.isSyncing);
const isFirstDetecting = computed(() => quotaStore.snapshot.providerList.length === 0);

const themeMode = computed({
  get: () => quotaStore.settings.themeMode,
  set: (value: ThemeMode) => quotaStore.updateSettings({ themeMode: value }),
});
const alertThreshold = computed({
  get: () => quotaStore.settings.alertThreshold,
  set: (value: number) => quotaStore.updateSettings({ alertThreshold: value }),
});
const resetReminder = computed({
  get: () => quotaStore.settings.resetReminder,
  set: (value: ResetReminder) => quotaStore.updateSettings({ resetReminder: value }),
});
const syncIntervalMinutes = computed({
  get: () => quotaStore.settings.syncIntervalMinutes,
  set: (value: number) => quotaStore.updateSettings({ syncIntervalMinutes: value }),
});
const isLaunchAtLogin = computed({
  get: () => quotaStore.settings.isLaunchAtLogin,
  set: (value: boolean) => quotaStore.updateSettings({ isLaunchAtLogin: value }),
});
const isAutoUpdateCheck = computed({
  get: () => quotaStore.settings.isAutoUpdateCheck,
  set: (value: boolean) => quotaStore.updateSettings({ isAutoUpdateCheck: value }),
});

const handleSync = () => quotaStore.sync();
const handleHide = () => window.quotaApi.hideDashboard();
const handleToggleProvider = (providerId: ProviderId, isMonitored: boolean) => quotaStore.setProviderMonitored(providerId, isMonitored);

const handleOpenSettings = () => {
  const panel = document.getElementById('settings');
  panel?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  panel?.focus({ preventScroll: true });
};
</script>

<template>
  <div class="dashboard-view">
    <div class="dashboard-view__container">
      <AppHeader
        v-model:theme-mode="themeMode"
        :live-count="liveCount"
        :total-count="quotaStore.visibleProviderList.length"
        :synced-at-text="syncedAtText"
        :is-syncing="isSyncing"
        @sync="handleSync"
        @hide="handleHide"
        @open-settings="handleOpenSettings"
      />

      <p v-if="quotaStore.errorMessage" class="dashboard-view__error" role="alert">{{ quotaStore.errorMessage }}</p>

      <ResetStrip :item-list="quotaStore.upcomingResetList" :now="now" />

      <!-- 所有工具都關閉監控時不渲染，避免空區塊多佔一段間距 -->
      <section
        v-if="isFirstDetecting || quotaStore.visibleProviderList.length > 0"
        class="dashboard-view__cards"
        aria-label="目前用量"
        :aria-busy="isSyncing"
      >
        <p v-if="isFirstDetecting" class="dashboard-view__detecting">正在偵測這台電腦上的 AI 工具…</p>
        <ProviderCard
          v-for="provider in quotaStore.visibleProviderList"
          :key="provider.id"
          :provider="provider"
          :now="now"
          :is-syncing="isSyncing"
          @recheck="handleSync"
          @dismiss="handleToggleProvider(provider.id, false)"
        />
      </section>

      <div class="dashboard-view__settings">
        <ToolMonitorPanel
          :provider-list="quotaStore.snapshot.providerList"
          :paused-provider-id-list="quotaStore.settings.pausedProviderIdList"
          :synced-at-text="syncedAtText"
          :is-syncing="isSyncing"
          @recheck="handleSync"
          @toggle="handleToggleProvider"
        />
        <SettingsPanel
          v-model:alert-threshold="alertThreshold"
          v-model:reset-reminder="resetReminder"
          v-model:sync-interval-minutes="syncIntervalMinutes"
          v-model:is-launch-at-login="isLaunchAtLogin"
          v-model:is-auto-update-check="isAutoUpdateCheck"
        />
      </div>

      <AppFooter />
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/abstracts' as *;

.dashboard-view {
  min-height: 100vh;
  background-color: var(--custom-color-bg);
  background-image: radial-gradient(var(--custom-color-dot) 1px, transparent 1px);
  background-size: 22px 22px;

  &__container {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
    max-width: 80rem;
    padding: 1.75rem 1.5rem 0.75rem;
    margin: 0 auto;
  }

  &__error {
    padding: 0.75rem 0.875rem;
    border: 1px solid var(--custom-color-crit);
    border-radius: var(--custom-radius-md);
    font-size: var(--custom-font-size-md);
    color: var(--custom-color-crit);
  }

  &__cards {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(21.25rem, 1fr));
    gap: 1rem;
    // 同一列卡片等高，「計算方式」對齊在底部
    align-items: stretch;
  }

  &__detecting {
    padding: 2rem 1.25rem;
    border: 1px dashed var(--custom-color-line-hi);
    border-radius: var(--custom-radius-lg);
    text-align: center;
    color: var(--custom-color-muted);
  }

  &__settings {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
    align-items: stretch;
  }
}
</style>
