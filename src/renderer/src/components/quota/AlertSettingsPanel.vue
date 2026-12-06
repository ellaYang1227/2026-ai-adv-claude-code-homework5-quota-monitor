<script setup lang="ts">
import { ALERT_THRESHOLD_LIST, ResetReminder, SYNC_INTERVAL_MINUTE_LIST } from '@shared/types/models/settings.model';
import BaseSelect from '@/components/base/BaseSelect.vue';
import BaseSwitch from '@/components/base/BaseSwitch.vue';
import type { SelectOption } from '@/types/quota-view.types';

const alertThreshold = defineModel<number>('alertThreshold', { required: true });
const resetReminder = defineModel<ResetReminder>('resetReminder', { required: true });
const syncIntervalMinutes = defineModel<number>('syncIntervalMinutes', { required: true });
const isLaunchAtLogin = defineModel<boolean>('isLaunchAtLogin', { required: true });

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
</script>

<template>
  <section id="alert-settings" class="alert-panel" aria-labelledby="alert-panel-title" tabindex="-1">
    <h2 id="alert-panel-title" class="alert-panel__title">提醒規則</h2>
    <div class="alert-panel__fields">
      <BaseSelect v-model="alertThreshold" label="THRESHOLD · 用量達到時提醒" :option-list="THRESHOLD_OPTION_LIST" is-mono />
      <BaseSelect v-model="resetReminder" label="RESET · 重置前提醒" :option-list="RESET_REMINDER_OPTION_LIST" />
      <BaseSelect v-model="syncIntervalMinutes" label="SYNC · 同步頻率" :option-list="SYNC_INTERVAL_OPTION_LIST" />
      <div class="alert-panel__startup">
        <span class="alert-panel__startup-info">
          <span class="alert-panel__startup-name">開機時自動啟動</span>
          <span class="alert-panel__startup-hint">登入系統後直接常駐系統匣，不開啟儀表板</span>
        </span>
        <BaseSwitch v-model="isLaunchAtLogin" label="開機時自動啟動" />
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
.alert-panel {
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

  &__fields {
    display: flex;
    flex-direction: column;
    gap: 0.875rem;
  }

  &__startup {
    display: flex;
    gap: 0.75rem;
    align-items: center;
    min-height: 3.625rem;
    padding: 0.375rem 0.375rem 0.375rem 0.875rem;
    border: 1px solid var(--custom-color-line);
    border-radius: var(--custom-radius-md);
    background-color: var(--custom-color-panel-hi);
  }

  &__startup-info {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 2px;
  }

  &__startup-name {
    font-size: var(--custom-font-size-base);
    font-weight: 600;
  }

  &__startup-hint {
    font-size: var(--custom-font-size-sm);
    color: var(--custom-color-muted);
  }
}
</style>
