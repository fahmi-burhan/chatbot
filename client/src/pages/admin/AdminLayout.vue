<script setup lang="ts">
import { useRouter } from 'vue-router';
import Icon from '../../components/Icon.vue';
import { api } from '../../api';
import { authed } from '../../admin';
import { theme, toggleTheme } from '../../theme';

const router = useRouter();
async function logout() {
  await api('/api/admin/logout', { method: 'POST' }).catch(() => {});
  authed.value = false;
  router.push({ name: 'login' });
}
</script>

<template>
  <div class="admin">
    <nav class="side" aria-label="Menu admin">
      <div class="brand"><span class="mark"><Icon name="spark" /></span>Asisten · Admin</div>
      <RouterLink class="nav" :to="{ name: 'dashboard' }"><Icon name="chart" />Dashboard</RouterLink>
      <RouterLink class="nav" :to="{ name: 'documents' }"><Icon name="file" />Dokumen</RouterLink>
      <RouterLink class="nav" :to="{ name: 'visitors' }"><Icon name="users" />Pengunjung</RouterLink>
      <RouterLink class="nav" :to="{ name: 'unanswered' }"><Icon name="help" />Tak terjawab</RouterLink>
      <RouterLink class="nav" :to="{ name: 'settings' }"><Icon name="gear" />Pengaturan</RouterLink>
      <div class="spacer"></div>
      <button class="nav" @click="toggleTheme"><Icon :name="theme === 'dark' ? 'sun' : 'moon'" />{{ theme === 'dark' ? 'Tema terang' : 'Tema gelap' }}</button>
      <button class="nav" @click="logout"><Icon name="out" />Keluar</button>
    </nav>
    <main class="main"><RouterView /></main>
  </div>
</template>
