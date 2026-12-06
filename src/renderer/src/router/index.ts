import { createRouter, createWebHashHistory } from 'vue-router';

// 主程序以 #/dashboard、#/tray 載入不同視窗
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/dashboard' },
    { path: '/dashboard', name: 'dashboard', component: () => import('@/views/DashboardView.vue') },
    { path: '/tray', name: 'tray', component: () => import('@/views/TrayView.vue') },
  ],
});

export default router;
