import { createRouter, createWebHistory } from 'vue-router';
import ChatPage from './pages/ChatPage.vue';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'chat', component: ChatPage, meta: { title: 'Asisten' } },
    { path: '/admin/masuk', name: 'login', component: () => import('./pages/admin/AdminLogin.vue'), meta: { title: 'Masuk admin' } },
    {
      path: '/admin',
      component: () => import('./pages/admin/AdminLayout.vue'),
      meta: { admin: true },
      children: [
        { path: '', name: 'dashboard', component: () => import('./pages/admin/AdminDashboard.vue'), meta: { title: 'Dashboard' } },
        { path: 'dokumen', name: 'documents', component: () => import('./pages/admin/AdminDocuments.vue'), meta: { title: 'Dokumen' } },
        { path: 'pengunjung', name: 'visitors', component: () => import('./pages/admin/AdminVisitors.vue'), meta: { title: 'Pengunjung' } },
        { path: 'tak-terjawab', name: 'unanswered', component: () => import('./pages/admin/AdminUnanswered.vue'), meta: { title: 'Tak terjawab' } },
        { path: 'pengaturan', name: 'settings', component: () => import('./pages/admin/AdminSettings.vue'), meta: { title: 'Pengaturan' } },
      ],
    },
    { path: '/:rest(.*)', redirect: '/' },
  ],
});

router.beforeEach(async (to) => {
  if (to.matched.some((r) => r.meta.admin)) {
    const { authed, checkAuth } = await import('./admin');
    if (authed.value !== true && !(await checkAuth())) return { name: 'login' };
  }
});

router.afterEach((to) => {
  const t = to.meta.title as string | undefined;
  document.title = to.matched.some((r) => r.meta.admin) ? `${t} · Admin Asisten` : (t ?? 'Asisten');
});
