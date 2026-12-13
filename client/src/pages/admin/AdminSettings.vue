<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref } from 'vue';
import Icon from '../../components/Icon.vue';
import { adminApi } from '../../admin';
import { ApiError } from '../../api';

interface Settings {
  greeting: string;
  profileQ1: string;
  profileQ2: string;
  profileQ3: string;
  closingMessage: string;
  model: string;
  extraInstructions: string;
  ratePerMinute: number | string;
  maxMessageChars: number | string;
  maxMessagesPerSession: number | string;
}
type Key = keyof Settings;

const form = reactive<Settings>({
  greeting: '',
  profileQ1: '',
  profileQ2: '',
  profileQ3: '',
  closingMessage: '',
  model: '',
  extraInstructions: '',
  ratePerMinute: '',
  maxMessageChars: '',
  maxMessagesPerSession: '',
});
const errors = reactive<Partial<Record<Key, string>>>({});
const banner = ref('');
const saved = ref(false);
const busy = ref(false);
const loaded = ref(false);
const models = ref<string[]>([]);
const modelsLive = ref(true);

const modelOptions = computed(() => (models.value.includes(form.model) || !form.model ? models.value : [form.model, ...models.value]));

onMounted(async () => {
  try {
    Object.assign(form, await adminApi<Settings>('/api/admin/settings'));
    loaded.value = true;
  } catch (e) {
    banner.value = e instanceof Error ? e.message : 'Gagal memuat pengaturan.';
  }
  try {
    const m = await adminApi<{ models: string[]; live: boolean }>('/api/admin/models');
    models.value = m.models;
    modelsLive.value = m.live;
  } catch {
    modelsLive.value = false;
  }
});

// Galat isian dan banner hilang begitu isian terkait diubah.
function touched(k: Key) {
  delete errors[k];
  saved.value = false;
  if (!Object.keys(errors).length) banner.value = '';
}

const REQUIRED: Key[] = ['greeting', 'profileQ1', 'profileQ2', 'profileQ3', 'closingMessage', 'model', 'ratePerMinute', 'maxMessageChars', 'maxMessagesPerSession'];

async function focusFirstError() {
  await nextTick();
  const first = REQUIRED.concat(['extraInstructions']).find((k) => errors[k]);
  if (first) document.getElementById(`s-${first}`)?.focus();
}

async function save() {
  saved.value = false;
  for (const k of Object.keys(errors) as Key[]) delete errors[k];
  for (const k of REQUIRED) if (String(form[k]).trim() === '') errors[k] = 'Wajib diisi.';
  if (Object.keys(errors).length) {
    banner.value = 'Periksa isian yang ditandai.';
    return focusFirstError();
  }
  busy.value = true;
  try {
    const data = await adminApi<Settings>('/api/admin/settings', { method: 'PUT', body: JSON.stringify(form) });
    Object.assign(form, data);
    banner.value = '';
    saved.value = true;
  } catch (e) {
    if (e instanceof ApiError) {
      Object.assign(errors, e.errors);
      banner.value = e.message;
      focusFirstError();
    } else banner.value = 'Gagal menyimpan.';
  } finally {
    busy.value = false;
  }
}

const textFields: { key: Key; label: string; help?: string; area?: boolean }[] = [
  { key: 'greeting', label: 'Pesan sapaan', help: 'Tampil besar di layar awal chat.' },
  { key: 'profileQ1', label: 'Pertanyaan perkenalan 1 · nama' },
  { key: 'profileQ2', label: 'Pertanyaan perkenalan 2 · perusahaan', help: 'Tulis {nama} untuk menyebut nama pengunjung. Pengunjung bisa memilih "Tidak ada".' },
  { key: 'profileQ3', label: 'Pertanyaan perkenalan 3 · domisili' },
  { key: 'closingMessage', label: 'Pesan penutup (sesi terkunci)', area: true, help: 'Dikirim saat pertanyaan ketiga berturut-turut di luar dokumen.' },
];
const numFields: { key: Key; label: string }[] = [
  { key: 'ratePerMinute', label: 'Pesan per menit per IP' },
  { key: 'maxMessageChars', label: 'Panjang pesan maks. (karakter)' },
  { key: 'maxMessagesPerSession', label: 'Pertanyaan maks. per sesi' },
];
</script>

<template>
  <section>
    <div class="page-head">
      <div>
        <h1>Pengaturan</h1>
        <p>Perubahan langsung berlaku untuk pesan berikutnya.</p>
      </div>
    </div>

    <form v-if="loaded" class="form" novalidate @submit.prevent="save">
      <div v-if="banner" class="banner err" role="alert"><Icon name="alert" /><span>{{ banner }}</span></div>
      <div v-if="saved" class="banner ok" role="status"><Icon name="check" /><span>Pengaturan disimpan.</span></div>

      <section class="card card-pad">
        <h2>Teks bot</h2>
        <div v-for="f in textFields" :key="f.key" class="fg">
          <label :for="`s-${f.key}`">{{ f.label }}</label>
          <textarea
            v-if="f.area"
            :id="`s-${f.key}`"
            v-model="form[f.key] as string"
            class="field"
            :class="{ err: errors[f.key] }"
            :aria-invalid="!!errors[f.key]"
            :aria-describedby="errors[f.key] ? `e-${f.key}` : undefined"
            @input="touched(f.key)"
          ></textarea>
          <input
            v-else
            :id="`s-${f.key}`"
            v-model="form[f.key]"
            class="field"
            :class="{ err: errors[f.key] }"
            :aria-invalid="!!errors[f.key]"
            :aria-describedby="errors[f.key] ? `e-${f.key}` : undefined"
            @input="touched(f.key)"
          />
          <div v-if="errors[f.key]" :id="`e-${f.key}`" class="ferr"><Icon name="alert" />{{ errors[f.key] }}</div>
          <div v-else-if="f.help" class="help">{{ f.help }}</div>
        </div>
      </section>

      <section class="card card-pad">
        <h2>AI</h2>
        <div class="fg">
          <label for="s-model">Model</label>
          <select id="s-model" v-model="form.model" class="field" :class="{ err: errors.model }" :aria-invalid="!!errors.model" @change="touched('model')">
            <option v-for="m in modelOptions" :key="m" :value="m">{{ m }}</option>
          </select>
          <div v-if="errors.model" class="ferr"><Icon name="alert" />{{ errors.model }}</div>
          <div v-else class="help">
            {{ modelsLive ? 'Daftar diambil langsung dari copilotku.' : 'Daftar model dari copilotku tidak bisa diambil saat ini.' }}
            Bawaan: GPT-6.2 Astra.
          </div>
        </div>
        <div class="fg">
          <label for="s-extraInstructions">Instruksi tambahan</label>
          <textarea
            id="s-extraInstructions"
            v-model="form.extraInstructions"
            class="field"
            :class="{ err: errors.extraInstructions }"
            placeholder="Mis. jawab singkat, maksimal 3 paragraf; sebut nomor pasal bila ada."
            @input="touched('extraInstructions')"
          ></textarea>
          <div v-if="errors.extraInstructions" class="ferr"><Icon name="alert" />{{ errors.extraInstructions }}</div>
          <div v-else class="help">Ditambahkan ke instruksi sistem. Aturan "hanya dari dokumen" tetap berlaku.</div>
        </div>
      </section>

      <section class="card card-pad">
        <h2>Pembatas</h2>
        <div class="row3">
          <div v-for="f in numFields" :key="f.key" class="fg">
            <label :for="`s-${f.key}`">{{ f.label }}</label>
            <input
              :id="`s-${f.key}`"
              v-model="form[f.key]"
              class="field"
              :class="{ err: errors[f.key] }"
              type="number"
              min="1"
              inputmode="numeric"
              :aria-invalid="!!errors[f.key]"
              @input="touched(f.key)"
            />
            <div v-if="errors[f.key]" class="ferr"><Icon name="alert" />{{ errors[f.key] }}</div>
          </div>
        </div>
      </section>

      <div class="form-actions"><button class="btn primary" type="submit" :disabled="busy">{{ busy ? 'Menyimpan…' : 'Simpan pengaturan' }}</button></div>
    </form>
    <div v-else-if="banner" class="banner err" role="alert"><Icon name="alert" /><span>{{ banner }} Muat ulang halaman untuk mencoba lagi.</span></div>
    <div v-else class="state" role="status">Memuat pengaturan…</div>
  </section>
</template>
