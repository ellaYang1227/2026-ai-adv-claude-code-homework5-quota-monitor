import { contextBridge, ipcRenderer } from 'electron';
import type { IpcRendererEvent } from 'electron';
import { IpcChannel } from '@shared/types/api/ipc.types';
import type { QuotaApi, Unsubscribe } from '@shared/types/api/ipc.types';

const subscribe = <T>(channel: string, listener: (payload: T) => void): Unsubscribe => {
  const handler = (_event: IpcRendererEvent, payload: T) => listener(payload);
  ipcRenderer.on(channel, handler);
  return () => ipcRenderer.removeListener(channel, handler);
};

const quotaApi: QuotaApi = {
  platform: process.platform,
  getSnapshot: () => ipcRenderer.invoke(IpcChannel.GetSnapshot),
  sync: () => ipcRenderer.invoke(IpcChannel.Sync),
  onSnapshotUpdated: (listener) => subscribe(IpcChannel.SnapshotUpdated, listener),
  getSettings: () => ipcRenderer.invoke(IpcChannel.GetSettings),
  updateSettings: (patch) => ipcRenderer.invoke(IpcChannel.UpdateSettings, patch),
  onSettingsUpdated: (listener) => subscribe(IpcChannel.SettingsUpdated, listener),
  openDashboard: () => ipcRenderer.send(IpcChannel.OpenDashboard),
  hideDashboard: () => ipcRenderer.send(IpcChannel.HideDashboard),
  resizeTray: (height) => ipcRenderer.send(IpcChannel.ResizeTray, height),
  openExternal: (url) => ipcRenderer.send(IpcChannel.OpenExternal, url),
  getAppVersion: () => ipcRenderer.invoke(IpcChannel.GetAppVersion),
};

contextBridge.exposeInMainWorld('quotaApi', quotaApi);
