<script setup lang="ts">
import { ArrowDown, ArrowUp, Calendar, Ruler } from '@lucide/vue';
import { DEFAULT_RANKING_RULES, type RankingRule, type RankingRuleEnabled } from '#shared/utils/ranking';
import { normalizeSeasonSettings, type SeasonMode } from '#shared/utils/season';

definePageMeta({ layout: 'admin' });

const { data, refresh } = await useFetch('/api/data');
const { show } = useToast();

const rankingRules = ref<RankingRule[]>([...DEFAULT_RANKING_RULES]);
const rankingRuleEnabled = ref<RankingRuleEnabled>({
  score: true,
  wins: true,
  diff: true,
  headToHead: true,
});

const seasonMode = ref<SeasonMode>('off');
const seasonStartDate = ref('');
const seasonEndDate = ref('');
const seasonRecentDays = ref(30);

const ruleMeta: Record<RankingRule, string> = {
  score: '总积分',
  wins: '胜场',
  diff: '净胜分 diff',
  headToHead: '交手记录',
};

const seasonOptions: { value: SeasonMode; label: string }[] = [
  { value: 'off', label: '不启用赛季过滤' },
  { value: 'dateRange', label: '仅统计指定日期范围' },
  { value: 'recentDays', label: '仅统计当前日期前 N 天' },
  { value: 'singleDateAfter', label: '统计指定日期之后（含当天）' },
  { value: 'singleDateBefore', label: '统计指定日期之前（含当天）' },
];

watchEffect(() => {
  if (!data.value) return;

  rankingRules.value = data.value.settings.rankingRules?.length
    ? [...data.value.settings.rankingRules]
    : [...DEFAULT_RANKING_RULES];

  const sourceEnabled = data.value.settings.rankingRuleEnabled || {};
  rankingRuleEnabled.value = {
    score: sourceEnabled.score !== false,
    wins: sourceEnabled.wins !== false,
    diff: sourceEnabled.diff !== false,
    headToHead: sourceEnabled.headToHead !== false,
  };

  const season = normalizeSeasonSettings(data.value.settings.seasonSettings);
  seasonMode.value = season.mode;
  seasonStartDate.value = season.startDate;
  seasonEndDate.value = season.endDate;
  seasonRecentDays.value = season.recentDays;
});

const moveRuleUp = (index: number) => {
  if (index === 0) return;
  const next = [...rankingRules.value];
  const previous = next[index - 1];
  const current = next[index];
  if (!previous || !current) return;
  next[index - 1] = current;
  next[index] = previous;
  rankingRules.value = next;
};

const moveRuleDown = (index: number) => {
  if (index === rankingRules.value.length - 1) return;
  const next = [...rankingRules.value];
  const current = next[index];
  const following = next[index + 1];
  if (!current || !following) return;
  next[index] = following;
  next[index + 1] = current;
  rankingRules.value = next;
};

const handleRuleEnabledChange = (rule: RankingRule, event: Event) => {
  const target = event.target as HTMLInputElement | null;
  rankingRuleEnabled.value = {
    ...rankingRuleEnabled.value,
    [rule]: !!target?.checked,
  };
};

async function saveRules() {
  const fd = new FormData();
  fd.append('rankingRules', JSON.stringify(rankingRules.value));
  fd.append('rankingRuleEnabled', JSON.stringify(rankingRuleEnabled.value));
  fd.append('seasonSettings', JSON.stringify({
    mode: seasonMode.value,
    startDate: seasonStartDate.value,
    endDate: seasonEndDate.value,
    recentDays: seasonRecentDays.value,
  }));

  const resp = await fetch('/api/rules', { method: 'POST', body: fd });
  const text = await resp.text();
  if (resp.ok) {
    show(text || '规则已更新');
    refresh();
  } else {
    show(text || '保存失败', 'error');
  }
}
</script>

<template>
  <div v-if="data">
    <UiPageHeader title="规则设置" subtitle="排名规则顺序与赛季统计范围" />

    <!-- 排名规则 -->
    <UiCard title="排行榜规则" :icon="Ruler" accent="candy" subtitle="从上到下依次比较；第一项必选，其余可启用或停用" class="mb-5">
      <div class="space-y-2">
        <div
          v-for="(rule, index) in rankingRules"
          :key="rule"
          class="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-control border border-line bg-white"
        >
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="num w-6 h-6 rounded-full bg-paper text-ink-500 text-xs font-bold flex items-center justify-center shrink-0">{{ index + 1 }}</span>
            <span class="font-bold text-sm text-ink-900 truncate">{{ ruleMeta[rule] }}</span>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <label class="inline-flex items-center gap-1.5 text-xs font-bold text-ink-500 cursor-pointer select-none">
              <input
                type="checkbox"
                :checked="index === 0 ? true : rankingRuleEnabled[rule] !== false"
                :disabled="index === 0"
                @change="handleRuleEnabledChange(rule, $event)"
              >
              {{ index === 0 ? '必选' : '启用' }}
            </label>
            <UiButton variant="secondary" size="sm" :disabled="index === 0" aria-label="上移" @click="moveRuleUp(index)">
              <ArrowUp class="w-3.5 h-3.5" />
            </UiButton>
            <UiButton variant="secondary" size="sm" :disabled="index === rankingRules.length - 1" aria-label="下移" @click="moveRuleDown(index)">
              <ArrowDown class="w-3.5 h-3.5" />
            </UiButton>
          </div>
        </div>
      </div>
    </UiCard>

    <!-- 赛季设置 -->
    <UiCard title="赛季设置" :icon="Calendar" accent="brand" subtitle="仅影响总榜展示，不影响用户手动日期筛选" class="mb-5">
      <div class="space-y-2">
        <label
          v-for="option in seasonOptions"
          :key="option.value"
          class="flex items-center gap-2.5 px-3.5 py-2.5 rounded-control border border-line bg-white cursor-pointer transition-colors has-[:checked]:border-brand-300 has-[:checked]:bg-brand-50/60"
        >
          <input v-model="seasonMode" type="radio" :value="option.value">
          <span class="text-sm font-bold text-ink-700">{{ option.label }}</span>
        </label>
      </div>

      <div v-if="seasonMode === 'dateRange'" class="pt-4">
        <label class="field-label">赛季日期范围</label>
        <DateRangePicker
          :start-date="seasonStartDate"
          :end-date="seasonEndDate"
          input-class="field-input"
          placeholder="选择赛季日期范围"
          @update:start-date="seasonStartDate = $event"
          @update:end-date="seasonEndDate = $event"
        />
      </div>

      <div v-if="seasonMode === 'singleDateAfter'" class="pt-4">
        <label class="field-label">起始日期</label>
        <UiInput v-model="seasonStartDate" type="date" />
      </div>

      <div v-if="seasonMode === 'singleDateBefore'" class="pt-4">
        <label class="field-label">截止日期</label>
        <UiInput v-model="seasonEndDate" type="date" />
      </div>

      <div v-if="seasonMode === 'recentDays'" class="pt-4">
        <label class="field-label">天数</label>
        <UiInput
          :model-value="seasonRecentDays"
          type="number"
          :min="1"
          :max="3650"
          placeholder="例如 30"
          @update:model-value="seasonRecentDays = Number($event)"
        />
      </div>
    </UiCard>

    <UiButton block size="lg" @click="saveRules">保存规则设置</UiButton>
  </div>
</template>
