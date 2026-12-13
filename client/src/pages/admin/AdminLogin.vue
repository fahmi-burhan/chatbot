<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import Icon from '../../components/Icon.vue';
import { api, ApiError } from '../../api';
import { authed } from '../../admin';

const router = useRouter();
const pin = ref('');
const error = ref('');
const busy = ref(false);
const input = ref<HTMLInputElement>();

onMounted(() => input.value?.focus());

function onInput() {
  pin.value = pin.value.replace(/\D/g, '').slice(0, 6);
  error.value = ''; // galat hilang begitu isian diubah
}

async function submit() {
  if (!/^\d{6}$/.test(pin.value)) {
    error.value = 'PIN harus 6 angka.';
    input.value?.focus();
    return;
  }
  busy.value = true;
  try {
    await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ pin: pin.value }) });
    authed.value = true;
    router.push({ name: 'dashboard' });
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Gagal masuk.';
    pin.value = '';
    input.value?.focus();
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <main class="login">
    <form class="card" novalidate @submit.prevent="submit">
      <div class="brand"><span class="mark"><Icon name="spark" /></span>Asisten <span class="brand-sub">Admin</span></div>
      <h1>Masuk admin</h1>
      <p>Masukkan PIN 6 angka untuk membuka halaman admin.</p>
      <div v-if="error" class="banner err" role="alert" style="margin-bottom: 14px"><Icon name="alert" /><span>{{ error }}</span></div>
      <div class="fg" style="margin-bottom: 18px">
        <label for="pin">PIN</label>
        <input
          id="pin"
          ref="input"
          v-model="pin"
          class="field pin"
          :class="{ err: error }"
          type="password"
          inputmode="numeric"
          autocomplete="current-password"
          maxlength="6"
          :aria-invalid="!!error"
          @input="onInput"
        />
      </div>
      <button class="btn primary" style="width: 100%; justify-content: center" type="submit" :disabled="busy">{{ busy ? 'Memeriksa…' : 'Masuk' }}</button>
    </form>
  </main>
</template>
