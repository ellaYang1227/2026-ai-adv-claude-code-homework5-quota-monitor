import { onUnmounted, readonly, ref } from 'vue';

/**
 * 每隔一段時間更新的目前時間，用來刷新倒數文字
 * @param intervalMs - 更新間隔，預設 30 秒
 * @returns 唯讀的目前時間
 */
export const useNow = (intervalMs = 30_000) => {
  const now = ref(new Date());
  const timer = window.setInterval(() => {
    now.value = new Date();
  }, intervalMs);

  onUnmounted(() => window.clearInterval(timer));

  return readonly(now);
};
