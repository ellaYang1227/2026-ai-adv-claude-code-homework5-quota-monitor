import type { QuotaApi } from '../src/shared/types/api/ipc.types';

declare global {
  interface Window {
    /** preload 提供的主程序 API */
    quotaApi: QuotaApi
  }
}

export {};
