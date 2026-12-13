<script setup lang="ts">
import { onMounted, ref } from 'vue';
import Icon from '../../components/Icon.vue';
import Drawer from '../../components/Drawer.vue';
import { adminApi } from '../../admin';
import { fmtBytes, fmtDateTime, fmtNum } from '../../format';

interface Doc {
  id: number;
  name: string;
  kind: string;
  sizeBytes: number;
  tokenEstimate: number;
  createdAt: string;
}

const docs = ref<Doc[]>([]);
const totalTokens = ref(0);
const error = ref('');
const success = ref('');
const busy = ref(false);
const loading = ref(true);
const over = ref(false);
const fileInput = ref<HTMLInputElement>();
const preview = ref<(Doc & { content: string }) | null>(null);

async function load() {
  const d = await adminApi<{ documents: Doc[]; totalTokens: number }>('/api/admin/documents');
  docs.value = d.documents;
  totalTokens.value = d.totalTokens;
}
onMounted(() =>
  load()
    .catch((e) => (error.value = `${e.message} Muat ulang halaman untuk mencoba lagi.`))
    .finally(() => (loading.value = false)),
);

async function upload(files: FileList | null | undefined) {
  const list = Array.from(files ?? []);
  if (!list.length) return;
  error.value = ''; // galat lama hilang saat memilih berkas baru
  success.value = '';
  busy.value = true;
  const done: string[] = [];
  for (const file of list) {
    if (file.size > 2 * 1024 * 1024) {
      error.value = `"${file.name}" terlalu besar (maksimal 2 MB).`;
      continue;
    }
    const form = new FormData();
    form.append('file', file);
    try {
      await adminApi('/api/admin/documents', { method: 'POST', body: form });
      done.push(file.name);
    } catch (e) {
      error.value = `${file.name}: ${e instanceof Error ? e.message : 'gagal diunggah.'}`;
    }
  }
  busy.value = false;
  if (fileInput.value) fileInput.value.value = '';
  if (done.length) success.value = `${done.length} dokumen ditambahkan.`;
  await load();
}

function onDrop(e: DragEvent) {
  over.value = false;
  upload(e.dataTransfer?.files);
}

async function openPreview(d: Doc) {
  try {
    preview.value = await adminApi<Doc & { content: string }>(`/api/admin/documents/${d.id}`);
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal membuka dokumen.';
  }
}

async function remove(d: Doc) {
  if (!confirm(`Hapus dokumen "${d.name}"? Bot tidak akan memakai isinya lagi.`)) return;
  error.value = '';
  success.value = '';
  try {
    await adminApi(`/api/admin/documents/${d.id}`, { method: 'DELETE' });
    success.value = `"${d.name}" dihapus.`;
    await load();
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal menghapus.';
  }
}
</script>

<template>
  <section>
    <div class="page-head">
      <div>
        <h1>Dokumen</h1>
        <p>Bot hanya menjawab dari dokumen ini. Semuanya dikirim utuh ke AI pada setiap pertanyaan.</p>
      </div>
    </div>

    <label class="drop" :class="{ over, busy }" @dragover.prevent="over = true" @dragleave="over = false" @drop.prevent="onDrop">
      <Icon name="upload" />
      <div class="big">{{ busy ? 'Mengunggah…' : 'Tarik berkas ke sini atau klik untuk memilih' }}</div>
      <div class="muted" style="font-size: 13px">DOCX, TXT, atau MD · maksimal 2 MB per berkas</div>
      <input ref="fileInput" type="file" accept=".docx,.txt,.md" multiple class="sr" :disabled="busy" @change="upload(($event.target as HTMLInputElement).files)" />
    </label>

    <div v-if="error" class="banner err" role="alert" style="margin-bottom: 14px"><Icon name="alert" /><span>{{ error }}</span></div>
    <div v-if="success" class="banner ok" role="status" style="margin-bottom: 14px"><Icon name="check" /><span>{{ success }}</span></div>

    <div class="card table-wrap">
      <table>
        <thead>
          <tr>
            <th>Nama</th>
            <th>Jenis</th>
            <th class="num hide-sm">Ukuran</th>
            <th class="num">Perkiraan token</th>
            <th class="hide-sm">Diunggah</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="d in docs" :key="d.id">
            <td><b>{{ d.name }}</b></td>
            <td><span class="badge tag">{{ d.kind.toUpperCase() }}</span></td>
            <td class="num hide-sm">{{ fmtBytes(d.sizeBytes) }}</td>
            <td class="num">±{{ fmtNum(d.tokenEstimate) }}</td>
            <td class="hide-sm muted nowrap">{{ fmtDateTime(d.createdAt) }}</td>
            <td>
              <div class="row-actions">
                <button class="btn sm ghost" type="button" @click="openPreview(d)"><Icon name="eye" />Pratinjau</button>
                <button class="btn sm ghost danger icon-btn" type="button" :aria-label="`Hapus ${d.name}`" @click="remove(d)"><Icon name="trash" /></button>
              </div>
            </td>
          </tr>
          <tr v-if="loading"><td colspan="6" class="empty" role="status">Memuat dokumen…</td></tr>
          <tr v-else-if="!docs.length"><td colspan="6" class="empty">Belum ada dokumen, jadi bot menjawab "tidak tahu" untuk semua pertanyaan. Unggah dokumen lewat kotak di atas.</td></tr>
        </tbody>
      </table>
      <div class="foot-sum">
        <span>{{ docs.length }} dokumen</span>
        <span>Total per pertanyaan: ±{{ fmtNum(totalTokens) }} token</span>
      </div>
    </div>

    <Drawer v-if="preview" :title="preview.name" @close="preview = null">
      <template #sub>Teks hasil ekstraksi (hanya baca) · ±{{ fmtNum(preview.tokenEstimate) }} token</template>
      <pre class="doc-preview">{{ preview.content }}</pre>
    </Drawer>
  </section>
</template>
