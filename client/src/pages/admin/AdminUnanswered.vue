<script setup lang="ts">
import { onMounted, ref } from 'vue';
import TranscriptDrawer from '../../components/TranscriptDrawer.vue';
import { adminApi } from '../../admin';
import { fmtDateTime } from '../../format';

interface Row {
  id: number;
  content: string;
  createdAt: string;
  sessionId: string;
  name: string | null;
}
const rows = ref<Row[]>([]);
const loading = ref(true);
const error = ref('');
const open = ref<string | null>(null);

onMounted(async () => {
  try {
    rows.value = await adminApi<Row[]>('/api/admin/unanswered');
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal memuat.';
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <section>
    <div class="page-head">
      <div>
        <h2>Tak terjawab</h2>
        <p>Pertanyaan yang dijawab "tidak tahu". Gunakan untuk melengkapi dokumen.</p>
      </div>
    </div>
    <div v-if="error" class="banner err" role="alert" style="margin-bottom: 14px">{{ error }}</div>
    <div class="card" style="overflow-x: auto">
      <table>
        <thead><tr><th>Pertanyaan</th><th>Pengunjung</th><th class="hide-sm">Waktu</th><th></th></tr></thead>
        <tbody>
          <tr v-for="r in rows" :key="r.id">
            <td>{{ r.content }}</td>
            <td>{{ r.name ?? '–' }}</td>
            <td class="hide-sm muted nowrap">{{ fmtDateTime(r.createdAt) }}</td>
            <td><button class="btn sm ghost" @click="open = r.sessionId">Lihat sesi</button></td>
          </tr>
          <tr v-if="!loading && !rows.length"><td colspan="4" class="empty">Belum ada pertanyaan yang tak terjawab.</td></tr>
        </tbody>
      </table>
    </div>
    <TranscriptDrawer v-if="open" :session-id="open" @close="open = null" />
  </section>
</template>
