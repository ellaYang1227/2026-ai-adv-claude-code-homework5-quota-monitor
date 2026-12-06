<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { PROVIDER_META } from '@shared/constants/PROVIDER_META';
import { ProviderStatus } from '@shared/types/models/quota.model';
import { ThemeMode } from '@shared/types/models/settings.model';
import BaseSyncIcon from '@/components/base/BaseSyncIcon.vue';
import TrayProviderRow from '@/components/tray/TrayProviderRow.vue';
import { useAppVersion } from '@/composables/useAppVersion';
import { useNow } from '@/composables/useNow';
import { useQuotaStore } from '@/stores/quotaStore';
import { formatResetClock } from '@/utils/format-time';
import { formatPercent, getUsageTone } from '@/utils/usage-tone';
import { getShortWindowLabel } from '@/utils/window-label';

const THEME_ORDER: ThemeMode[] = [ThemeMode.System, ThemeMode.Light, ThemeMode.Dark];
const THEME_NAME: Record<ThemeMode, string> = { system: '系統', light: '亮色', dark: '暗色' };

const quotaStore = useQuotaStore();
const now = useNow(15_000);
const version = useAppVersion();
const rootRef = ref<HTMLElement | null>(null);
let resizeObserver: ResizeObserver | null = null;

const isSyncing = computed(() => quotaStore.snapshot.isSyncing);
const liveCount = computed(() => quotaStore.visibleProviderList.filter((provider) => provider.status === ProviderStatus.Live).length);
const syncedClock = computed(() => (quotaStore.snapshot.syncedAt ? formatResetClock(quotaStore.snapshot.syncedAt, now.value) : '尚未同步'));
const themeLabel = computed(() => `外觀：${THEME_NAME[quotaStore.settings.themeMode]}（點擊切換）`);

const attention = computed(() => {
  const item = quotaStore.attentionItem;
  if (item === null) return null;
  const name = PROVIDER_META[item.providerId].name;
  const label = getShortWindowLabel(item.providerId, item.window.id, item.window.label);
  return {
    text: `${name} ${label}已用 ${formatPercent(item.window.usedPercent)}`,
    tone: getUsageTone(item.window.usedPercent),
  };
});

const handleSync = () => quotaStore.sync();
const handleOpenDashboard = () => window.quotaApi.openDashboard();
const handleCycleTheme = () => {
  const nextIndex = (THEME_ORDER.indexOf(quotaStore.settings.themeMode) + 1) % THEME_ORDER.length;
  quotaStore.updateSettings({ themeMode: THEME_ORDER[nextIndex] });
};

// 面板高度跟著內容走，主程序會限制在螢幕範圍內
onMounted(() => {
  if (rootRef.value === null) return;
  resizeObserver = new ResizeObserver(([entry]) => {
    if (entry) window.quotaApi.resizeTray(Math.ceil(entry.target.getBoundingClientRect().height));
  });
  resizeObserver.observe(rootRef.value);
});

onUnmounted(() => resizeObserver?.disconnect());
</script>

<template>
  <div ref="rootRef" class="tray-view">
    <div class="tray-view__head">
      <div class="tray-view__titles">
        <span class="tray-view__eyebrow">QUOTA // MONITOR<template v-if="version !== null"> · v{{ version }}</template></span>
        <h1 class="tray-view__title">AI 額度</h1>
      </div>
      <div class="tray-view__tools">
        <button type="button" class="tray-view__icon-button" :aria-label="themeLabel" :title="themeLabel" @click="handleCycleTheme">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor" />
          </svg>
        </button>
        <button
          type="button"
          class="tray-view__icon-button tray-view__icon-button--accent"
          :aria-label="isSyncing ? '同步中' : '立即同步'"
          :disabled="isSyncing"
          @click="handleSync"
        >
          <BaseSyncIcon :is-spinning="isSyncing" />
        </button>
      </div>
    </div>

    <div class="tray-view__status" aria-live="polite">
      <span class="tray-view__dot" :class="{ 'tray-view__dot--live': liveCount > 0 }" />
      {{ liveCount }}/{{ quotaStore.visibleProviderList.length }} 來源連線 · {{ isSyncing ? '同步中…' : syncedClock }}
    </div>

    <div class="tray-view__list">
      <p v-if="quotaStore.snapshot.providerList.length === 0" class="tray-view__empty">正在偵測 AI 工具…</p>
      <p v-else-if="quotaStore.visibleProviderList.length === 0" class="tray-view__empty">所有工具都已關閉監控，可到儀表板開啟。</p>
      <TrayProviderRow
        v-for="provider in quotaStore.visibleProviderList"
        :key="provider.id"
        :provider="provider"
        :now="now"
        :is-syncing="isSyncing"
        @recheck="handleSync"
      />
    </div>

    <div class="tray-view__foot">
      <span class="tray-view__attention">
        <span class="tray-view__attention-label">最需注意</span>
        <span class="tray-view__attention-text" :class="attention ? `tray-view__attention-text--${attention.tone}` : ''">
          {{ attention?.text ?? '目前沒有可讀取的用量' }}
        </span>
      </span>
      <button type="button" class="tray-view__open" @click="handleOpenDashboard">開啟儀表板 →</button>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/abstracts' as *;

.tray-view {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--custom-color-line-hi);
  background-color: var(--custom-color-panel);

  &__head,
  &__foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  &__head {
    padding: 1rem 1.125rem;
    border-bottom: 1px solid var(--custom-color-line);
  }

  &__titles {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  &__eyebrow,
  &__attention-label {
    font-family: $custom-font-family-mono;
    font-size: 0.625rem;
    letter-spacing: 0.18em;
    color: var(--custom-color-muted);
  }

  &__title {
    font-size: 1.0625rem;
    font-weight: 700;
  }

  &__tools {
    display: flex;
    gap: 0.375rem;
  }

  &__icon-button {
    display: flex;
    align-items: center;
    justify-content: center;
    width: var(--custom-control-height);
    height: var(--custom-control-height);
    border: 1px solid var(--custom-color-line);
    border-radius: var(--custom-radius-md);
    background-color: var(--custom-color-panel-hi);
    color: var(--custom-color-text);
  }

  &__icon-button--accent {
    border-color: var(--custom-color-accent);
    background-color: var(--custom-color-accent-dim);
    color: var(--custom-color-accent-text);
  }

  &__status {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    padding: 0.5rem 1.125rem;
    border-bottom: 1px solid var(--custom-color-line);
    font-family: $custom-font-family-mono;
    font-size: var(--custom-font-size-xs);
    color: var(--custom-color-body);
  }

  &__dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background-color: var(--custom-color-muted);
  }

  &__dot--live {
    background-color: var(--custom-color-accent);
    box-shadow: 0 0 6px var(--custom-color-accent);
  }

  &__list {
    display: flex;
    flex-direction: column;
    padding: 0.25rem 1.125rem;
  }

  &__empty {
    padding: 1.5rem 0;
    font-size: var(--custom-font-size-md);
    text-align: center;
    color: var(--custom-color-muted);
  }

  &__foot {
    padding: 0.75rem 1.125rem 0.875rem;
    border-top: 1px solid var(--custom-color-line);
  }

  &__attention {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  &__attention-text {
    font-size: var(--custom-font-size-sm);
    font-weight: 600;
  }

  &__attention-text--warn {
    color: var(--custom-color-warn);
  }

  &__attention-text--crit {
    color: var(--custom-color-crit);
  }

  &__open {
    padding: 0.75rem 0.25rem;
    border: 0;
    background: transparent;
    font-size: var(--custom-font-size-md);
    font-weight: 600;
    color: var(--custom-color-accent-text);
  }
}
</style>
