<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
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

async function load() {
  error.value = '';
  try {
    stats.value = await adminApi<Stats>(`/api/admin/stats?days=${days.value}`);
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal memuat.';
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
</script>

<template>
  <section>
    <div class="page-head">
      <div>
        <h2>Dashboard</h2>
        <p>Ringkasan percakapan pengunjung.</p>
      </div>
      <div class="seg" role="group" aria-label="Rentang waktu">
        <button :aria-pressed="days === 1" @click="days = 1">Hari ini</button>
        <button :aria-pressed="days === 14" @click="days = 14">14 hari</button>
        <button :aria-pressed="days === 30" @click="days = 30">30 hari</button>
      </div>
    </div>

    <div v-if="error" class="banner err" role="alert" style="margin-bottom: 16px">{{ error }}</div>

    <div class="tiles">
      <div class="card card-pad tile">
        <div class="k">Sesi</div>
        <div class="v">{{ stats ? fmtNum(stats.sessions) : '–' }}</div>
        <div class="s">{{ rangeLabel }}</div>
      </div>
      <div class="card card-pad tile">
        <div class="k">Selesai profiling</div>
        <div class="v">{{ stats ? fmtNum(stats.profiled) : '–' }}</div>
        <div class="s">{{ stats ? `${pct(stats.profiled, stats.sessions)}% dari sesi` : '' }}</div>
      </div>
      <div class="card card-pad tile">
        <div class="k">Sesi terkunci</div>
        <div class="v">{{ stats ? fmtNum(stats.locked) : '–' }}</div>
        <div class="s">3× di luar dokumen</div>
      </div>
      <div class="card card-pad tile">
        <div class="k">Token terpakai</div>
        <div class="v">{{ stats ? fmtCompact(stats.tokensIn + stats.tokensOut) : '–' }}</div>
        <div class="s">{{ stats ? `masuk ${fmtCompact(stats.tokensIn)} · keluar ${fmtCompact(stats.tokensOut)}` : '' }}</div>
      </div>
      <div class="card card-pad tile">
        <div class="k">Saldo copilotku</div>
        <div class="v">{{ credit ? rupiah(credit.remainingUsd, credit.rupiahPerUsd) : '–' }}</div>
        <div class="s">{{ credit ? `terpakai ${rupiah(credit.usedUsd, credit.rupiahPerUsd)} dari ${rupiah(credit.capUsd, credit.rupiahPerUsd)}` : creditError }}</div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card card-pad">
        <h3>Sesi per hari</h3>
        <p class="sub" v-if="stats">{{ fmtDayShort(stats.perDay[0].date) }} – {{ fmtDayShort(stats.perDay[stats.perDay.length - 1].date) }}</p>
        <template v-if="stats">
          <div class="chart" role="img" :aria-label="`Grafik batang sesi per hari, ${rangeLabel}`">
            <div v-for="g in gridLines" :key="g" class="gl" :style="{ bottom: (g / max) * 100 + '%' }"><span>{{ fmtNum(g) }}</span></div>
            <div v-for="d in stats.perDay" :key="d.date" class="bar" tabindex="0" :aria-label="`${fmtDayShort(d.date)}: ${d.count} sesi`">
              <i :style="{ height: (d.count / max) * 100 + '%', minHeight: d.count ? '2px' : '0' }"></i>
              <span class="tip">{{ fmtDayShort(d.date) }} · <b>{{ d.count }}</b> sesi</span>
            </div>
          </div>
          <div class="xlabels">
            <span v-for="(d, i) in stats.perDay" :key="d.date">{{ i % labelEvery === 0 ? fmtDayShort(d.date).split(' ')[0] : '' }}</span>
          </div>
          <details style="margin-top: 12px; font-size: 13px">
            <summary class="muted" style="cursor: pointer">Lihat sebagai tabel</summary>
            <table style="margin-top: 8px">
              <thead><tr><th>Tanggal</th><th class="num">Sesi</th></tr></thead>
              <tbody><tr v-for="d in stats.perDay" :key="d.date"><td>{{ fmtDayShort(d.date) }}</td><td class="num">{{ d.count }}</td></tr></tbody>
            </table>
          </details>
        </template>
      </div>
      <div class="card card-pad">
        <h3>Tak terjawab terbaru</h3>
        <p class="sub">Bahan untuk melengkapi dokumen</p>
        <div class="list-mini">
          <div v-for="u in stats?.recentUnanswered ?? []" :key="u.id">
            {{ u.content }}<small>{{ u.name ?? 'Belum selesai perkenalan' }} · {{ fmtDateTime(u.createdAt) }}</small>
          </div>
          <div v-if="stats && !stats.recentUnanswered.length" class="muted">Belum ada.</div>
        </div>
        <RouterLink v-if="stats?.recentUnanswered.length" :to="{ name: 'unanswered' }" class="btn sm ghost" style="margin-top: 8px">Lihat semua</RouterLink>
      </div>
    </div>
  </section>
</template>
