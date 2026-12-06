import { onMounted, readonly, ref } from 'vue';

/**
 * 目前程式版本（來自 package.json）
 * @returns 唯讀的版本號；讀到之前為 null
 */
export const useAppVersion = () => {
  const version = ref<string | null>(null);

  onMounted(async () => {
    version.value = await window.quotaApi.getAppVersion();
  });

  return readonly(version);
};
