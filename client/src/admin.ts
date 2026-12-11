import { ref } from 'vue';
import { api, ApiError } from './api';
import { router } from './router';

/** Status masuk admin di memori; dicek ulang ke server saat halaman admin dibuka. */
export const authed = ref<boolean | null>(null);

export async function checkAuth(): Promise<boolean> {
  try {
    await api('/api/admin/me');
    authed.value = true;
  } catch {
    authed.value = false;
  }
  return authed.value;
}

/** Panggil API admin; bila sesi habis, arahkan ke halaman masuk. */
export async function adminApi<T = unknown>(url: string, init?: RequestInit): Promise<T> {
  try {
    return await api<T>(url, init);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) {
      authed.value = false;
      router.push({ name: 'login' });
    }
    throw e;
  }
}
