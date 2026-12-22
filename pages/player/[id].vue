<script setup lang="ts">
// 当前球员详情页依赖 URL 参数中的 id。
import { ArrowLeft, Search } from 'lucide-vue-next';

const route = useRoute();
const id = Number(route.params.id);
// 拉取全量数据后在前端做筛选。
const { data } = await useFetch('/api/data');

// 历史记录筛选条件：日期范围 + 对手名。
const filterStartDate = ref('');
const filterEndDate = ref('');
const filterOpponent = ref('');

/** 当前球员对象。 */
const player = computed(() => data.value?.players.find((p) => p.id === id));

/** 当前球员的全部比赛（按日期倒序）。 */
const allMatches = computed(() => {
  if (!data.value) return [];
  return data.value.matches
    .filter((m) => m.p1_id === id || m.p2_id === id)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
});

/** 基于筛选条件得到最终展示比赛。 */
const matches = computed(() => {
  if (!data.value) return [];
  return allMatches.value.filter((m) => {
    const isP1 = m.p1_id === id;
    const opponentId = isP1 ? m.p2_id : m.p1_id;
    const opponent = data.value?.players.find((p) => p.id === opponentId)?.name || '未知';
    const dateMatch = (!filterStartDate.value || m.date >= filterStartDate.value) && (!filterEndDate.value || m.date <= filterEndDate.value);
    const oppMatch = filterOpponent.value.trim() === '' || opponent.toLowerCase().includes(filterOpponent.value.trim().toLowerCase());
    return dateMatch && oppMatch;
  });
});

/** 统计胜平负数据，用于头部摘要展示。 */
const stats = computed(() => {
  let wins = 0, draws = 0, losses = 0;
  allMatches.value.forEach((m) => {
    const my = m.p1_id === id ? m.s1 : m.s2;
    const op = m.p1_id === id ? m.s2 : m.s1;
    if (my > op) wins++;
    else if (my === op) draws++;
    else losses++;
  });
  return { total: allMatches.value.length, wins, draws, losses };
});

/** 头部四个数据格。 */
const statCells = computed(() => [
  { label: '总场', value: stats.value.total, color: 'text-white' },
  { label: '胜', value: stats.value.wins, color: 'text-ball' },
  { label: '平', value: stats.value.draws, color: 'text-white' },
  { label: '负', value: stats.value.losses, color: 'text-flame-100' },
]);

/** 根据比赛记录计算对手姓名。 */
const getOpponentName = (m: any) => {
  const opId = m.p1_id === id ? m.p2_id : m.p1_id;
  return data.value?.players.find((p) => p.id === opId)?.name || '未知';
};

/** 当前球员在该场比赛的得分。 */
const myScore = (m: any) => (m.p1_id === id ? m.s1 : m.s2);

/** 对手在该场比赛的得分。 */
const oppScore = (m: any) => (m.p1_id === id ? m.s2 : m.s1);

/** 比赛结果：win / draw / loss。 */
const resultOf = (m: any) => {
  const my = myScore(m);
  const op = oppScore(m);
  if (my > op) return 'win';
  if (my < op) return 'loss';
  return 'draw';
};

const resultLabel: Record<string, string> = { win: '胜', draw: '平', loss: '负' };
const resultText: Record<string, string> = { win: 'text-win', draw: 'text-draw', loss: 'text-loss' };
const resultBorder: Record<string, string> = { win: 'border-l-win', draw: 'border-l-draw', loss: 'border-l-loss' };
const resultBadge: Record<string, 'win' | 'draw' | 'loss'> = { win: 'win', draw: 'draw', loss: 'loss' };
</script>

<template>
  <div v-if="player" class="mx-auto w-full max-w-xl px-4 sm:px-6 pt-5 sm:pt-8 pb-16">
    <NuxtLink
      to="/"
      class="inline-flex items-center gap-1.5 h-9 px-3.5 mb-4 rounded-full bg-white border border-line text-sm font-bold text-ink-500 no-underline hover:text-brand-500 hover:border-brand-200 transition-colors"
    >
      <ArrowLeft class="w-4 h-4" />
      返回排行榜
    </NuxtLink>

    <!-- 球员信息卡 -->
    <section class="relative overflow-hidden rounded-card bg-brand-500 text-white p-5 sm:p-6 shadow-card mb-4">
      <svg class="pointer-events-none absolute -right-12 -top-12 w-48 h-48 opacity-25" viewBox="0 0 160 160" fill="none" aria-hidden="true">
        <circle cx="80" cy="80" r="74" stroke="#FFFFFF" stroke-width="2" />
        <circle cx="80" cy="80" r="50" stroke="#C6F432" stroke-width="3" />
      </svg>
      <h1 class="relative display-title text-3xl sm:text-4xl break-words">{{ player.name }}</h1>
      <div class="relative mt-4 grid grid-cols-4 gap-2">
        <div
          v-for="cell in statCells"
          :key="cell.label"
          class="rounded-2xl bg-white/15 backdrop-blur px-2 py-2.5 text-center"
        >
          <div class="num display-title text-2xl leading-none" :class="cell.color">{{ cell.value }}</div>
          <div class="mt-1 text-[11px] font-bold text-white/75">{{ cell.label }}</div>
        </div>
      </div>
    </section>

    <!-- 筛选卡 -->
    <section class="surface-card p-4 mb-5">
      <div class="flex flex-col sm:flex-row gap-2.5">
        <div class="flex-1">
          <DateRangePicker
            :start-date="filterStartDate"
            :end-date="filterEndDate"
            input-class="field-input"
            placeholder="开始日期 至 结束日期"
            @update:start-date="filterStartDate = $event"
            @update:end-date="filterEndDate = $event"
          />
        </div>
        <div class="sm:w-44">
          <UiInput v-model="filterOpponent" :icon="Search" placeholder="搜对手名..." />
        </div>
      </div>
    </section>

    <div class="flex items-end justify-between mb-3 px-1">
      <h2 class="display-title text-lg loose-title">历史战绩</h2>
      <span class="num text-xs font-bold loose-muted">显示 {{ matches.length }} 场</span>
    </div>

    <!-- 战绩列表 -->
    <div class="flex flex-col gap-2.5">
      <article
        v-for="m in matches"
        :key="m.id"
        class="surface-card flex items-center justify-between gap-3 px-4 py-3.5 border-l-4"
        :class="resultBorder[resultOf(m)]"
      >
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-1.5">
            <UiBadge variant="neutral" class="num">{{ m.date }}</UiBadge>
            <UiBadge variant="flame">{{ m.group }}</UiBadge>
            <UiBadge :variant="resultBadge[resultOf(m)]">{{ resultLabel[resultOf(m)] }}</UiBadge>
          </div>
          <div class="mt-1.5 font-bold text-base text-ink-900 truncate">vs {{ getOpponentName(m) }}</div>
        </div>
        <div class="num display-title text-2xl shrink-0" :class="resultText[resultOf(m)]">
          {{ myScore(m) }} : {{ oppScore(m) }}
        </div>
      </article>

      <div v-if="matches.length === 0" class="surface-card">
        <UiEmpty text="暂无记录" />
      </div>
    </div>
  </div>

  <div v-else class="mx-auto w-full max-w-xl px-4 sm:px-6 pt-10 space-y-3">
    <UiSkeleton height-class="h-9 w-32" />
    <UiSkeleton height-class="h-36" />
    <UiSkeleton height-class="h-16" />
    <p class="text-center text-xs font-bold loose-muted">加载中…</p>
  </div>
</template>
