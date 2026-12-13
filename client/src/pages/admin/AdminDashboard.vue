<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import Icon from '../../components/Icon.vue';
import { adminApi } from '../../admin';
import { fmtCompact, fmtDateTime, fmtDayShort, fmtNum } from '../../format';

interface Stats {
  days: number;
  sessions: number;
  profiled: number;
  locked: number;
  tokensIn: number;
  tokensOut: number;
  perDay: { date: string; count: number }[];
  recentUnanswered: { id: number; content: string; createdAt: string; name: string | null }[];
}
interface Credit {
  remainingUsd: number;
  usedUsd: number;
  capUsd: number;
  rupiahPerUsd: number;
}

const days = ref(14);
const stats = ref<Stats | null>(null);
const credit = ref<Credit | null>(null);
const creditError = ref('');
const error = ref('');
const loading = ref(true);

async function load() {
  error.value = '';
  loading.value = true;
  try {
    stats.value = await adminApi<Stats>(`/api/admin/stats?days=${days.value}`);
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal memuat ringkasan.';
  } finally {
    loading.value = false;
  }
}
async function loadCredit() {
  try {
    credit.value = await adminApi<Credit>('/api/admin/credit');
  } catch (e) {
    creditError.value = e instanceof Error ? e.message : 'Saldo tidak tersedia.';
  }
}
onMounted(() => {
  load();
  loadCredit();
});
watch(days, load);

const rangeLabel = computed(() => (days.value === 1 ? 'hari ini' : `${days.value} hari terakhir`));
const max = computed(() => {
  const m = Math.max(0, ...(stats.value?.perDay.map((d) => d.count) ?? [0]));
  if (m <= 4) return 4;
  const step = Math.pow(10, Math.floor(Math.log10(m)));
  return Math.ceil((m * 1.1) / step) * step;
});
const gridLines = computed(() => [0, max.value / 2, max.value]);
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const rupiah = (usd: number, rate: number) => `Rp${Math.round(usd * rate).toLocaleString('id-ID')}`;
const labelEvery = computed(() => Math.ceil((stats.value?.perDay.length ?? 1) / 10));
const dash = (v: string) => (loading.value && !stats.value ? '…' : v);
</script>

<template>
  <section>
    <div class="page-head">
      <div>
        <h1>Dashboard</h1>
        <p>Apa yang belum bisa dijawab bot, dan seberapa ramai percakapan.</p>
      </div>
      <div class="seg" role="group" aria-label="Rentang waktu">
        <button type="button" :aria-pressed="days === 1" @click="days = 1">Hari ini</button>
        <button type="button" :aria-pressed="days === 14" @click="days = 14">14 hari</button>
        <button type="button" :aria-pressed="days === 30" @click="days = 30">30 hari</button>
      </div>
    </div>

    <div v-if="error" class="banner err" role="alert" style="margin-bottom: 16px">
      <Icon name="alert" /><span>{{ error }} <button class="btn sm" type="button" @click="load">Coba lagi</button></span>
    </div>

    <div class="card register" :aria-busy="loading">
      <div>
        <div class="k">Sesi</div>
        <div class="v">{{ dash(stats ? fmtNum(stats.sessions) : '–') }}</div>
        <div class="s">{{ rangeLabel }}</div>
      </div>
      <div>
        <div class="k">Selesai perkenalan</div>
        <div class="v">{{ dash(stats ? fmtNum(stats.profiled) : '–') }}</div>
        <div class="s">{{ stats ? `${pct(stats.profiled, stats.sessions)}% dari sesi` : '' }}</div>
      </div>
      <div>
        <div class="k">Sesi terkunci</div>
        <div class="v">{{ dash(stats ? fmtNum(stats.locked) : '–') }}</div>
        <div class="s">3× berturut-turut di luar dokumen</div>
      </div>
      <div>
        <div class="k">Token terpakai</div>
        <div class="v">{{ dash(stats ? fmtCompact(stats.tokensIn + stats.tokensOut) : '–') }}</div>
        <div class="s">{{ stats ? `masuk ${fmtCompact(stats.tokensIn)} · keluar ${fmtCompact(stats.tokensOut)}` : '' }}</div>
      </div>
      <div>
        <div class="k">Saldo copilotku</div>
        <div class="v">{{ credit ? rupiah(credit.remainingUsd, credit.rupiahPerUsd) : creditError ? '–' : '…' }}</div>
        <div class="s">{{ credit ? `terpakai ${rupiah(credit.usedUsd, credit.rupiahPerUsd)} dari ${rupiah(credit.capUsd, credit.rupiahPerUsd)}` : creditError }}</div>
      </div>
    </div>

    <div class="dash-grid">
      <div class="card card-pad">
        <h2>Pertanyaan tak terjawab terbaru</h2>
        <p class="sub">Dijawab "tidak tahu" karena tidak ada di dokumen. Bahan untuk melengkapi dokumen.</p>
        <div v-if="loading && !stats" class="state" role="status">Memuat pertanyaan…</div>
        <div v-else-if="stats && !stats.recentUnanswered.length" class="state">
          Belum ada. Semua pertanyaan pengunjung sejauh ini terjawab dari dokumen.
        </div>
        <ul v-else-if="stats" class="q-list">
          <li v-for="u in stats.recentUnanswered" :key="u.id">
            {{ u.content }}
            <span class="meta">{{ u.name ?? 'Belum selesai perkenalan' }} · {{ fmtDateTime(u.createdAt) }}</span>
          </li>
        </ul>
        <RouterLink v-if="stats?.recentUnanswered.length" :to="{ name: 'unanswered' }" class="btn sm" style="margin-top: 12px">Lihat semua pertanyaan tak terjawab</RouterLink>
      </div>

      <div class="card card-pad">
        <h2>Sesi per hari</h2>
        <p class="sub" v-if="stats">
          {{ fmtDayShort(stats.perDay[0].date) }} sampai {{ fmtDayShort(stats.perDay[stats.perDay.length - 1].date) }}
        </p>
        <div v-if="loading && !stats" class="state" role="status">Memuat grafik…</div>
        <template v-else-if="stats">
          <div class="chart" role="group" :aria-label="`Grafik batang sesi per hari, ${rangeLabel}`">
            <div v-for="g in gridLines" :key="g" class="gl" :style="{ bottom: (g / max) * 100 + '%' }"><span>{{ fmtNum(g) }}</span></div>
            <div v-for="d in stats.perDay" :key="d.date" class="bar" tabindex="0" :aria-label="`${fmtDayShort(d.date)}: ${d.count} sesi`">
              <i :style="{ height: (d.count / max) * 100 + '%', minHeight: d.count ? '2px' : '0' }"></i>
              <span class="tip">{{ fmtDayShort(d.date) }} · <b>{{ d.count }}</b> sesi</span>
            </div>
          </div>
          <div class="xlabels" aria-hidden="true">
            <span v-for="(d, i) in stats.perDay" :key="d.date">{{ i % labelEvery === 0 ? fmtDayShort(d.date).split(' ')[0] : '' }}</span>
          </div>
          <p v-if="!stats.sessions" class="muted" style="font-size: 13px; margin: 10px 0 0">Belum ada sesi pada rentang ini.</p>
          <details class="as-table">
            <summary>Lihat sebagai tabel</summary>
            <table style="margin-top: 8px">
              <thead><tr><th>Tanggal</th><th class="num">Sesi</th></tr></thead>
              <tbody><tr v-for="d in stats.perDay" :key="d.date"><td>{{ fmtDayShort(d.date) }}</td><td class="num">{{ d.count }}</td></tr></tbody>
            </table>
          </details>
        </template>
      </div>
    </div>
  </section>
</template>
