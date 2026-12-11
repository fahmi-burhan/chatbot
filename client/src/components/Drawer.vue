<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import Icon from './Icon.vue';

defineProps<{ title: string }>();
const emit = defineEmits<{ close: [] }>();
const closeBtn = ref<HTMLButtonElement>();
const opener = document.activeElement as HTMLElement | null;

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('close');
}
onMounted(() => {
  document.addEventListener('keydown', onKey);
  nextTick(() => closeBtn.value?.focus());
});
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKey);
  opener?.focus(); // fokus kembali ke tombol pembuka
});
</script>

<template>
  <Teleport to="body">
    <div class="scrim" @click="emit('close')"></div>
    <aside class="drawer" role="dialog" aria-modal="true" :aria-label="title">
      <div class="drawer-head">
        <div>
          <h3>{{ title }}</h3>
          <div class="muted" style="font-size: 13px"><slot name="sub" /></div>
        </div>
        <button ref="closeBtn" class="btn ghost icon-btn" aria-label="Tutup" @click="emit('close')"><Icon name="x" /></button>
      </div>
      <div class="drawer-body"><slot /></div>
    </aside>
  </Teleport>
</template>
