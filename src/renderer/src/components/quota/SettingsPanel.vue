<script setup lang="ts">
import { ALERT_THRESHOLD_LIST, ResetReminder, SYNC_INTERVAL_MINUTE_LIST } from '@shared/types/models/settings.model';
import BaseSelect from '@/components/base/BaseSelect.vue';
import BaseSwitch from '@/components/base/BaseSwitch.vue';
import type { SelectOption } from '@/types/quota-view.types';

const alertThreshold = defineModel<number>('alertThreshold', { required: true });
const resetReminder = defineModel<ResetReminder>('resetReminder', { required: true });
const syncIntervalMinutes = defineModel<number>('syncIntervalMinutes', { required: true });
const isLaunchAtLogin = defineModel<boolean>('isLaunchAtLogin', { required: true });
const isAutoUpdateCheck = defineModel<boolean>('isAutoUpdateCheck', { required: true });

const THRESHOLD_OPTION_LIST: SelectOption<number>[] = ALERT_THRESHOLD_LIST.map((value) => ({ value, label: `${value}%` }));

const RESET_REMINDER_OPTION_LIST: SelectOption<ResetReminder>[] = [
  { value: ResetReminder.AtReset, label: '重置時通知' },
  { value: ResetReminder.Before15Minutes, label: '重置前 15 分鐘' },
  { value: ResetReminder.Off, label: '不通知' },
];

const SYNC_INTERVAL_OPTION_LIST: SelectOption<number>[] = SYNC_INTERVAL_MINUTE_LIST.map((value) => ({
  value,
  label: value === 0 ? '手動' : `每 ${value} 分鐘`,
}));

// macOS 沒有付費簽章，系統不允許自動安裝，只能通知
const UPDATE_HINT = window.quotaApi.platform === 'darwin'
  ? '每 6 小時到 GitHub 檢查，有新版時通知並開啟下載頁'
  : '每 6 小時到 GitHub 檢查，自動下載並在結束程式時安裝';
</script>

<template>
  <section id="settings" class="settings-panel" aria-labelledby="settings-panel-title" tabindex="-1">
    <h2 id="settings-panel-title" class="settings-panel__title">設定</h2>
    <div class="settings-panel__group" role="group" aria-labelledby="settings-panel-notify">
      <h3 id="settings-panel-notify" class="settings-panel__group-title">通知</h3>
      <BaseSelect v-model="alertThreshold" label="THRESHOLD · 用量達到時提醒" :option-list="THRESHOLD_OPTION_LIST" is-mono />
      <BaseSelect v-model="resetReminder" label="RESET · 重置前提醒" :option-list="RESET_REMINDER_OPTION_LIST" />
    </div>
    <div class="settings-panel__group settings-panel__group--divided" role="group" aria-labelledby="settings-panel-general">
      <h3 id="settings-panel-general" class="settings-panel__group-title">一般</h3>
      <BaseSelect v-model="syncIntervalMinutes" label="SYNC · 同步頻率" :option-list="SYNC_INTERVAL_OPTION_LIST" />
      <div class="settings-panel__toggle">
        <span class="settings-panel__toggle-info">
          <span class="settings-panel__toggle-name">開機時自動啟動</span>
          <span class="settings-panel__toggle-hint">登入系統後直接常駐系統匣，不開啟儀表板</span>
        </span>
        <BaseSwitch v-model="isLaunchAtLogin" label="開機時自動啟動" />
      </div>
      <div class="settings-panel__toggle">
        <span class="settings-panel__toggle-info">
          <span class="settings-panel__toggle-name">自動檢查更新</span>
          <span class="settings-panel__toggle-hint">{{ UPDATE_HINT }}</span>
        </span>
        <BaseSwitch v-model="isAutoUpdateCheck" label="自動檢查更新" />
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
.settings-panel {
  display: flex;
  flex: 1 1 30rem;
  flex-direction: column;
  gap: 1rem;
  min-width: 0;
  padding: 1.25rem;
  border: 1px solid var(--custom-color-line);
  border-radius: var(--custom-radius-lg);
  background-color: var(--custom-color-panel);

  &:focus-visible {
    outline-offset: 4px;
  }

  &__title {
    font-size: var(--custom-font-size-xl);
    font-weight: 700;
  }

  &__group {
    display: flex;
    flex-direction: column;
    gap: 0.875rem;

    &--divided {
      padding-top: 1rem;
      border-top: 1px solid var(--custom-color-line);
    }
  }

  &__group-title {
    font-size: var(--custom-font-size-base);
    font-weight: 600;
    color: var(--custom-color-body);
  }

  &__toggle {
    display: flex;
    gap: 0.75rem;
    align-items: center;
    min-height: 3.625rem;
    padding: 0.375rem 0.375rem 0.375rem 0.875rem;
    border: 1px solid var(--custom-color-line);
    border-radius: var(--custom-radius-md);
    background-color: var(--custom-color-panel-hi);
  }

  &__toggle-info {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 2px;
  }

  &__toggle-name {
    font-size: var(--custom-font-size-base);
    font-weight: 600;
  }

  &__toggle-hint {
    font-size: var(--custom-font-size-sm);
    color: var(--custom-color-muted);
  }
}
</style>
