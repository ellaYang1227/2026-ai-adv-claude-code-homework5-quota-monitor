; 解除安裝時移除「開機時自動啟動」的登錄值，避免留下指向已刪除程式的啟動項目
; 值名稱是程式的 AppUserModelID（src/main/index.ts 的 setAppUserModelId），由 Electron 的 setLoginItemSettings 寫入
; 升級安裝時舊版也會執行解除安裝，此時保留，使用者的設定才不會因為更新而被關掉
!macro customUnInstall
  ${ifNot} ${isUpdated}
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "com.hexschool.quota-monitor"
    ; 使用者在工作管理員停用過時，Windows 另外記錄在這裡
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run" "com.hexschool.quota-monitor"
  ${endIf}
!macroend
