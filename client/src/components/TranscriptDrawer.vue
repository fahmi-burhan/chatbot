<script setup lang="ts">
import { onMounted, ref } from 'vue';
import Drawer from './Drawer.vue';
import MessageList, { type Msg } from './MessageList.vue';
import StatusBadge from './StatusBadge.vue';
import Icon from './Icon.vue';
import { adminApi } from '../admin';
import { fmtDateTime } from '../format';

const props = defineProps<{ sessionId: string }>();
const emit = defineEmits<{ close: [] }>();

interface Detail {
  name: string | null;
  company: string | null;
  city: string | null;
  status: 'profiling' | 'active' | 'locked';
  createdAt: string;
  messages: Msg[];
}
const s = ref<Detail | null>(null);
const error = ref('');
onMounted(async () => {
  try {
    s.value = await adminApi<Detail>(`/api/admin/sessions/${props.sessionId}`);
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal memuat transkrip.';
  }
});
</script>

<template>
  <Drawer :title="s ? (s.name ?? 'Pengunjung (belum selesai perkenalan)') : 'Transkrip'" @close="emit('close')">
    <template #sub>
      <template v-if="s">
        {{ s.status === 'profiling' ? '' : `${s.company ?? 'Tanpa perusahaan'} · ` }}{{ s.city ?? '' }}{{ s.city ? ' · ' : '' }}mulai
        {{ fmtDateTime(s.createdAt) }} · <StatusBadge :status="s.status" />
      </template>
    </template>
    <div v-if="error" class="banner err" role="alert"><Icon name="alert" /><span>{{ error }} Tutup laci lalu buka lagi untuk mencoba ulang.</span></div>
    <div v-else-if="!s" class="state" role="status">Memuat transkrip…</div>
    <div v-else-if="!s.messages.length" class="state">Sesi ini belum berisi pesan.</div>
    <div v-else class="thread"><MessageList :messages="s.messages" /></div>
  </Drawer>
</template>
