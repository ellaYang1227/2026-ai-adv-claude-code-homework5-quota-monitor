<script setup lang="ts">
import { computed } from 'vue';
import { QUOTA_RULES, QUOTA_RULES_REVISION } from '@shared/constants/QUOTA_RULES';
import type { ProviderId } from '@shared/types/models/quota.model';

const props = defineProps<{
  providerId: ProviderId
  /** 摘要左側顯示的資料來源 */
  sourceText: string
}>();

const rule = computed(() => QUOTA_RULES[props.providerId]);

// 連結交給主程序用預設瀏覽器開啟（白名單驗證在主程序）
const handleOpenLink = () => window.quotaApi.openExternal(rule.value.href);
</script>

<template>
  <details class="rule-details">
    <summary class="rule-details__summary">
      <span class="rule-details__source">SRC · {{ sourceText }}</span>
      <span class="rule-details__toggle">
        計算方式
        <svg class="rule-details__chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </span>
    </summary>
    <div class="rule-details__body">
      <dl class="rule-details__list">
        <div v-for="item in rule.items" :key="item.title" class="rule-details__item">
          <dt class="rule-details__term">{{ item.title }}</dt>
          <dd class="rule-details__description">{{ item.description }}</dd>
        </div>
      </dl>
      <div class="rule-details__foot">
        <span>整理自官方說明 · {{ QUOTA_RULES_REVISION }}</span>
        <a :href="rule.href" class="rule-details__link" @click.prevent="handleOpenLink">{{ rule.linkText }} ↗</a>
      </div>
    </div>
  </details>
</template>

<style scoped lang="scss">
@use '@/assets/styles/abstracts' as *;

.rule-details {
  border-top: 1px solid var(--custom-color-line);

  &__summary {
    display: flex;
    gap: 0.75rem;
    align-items: center;
    justify-content: space-between;
    min-height: var(--custom-control-height);
    padding: 0 1.25rem;
    font-family: $custom-font-family-mono;
    font-size: var(--custom-font-size-xs);
    color: var(--custom-color-muted);
    cursor: pointer;
    list-style: none;

    &::-webkit-details-marker {
      display: none;
    }
  }

  &__toggle {
    display: flex;
    gap: 0.375rem;
    align-items: center;
    color: var(--custom-color-accent-text);
  }

  &__chevron {
    transition: transform 0.15s;
  }

  &[open] &__chevron {
    transform: rotate(180deg);
  }

  &__body {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding: 0.25rem 1.25rem 1.125rem;
  }

  &__list {
    display: flex;
    flex-direction: column;
  }

  &__item {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    padding: 0.625rem 0;
    border-top: 1px solid var(--custom-color-line);
  }

  &__term {
    font-family: $custom-font-family-mono;
    font-size: var(--custom-font-size-sm);
    font-weight: 500;
    color: var(--custom-color-accent-text);
  }

  &__description {
    font-family: $custom-font-family-body;
    font-size: var(--custom-font-size-md);
    line-height: 1.6;
    color: var(--custom-color-body);
  }

  &__foot {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    justify-content: space-between;
    font-family: $custom-font-family-mono;
    font-size: var(--custom-font-size-xs);
    color: var(--custom-color-muted);
  }
}
</style>
