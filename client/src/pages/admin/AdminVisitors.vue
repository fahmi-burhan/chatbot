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
        <h2>Pengunjung</h2>
        <p>Klik baris untuk membaca transkrip.</p>
      </div>
      <a class="btn" :href="`/api/admin/sessions.csv?${query}`" download><Icon name="down" />Ekspor CSV</a>
    </div>
    <div v-if="error" class="banner err" role="alert" style="margin-bottom: 14px">{{ error }}</div>
    <div class="card" style="overflow-x: auto">
      <div class="toolbar">
        <label class="sr" for="vs">Cari pengunjung</label>
        <input id="vs" v-model="q" class="field" type="search" placeholder="Cari nama, perusahaan, domisili" />
        <label class="sr" for="vf">Status</label>
        <select id="vf" v-model="status" class="field">
          <option value="">Semua status</option>
          <option value="active">Aktif</option>
          <option value="profiling">Profiling</option>
          <option value="locked">Terkunci</option>
        </select>
      </div>
      <table>
        <thead>
          <tr><th>Nama</th><th>Perusahaan</th><th>Domisili</th><th class="hide-sm">Mulai</th><th class="num">Pesan</th><th>Status</th></tr>
        </thead>
        <tbody>
          <tr v-for="r in rows" :key="r.id" class="click" tabindex="0" @click="open = r.id" @keydown.enter="open = r.id">
            <td><b>{{ r.name ?? '–' }}</b></td>
            <td>{{ r.status === 'profiling' ? '–' : (r.company ?? 'Tidak ada') }}</td>
            <td>{{ r.city ?? '–' }}</td>
            <td class="hide-sm muted nowrap">{{ fmtDateTime(r.createdAt) }}</td>
            <td class="num">{{ r.messageCount }}</td>
            <td><StatusBadge :status="r.status" /></td>
          </tr>
          <tr v-if="!loading && !rows.length"><td colspan="6" class="empty">Belum ada pengunjung{{ q || status ? ' yang cocok' : '' }}.</td></tr>
        </tbody>
      </table>
    </div>
    <TranscriptDrawer v-if="open" :session-id="open" @close="open = null" />
  </section>
</template>
