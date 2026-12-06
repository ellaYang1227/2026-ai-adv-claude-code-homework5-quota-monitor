import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { AppSettings } from '@shared/types/models/settings.model';
import { sanitizeSettings } from '../utils/sanitize-settings';

export interface SettingsStore {
  get: () => AppSettings
  /** 合併部分設定並寫入檔案，回傳更新後的完整設定 */
  update: (patch: Partial<AppSettings>) => Promise<AppSettings>
}

/**
 * 建立設定存取；設定以 JSON 存在使用者資料夾，讀取失敗時使用預設值
 * @param filePath - 設定檔完整路徑
 * @returns 設定存取介面
 */
export const createSettingsStore = async (filePath: string): Promise<SettingsStore> => {
  let settings: AppSettings;
  try {
    settings = sanitizeSettings(JSON.parse(await readFile(filePath, 'utf8')));
  } catch (_error) {
    // 第一次啟動或檔案損毀：使用預設值，下次儲存時覆寫
    settings = sanitizeSettings(null);
  }

  const save = async () => {
    await mkdir(dirname(filePath), { recursive: true });
    // 先寫暫存檔再改名，避免寫到一半當機留下損毀的設定檔
    const tempPath = `${filePath}.tmp`;
    await writeFile(tempPath, JSON.stringify(settings, null, 2), 'utf8');
    await rename(tempPath, filePath);
  };

  return {
    get: () => settings,
    update: async (patch) => {
      settings = sanitizeSettings({ ...settings, ...patch });
      await save();
      return settings;
    },
  };
};
