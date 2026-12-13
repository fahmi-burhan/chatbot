<script setup lang="ts">
import Icon from './Icon.vue';
defineProps<{ status: 'profiling' | 'active' | 'locked' }>();
</script>

<template>
  <span v-if="status === 'active'" class="badge ok">Aktif</span>
  <span v-else-if="status === 'locked'" class="badge lock"><Icon name="lock" />Terkunci</span>
  <span v-else class="badge prof">Perkenalan</span>
</template>
