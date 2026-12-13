<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Icon from '../../components/Icon.vue';
import { api } from '../../api';
import { authed } from '../../admin';
import { theme, toggleTheme } from '../../theme';

const router = useRouter();
const route = useRoute();
async function logout() {
  await api('/api/admin/logout', { method: 'POST' }).catch(() => {});
  authed.value = false;
  router.push({ name: 'login' });
}

// Di layar sempit, sidebar menjadi laci dari kiri yang dibuka lewat tombol "Menu" di bilah atas.
const open = ref(false);
const menuBtn = ref<HTMLButtonElement>();
const side = ref<HTMLElement>();

function openMenu() {
  open.value = true;
  nextTick(() => side.value?.querySelector<HTMLElement>('.nav')?.focus());
}
function closeMenu(returnFocus = true) {
  if (!open.value) return;
  open.value = false;
  if (returnFocus) menuBtn.value?.focus();
}
watch(() => route.fullPath, () => closeMenu(false));

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') closeMenu();
}
onMounted(() => document.addEventListener('keydown', onKey));
onBeforeUnmount(() => document.removeEventListener('keydown', onKey));
</script>

<template>
  <div class="admin" :class="{ 'menu-open': open }">
    <header class="mob-bar">
      <button ref="menuBtn" class="btn ghost" type="button" aria-controls="admin-side" :aria-expanded="open" @click="openMenu">
        <Icon name="menu" />Menu
      </button>
      <div class="brand"><span class="mark"><Icon name="spark" /></span>Asisten <span class="brand-sub">Admin</span></div>
    </header>
    <div class="side-backdrop" @click="closeMenu()"></div>
    <nav id="admin-side" ref="side" class="side" aria-label="Menu admin">
      <div class="brand">
        <span class="mark"><Icon name="spark" /></span>Asisten <span class="brand-sub">Admin</span>
        <button class="btn ghost icon-btn side-close" type="button" aria-label="Tutup menu" @click="closeMenu()"><Icon name="x" /></button>
      </div>
      <div class="nav-label">Pantau</div>
      <RouterLink class="nav" :to="{ name: 'dashboard' }"><Icon name="chart" />Dashboard</RouterLink>
      <RouterLink class="nav" :to="{ name: 'unanswered' }"><Icon name="help" />Tak terjawab</RouterLink>
      <RouterLink class="nav" :to="{ name: 'visitors' }"><Icon name="users" />Pengunjung</RouterLink>
      <div class="nav-label">Kelola</div>
      <RouterLink class="nav" :to="{ name: 'documents' }"><Icon name="file" />Dokumen</RouterLink>
      <RouterLink class="nav" :to="{ name: 'settings' }"><Icon name="gear" />Pengaturan</RouterLink>
      <div class="spacer"></div>
      <button class="nav" type="button" @click="toggleTheme"><Icon :name="theme === 'dark' ? 'sun' : 'moon'" />{{ theme === 'dark' ? 'Tema terang' : 'Tema gelap' }}</button>
      <button class="nav" type="button" @click="logout"><Icon name="out" />Keluar</button>
    </nav>
    <main class="main"><RouterView /></main>
  </div>
</template>
