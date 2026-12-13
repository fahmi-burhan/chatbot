<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue';
import Icon from '../components/Icon.vue';
import MessageList, { type Msg } from '../components/MessageList.vue';
import { api, ApiError, postStream } from '../api';
import { renderMarkdown } from '../markdown';
import { theme, toggleTheme } from '../theme';
import { useVisualViewport } from '../viewport';

type Status = 'profiling' | 'active' | 'locked';
const STORE = 'chat_session';

const botName = ref('Asisten');
const greeting = ref('Halo, ada yang bisa saya bantu?');
const maxChars = ref(1000);
const sessionId = ref<string | null>(localStorage.getItem(STORE));
const messages = ref<Msg[]>([]);
const status = ref<Status | null>(null);
const profileStep = ref(0);
const quickReplies = ref<string[]>([]);
const streamText = ref('');
const busy = ref(false);
const notice = ref('');
const draft = ref('');
const loaded = ref(false);

const body = ref<HTMLElement>();
const heroInput = ref<HTMLTextAreaElement>();
const mainInput = ref<HTMLTextAreaElement>();

const started = computed(() => messages.value.length > 0);
const locked = computed(() => status.value === 'locked');
const lastProfileQ = computed(() => {
  if (status.value !== 'profiling') return -1;
  const bots = messages.value.filter((m) => m.role === 'bot');
  const last = bots[bots.length - 1];
  return last?.kind === 'profile_q' ? last.id : -1;
});
const hint = computed(() => {
  if (status.value === 'profiling') return 'Pertanyaan Anda akan dijawab setelah perkenalan selesai.';
  return 'Jawaban hanya berdasarkan dokumen yang tersedia.';
});

function scrollEnd() {
  nextTick(() => {
    if (body.value) body.value.scrollTop = body.value.scrollHeight;
  });
}

// Saat keyboard muncul/hilang, pertahankan pesan terakhir tetap terlihat.
useVisualViewport(() => {
  const el = body.value;
  if (el && el.scrollHeight - el.scrollTop - el.clientHeight < 160) scrollEnd();
});

function grow(el?: HTMLTextAreaElement) {
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 160) + 'px';
}

function reset() {
  localStorage.removeItem(STORE);
  sessionId.value = null;
  messages.value = [];
  status.value = null;
  profileStep.value = 0;
  quickReplies.value = [];
  streamText.value = '';
  notice.value = '';
  draft.value = '';
  nextTick(() => heroInput.value?.focus());
}

onMounted(async () => {
  try {
    const c = await api<{ botName: string; greeting: string; maxMessageChars: number }>('/api/chat/config');
    botName.value = c.botName;
    greeting.value = c.greeting;
    maxChars.value = c.maxMessageChars;
  } catch {
    /* pakai teks bawaan */
  }
  if (sessionId.value) {
    try {
      const s = await api<{ status: Status; profileStep: number; quickReplies: string[]; messages: Msg[] }>(`/api/chat/sessions/${sessionId.value}`);
      messages.value = s.messages;
      status.value = s.status;
      profileStep.value = s.profileStep;
      quickReplies.value = s.quickReplies;
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) reset();
      else notice.value = 'Riwayat percakapan belum bisa dimuat. Muat ulang halaman, atau mulai sesi baru.';
    }
  }
  loaded.value = true;
  scrollEnd();
  nextTick(() => (started.value ? mainInput.value : heroInput.value)?.focus());
});

let tempId = -1;

async function send(textArg?: string) {
  const text = (textArg ?? draft.value).trim();
  if (!text || busy.value || locked.value) return;
  if (text.length > maxChars.value) {
    notice.value = `Pesan terlalu panjang (maksimal ${maxChars.value} karakter).`;
    return;
  }
  notice.value = '';
  if (!textArg) draft.value = '';
  nextTick(() => {
    grow(heroInput.value);
    grow(mainInput.value);
  });
  busy.value = true;
  quickReplies.value = [];
  const temp = { id: tempId--, role: 'user' as const, kind: 'question', content: text };
  messages.value.push(temp);
  scrollEnd();
  nextTick(() => mainInput.value?.focus());

  try {
    await postStream('/api/chat/messages', { sessionId: sessionId.value, text }, (e) => {
      const d = e.data;
      if (e.event === 'session') {
        sessionId.value = d.id;
        localStorage.setItem(STORE, d.id);
      } else if (e.event === 'message') {
        if (d.message.role === 'user') {
          const i = messages.value.findIndex((m) => m.id === temp.id);
          if (i >= 0) messages.value[i] = d.message;
        } else {
          streamText.value = '';
          messages.value.push(d.message);
        }
        scrollEnd();
      } else if (e.event === 'delta') {
        streamText.value += d.text;
        scrollEnd();
      } else if (e.event === 'state') {
        status.value = d.status;
        profileStep.value = d.profileStep;
        quickReplies.value = d.quickReplies;
      } else if (e.event === 'error') {
        streamText.value = '';
        notice.value = d.message;
      }
    });
  } catch (e) {
    // Ditolak sebelum diproses: kembalikan teks ke kotak tulis.
    messages.value = messages.value.filter((m) => m.id !== temp.id);
    if (e instanceof ApiError && e.code === 'SESSION_NOT_FOUND') {
      reset();
    } else if (e instanceof ApiError && e.code === 'SESSION_LOCKED') {
      status.value = 'locked';
    } else {
      if (!textArg) draft.value = text;
    }
    notice.value = e instanceof ApiError ? e.message : 'Terjadi kesalahan. Silakan coba lagi.';
  } finally {
    busy.value = false;
    streamText.value = '';
    scrollEnd();
    nextTick(() => {
      grow(mainInput.value);
      if (!locked.value) mainInput.value?.focus();
    });
  }
}

// Galat hilang begitu pengunjung mengubah isi kotak tulis.
function onInput(el?: HTMLTextAreaElement) {
  grow(el);
  notice.value = '';
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    send();
  }
}
</script>

<template>
  <div class="chat" :class="{ started }">
    <header class="chat-head">
      <div class="brand"><span class="mark"><Icon name="spark" /></span>{{ botName }}</div>
      <div class="head-actions">
        <button class="btn ghost icon-btn" type="button" :aria-label="theme === 'dark' ? 'Pakai tema terang' : 'Pakai tema gelap'" @click="toggleTheme">
          <Icon :name="theme === 'dark' ? 'sun' : 'moon'" />
        </button>
        <button v-if="started" class="btn ghost sm" type="button" @click="reset"><Icon name="plus" />Sesi baru</button>
      </div>
    </header>

    <main ref="body" class="chat-body">
      <div v-if="!loaded" class="state" role="status">Memuat…</div>
      <div v-else-if="!started" class="hero">
        <h1>{{ greeting }}</h1>
        <p>Asisten menjawab hanya dari dokumen yang disediakan pemilik.</p>
        <form class="composer" @submit.prevent="send()">
          <label class="sr" for="q0">Tulis pertanyaan</label>
          <textarea
            id="q0"
            ref="heroInput"
            v-model="draft"
            rows="1"
            placeholder="Tulis pertanyaan Anda…"
            :maxlength="maxChars + 50"
            @input="onInput(heroInput)"
            @keydown="onKey"
          ></textarea>
          <button class="send" type="submit" aria-label="Kirim" :disabled="!draft.trim() || busy"><Icon name="up" /></button>
        </form>
        <div v-if="notice" class="composer-hint err" role="alert"><Icon name="alert" />{{ notice }}</div>
      </div>

      <h1 v-if="started" class="sr">Percakapan dengan {{ botName }}</h1>
      <div v-if="started" class="thread" aria-live="polite">
        <MessageList :messages="messages">
          <template #before="{ message }">
            <div v-if="message.id === lastProfileQ" class="step">
              Perkenalan {{ profileStep + 1 }} dari 3 <i v-for="n in 3" :key="n" :class="{ on: n <= profileStep + 1 }" aria-hidden="true"></i>
            </div>
          </template>
          <template #after="{ message }">
            <div v-if="message.id === lastProfileQ && quickReplies.length" class="chip-row">
              <button v-for="q in quickReplies" :key="q" class="chip" type="button" :disabled="busy" @click="send(q)">{{ q }}</button>
            </div>
          </template>
        </MessageList>
        <div v-if="busy && streamText" class="msg bot">
          <span class="av"><Icon name="spark" /></span>
          <div class="txt" v-html="renderMarkdown(streamText)"></div>
        </div>
        <div v-else-if="busy" class="msg bot">
          <span class="av"><Icon name="spark" /></span>
          <div class="typing" role="status"><span class="dots" aria-hidden="true"><span></span><span></span><span></span></span>Menyusun jawaban</div>
        </div>
        <div v-if="notice" class="msg bot" role="alert">
          <span class="av err"><Icon name="alert" /></span>
          <div class="txt"><div class="notice err">{{ notice }}</div></div>
        </div>
      </div>
    </main>

    <div v-if="started" class="composer-wrap">
      <form class="composer" :class="{ locked }" @submit.prevent="send()">
        <label class="sr" for="q1">Tulis pesan</label>
        <textarea
          id="q1"
          ref="mainInput"
          v-model="draft"
          rows="1"
          :disabled="locked"
          :placeholder="locked ? 'Sesi ini telah berakhir' : status === 'profiling' ? 'Tulis jawaban Anda…' : 'Tulis pesan…'"
          :maxlength="maxChars + 50"
          @input="onInput(mainInput)"
          @keydown="onKey"
        ></textarea>
        <button class="send" type="submit" aria-label="Kirim" :disabled="locked || !draft.trim() || busy"><Icon name="up" /></button>
      </form>
      <div class="composer-hint">
        <template v-if="locked">Sesi ini sudah ditutup. <button class="btn primary sm" type="button" @click="reset">Mulai sesi baru</button></template>
        <template v-else>{{ hint }}</template>
      </div>
    </div>
  </div>
</template>
