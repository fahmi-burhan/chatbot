<script setup lang="ts">
import Icon from './Icon.vue';
import { renderMarkdown } from '../markdown';

export interface Msg {
  id: number;
  role: 'user' | 'bot';
  kind: string;
  content: string;
}
defineProps<{ messages: Msg[] }>();
</script>

<template>
  <template v-for="m in messages" :key="m.id">
    <div v-if="m.role === 'user'" class="msg user"><div class="txt">{{ m.content }}</div></div>
    <div v-else class="msg bot">
      <span class="av"><Icon name="spark" /></span>
      <div class="txt">
        <slot name="before" :message="m" />
        <div v-if="m.kind === 'closing'" class="notice lock">
          <Icon name="lock" />
          <div>{{ m.content }}</div>
        </div>
        <div v-else-if="m.kind === 'answer'" v-html="renderMarkdown(m.content)"></div>
        <div v-else>{{ m.content }}</div>
        <slot name="after" :message="m" />
      </div>
    </div>
  </template>
</template>
