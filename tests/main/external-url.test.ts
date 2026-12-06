import { describe, expect, it, vi } from 'vitest';

vi.mock('electron', () => ({ app: {}, BrowserWindow: class {}, nativeTheme: {}, screen: {}, shell: {} }));

const { isAllowedExternalUrl } = await import('../../src/main/windows/window-manager');

describe('isAllowedExternalUrl', () => {
  it('允許官方說明網域', () => {
    expect(isAllowedExternalUrl('https://support.claude.com/en/articles/11049741-what-is-the-max-plan')).toBe(true);
  });

  it('允許本專案的版本紀錄頁', () => {
    expect(isAllowedExternalUrl('https://github.com/ellaYang1227/2026-ai-adv-claude-code-homework5-quota-monitor/releases')).toBe(true);
  });

  it('github.com 只允許列出的完整網址', () => {
    expect(isAllowedExternalUrl('https://github.com/someone/other-repo')).toBe(false);
    expect(isAllowedExternalUrl('https://github.com/ellaYang1227/2026-ai-adv-claude-code-homework5-quota-monitor/releases/../../other')).toBe(false);
  });

  it('拒絕非 https 與無效網址', () => {
    expect(isAllowedExternalUrl('http://support.claude.com/')).toBe(false);
    expect(isAllowedExternalUrl('not a url')).toBe(false);
  });
});
