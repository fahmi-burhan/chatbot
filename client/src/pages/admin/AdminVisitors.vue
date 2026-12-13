<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import Icon from '../../components/Icon.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import TranscriptDrawer from '../../components/TranscriptDrawer.vue';
import { adminApi } from '../../admin';
import { fmtDateTime } from '../../format';

interface Row {
  id: string;
  name: string | null;
  company: string | null;
  city: string | null;
  status: 'profiling' | 'active' | 'locked';
  createdAt: string;
  messageCount: number;
}

const rows = ref<Row[]>([]);
const q = ref('');
const status = ref('');
const error = ref('');
const loading = ref(true);
const open = ref<string | null>(null);

const query = computed(() => new URLSearchParams({ q: q.value.trim(), status: status.value }).toString());

async function load() {
  loading.value = true;
  try {
    rows.value = await adminApi<Row[]>(`/api/admin/sessions?${query.value}`);
    error.value = '';
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal memuat.';
  } finally {
    loading.value = false;
  }
}
onMounted(load);
let t: ReturnType<typeof setTimeout>;
watch(q, () => {
  clearTimeout(t);
  t = setTimeout(load, 300);
});
watch(status, load);
</script>

<template>
  <section>
    <div class="page-head">
      <div>
        <h1>Pengunjung</h1>
        <p>Profil dari perkenalan. Klik nama untuk membaca transkrip.</p>
      </div>
      <a class="btn" :href="`/api/admin/sessions.csv?${query}`" download><Icon name="down" />Ekspor CSV</a>
    </div>
    <div v-if="error" class="banner err" role="alert" style="margin-bottom: 14px">
      <Icon name="alert" /><span>{{ error }} <button class="btn sm" type="button" @click="load">Coba lagi</button></span>
    </div>
    <div class="card table-wrap">
      <div class="toolbar">
        <label class="sr" for="vs">Cari pengunjung</label>
        <input id="vs" v-model="q" class="field" type="search" placeholder="Cari nama, perusahaan, domisili" />
        <label class="sr" for="vf">Status</label>
        <select id="vf" v-model="status" class="field">
          <option value="">Semua status</option>
          <option value="active">Aktif</option>
          <option value="profiling">Perkenalan</option>
          <option value="locked">Terkunci</option>
        </select>
      </div>
      <table>
        <thead>
          <tr><th>Nama</th><th>Perusahaan</th><th>Domisili</th><th class="hide-sm">Mulai</th><th class="num">Pesan</th><th>Status</th></tr>
        </thead>
        <tbody>
          <tr v-for="r in rows" :key="r.id" class="click" @click="open = r.id">
            <td><button class="linkish" type="button" @click.stop="open = r.id">{{ r.name ?? 'Belum selesai perkenalan' }}</button></td>
            <td>{{ r.status === 'profiling' ? '–' : (r.company ?? 'Tidak ada') }}</td>
            <td>{{ r.city ?? '–' }}</td>
            <td class="hide-sm muted nowrap">{{ fmtDateTime(r.createdAt) }}</td>
            <td class="num">{{ r.messageCount }}</td>
            <td><StatusBadge :status="r.status" /></td>
          </tr>
          <tr v-if="loading && !rows.length"><td colspan="6" class="empty" role="status">Memuat pengunjung…</td></tr>
          <tr v-else-if="!rows.length && (q || status)"><td colspan="6" class="empty">Tidak ada pengunjung yang cocok. Ubah kata kunci atau pilih "Semua status".</td></tr>
          <tr v-else-if="!rows.length"><td colspan="6" class="empty">Belum ada pengunjung. Sesi muncul di sini begitu seseorang menulis di halaman chat.</td></tr>
        </tbody>
      </table>
    </div>
    <TranscriptDrawer v-if="open" :session-id="open" @close="open = null" />
  </section>
</template>
