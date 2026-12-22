<script setup lang="ts">
// 本文件为页面交互逻辑，所有函数用途均使用中文注释。
import { ClipboardList, Download, ListOrdered, Search, Trash2, Upload } from 'lucide-vue-next';

definePageMeta({ layout: 'admin' });

const { show } = useToast();
const { confirm } = useConfirm();
const { data, refresh } = await useFetch('/api/data');

const today = new Date().toISOString().split('T')[0];
const uploadInputRef = ref<HTMLInputElement | null>(null);
const form = reactive({
  date: today,
  group: '',
  p1_id: '' as string | number,
  p2_id: '' as string | number,
  s1: 4 as number | string,
  s2: 0 as number | string,
});
const filters = reactive({ startDate: '', endDate: '', player: '' });

/** 生成导出链接：仅导出当前筛选范围内的比赛记录。 */
const exportUrl = computed(() => {
  const params = new URLSearchParams();
  if (filters.startDate) params.set('startDate', filters.startDate);
  if (filters.endDate) params.set('endDate', filters.endDate);
  const player = filters.player.trim();
  if (player) params.set('player', player);
  const queryString = params.toString();
  return queryString ? `/api/match/export?${queryString}` : '/api/match/export';
});

/** 根据当前表单组别筛选可选球员。 */
const availablePlayers = computed(() => {
  if (!data.value || !form.group) return [];
  return data.value.players.filter((p) => p.groups.includes(form.group));
});

/** 组别下拉选项。 */
const groupOptions = computed(() => [
  { value: '', label: '选择组别' },
  ...(data.value?.groups ?? []).map((g) => ({ value: g, label: g })),
]);

/** 选手下拉选项（需先选组别）。 */
const playerOptions = computed(() => [
  { value: '', label: '组别优先' },
  ...availablePlayers.value.map((p) => ({ value: p.id, label: p.name })),
]);

/** 根据日期范围与球员关键字过滤比赛记录。 */
const filteredMatches = computed(() => {
  if (!data.value) return [];
  return data.value.matches.filter((m) => {
    const p1 = data.value!.players.find((p) => p.id === m.p1_id)?.name || '';
    const p2 = data.value!.players.find((p) => p.id === m.p2_id)?.name || '';
    const dateMatch =
      (!filters.startDate || m.date >= filters.startDate)
      && (!filters.endDate || m.date <= filters.endDate);
    const playerText = filters.player.trim().toLowerCase();
    const playerMatch = playerText === '' || p1.toLowerCase().includes(playerText) || p2.toLowerCase().includes(playerText);
    return dateMatch && playerMatch;
  });
});

/** 根据球员 ID 获取姓名，用于表格展示。 */
const getPlayerName = (id: number) => data.value?.players.find((p) => p.id === id)?.name || '未知';

// 通用表单提交函数：将对象转 FormData 后发送到后端。
async function postForm(url: string, payload: Record<string, any>) {
  const fd = new FormData();
  Object.entries(payload).forEach(([k, v]) => fd.append(k, String(v)));
  const resp = await fetch(url, { method: 'POST', body: fd });
  const text = await resp.text();
  if (!resp.ok) throw new Error(text || '失败');
  return text;
}

// 保存比赛记录（新增/编辑共用）。
async function saveMatch() {
  try {
    const text = await postForm('/api/match/save', form as any);
    show(text || '保存成功');
    setTimeout(() => refresh(), 300);
  } catch (e: any) {
    show(e.message || '失败', 'error');
  }
}

// 删除单条比赛记录。
async function deleteMatch(id: number) {
  try {
    const text = await postForm('/api/match/delete', { id });
    show(text || '删除成功');
    refresh();
  } catch (e: any) {
    show(e.message || '删除失败', 'error');
  }
}

// 删除筛选结果中的所有比赛。
async function deleteFilteredMatches() {
  const matchIds = filteredMatches.value.map((m) => m.id);
  if (!matchIds.length) {
    show('当前筛选结果为空，无可删除比赛', 'error');
    return;
  }
  if (!(await confirm(`确定删除当前筛选出的 ${matchIds.length} 场比赛吗？`, '删除比赛'))) return;

  try {
    const text = await postForm('/api/match/delete_by_date', { ids: JSON.stringify(matchIds) });
    show(text || '删除比赛成功');
    refresh();
  } catch (e: any) {
    show(e.message || '删除失败', 'error');
  }
}

// 打开文件选择器。
function openUploadDialog() {
  uploadInputRef.value?.click();
}

// 上传表格文件并批量导入比赛记录。
async function importRecords(event: Event) {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;

  try {
    const fd = new FormData();
    fd.append('file', file);
    const resp = await fetch('/api/match/import', { method: 'POST', body: fd });
    const text = await resp.text();
    if (!resp.ok) throw new Error(text || '上传失败');
    show(text || '上传成功');
    await refresh();
  } catch (e: any) {
    show(e.message || '上传失败', 'error');
  } finally {
    target.value = '';
  }
}
</script>

<template>
  <div v-if="data">
    <UiPageHeader title="比赛成绩管理" subtitle="录入新比分，或按日期、球员筛选、导出与删除记录" />

    <!-- 录入新比分 -->
    <UiCard title="录入新比分" :icon="ClipboardList" accent="brand" class="mb-5">
      <template #header>
        <UiButton variant="secondary" size="sm" @click="openUploadDialog">
          <Upload class="w-3.5 h-3.5" />
          上传
        </UiButton>
        <input ref="uploadInputRef" type="file" accept=".csv,.xls,.xlsx,.xlsm,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" class="hidden" @change="importRecords">
      </template>

      <form class="space-y-4" @submit.prevent="saveMatch">
        <div class="flex flex-wrap items-end gap-3">
          <div class="w-full sm:w-[150px]">
            <label class="field-label">日期</label>
            <UiInput v-model="form.date" type="date" />
          </div>
          <div class="w-full sm:w-[150px]">
            <label class="field-label">组别</label>
            <UiSelect v-model="form.group" :options="groupOptions" />
          </div>
          <div class="w-full sm:flex-1 sm:min-w-[140px]">
            <label class="field-label">选手1</label>
            <UiSelect v-model="form.p1_id" :options="playerOptions" :disabled="!form.group" />
          </div>
          <div class="flex w-full sm:w-auto items-end gap-2">
            <div class="w-20 sm:w-16">
              <label class="field-label">比分</label>
              <UiInput
                :model-value="form.s1"
                type="number"
                input-class="text-center num"
                @update:model-value="form.s1 = Number($event)"
              />
            </div>
            <span class="pb-3 font-bold text-ink-400">:</span>
            <div class="w-20 sm:w-16">
              <label class="field-label">&nbsp;</label>
              <UiInput
                :model-value="form.s2"
                type="number"
                input-class="text-center num"
                @update:model-value="form.s2 = Number($event)"
              />
            </div>
          </div>
          <div class="w-full sm:flex-1 sm:min-w-[140px]">
            <label class="field-label">选手2</label>
            <UiSelect v-model="form.p2_id" :options="playerOptions" :disabled="!form.group" />
          </div>
        </div>

        <UiButton type="submit" block size="lg">提交成绩</UiButton>
      </form>
    </UiCard>

    <!-- 比赛记录 -->
    <UiCard title="比赛记录" :icon="ListOrdered" accent="flame" :subtitle="`共 ${filteredMatches.length} 场`">
      <div class="flex flex-wrap items-center gap-2.5 mb-4">
        <div class="w-full sm:w-[240px]">
          <DateRangePicker
            :start-date="filters.startDate"
            :end-date="filters.endDate"
            input-class="field-input"
            placeholder="开始日期 至 结束日期"
            @update:start-date="filters.startDate = $event"
            @update:end-date="filters.endDate = $event"
          />
        </div>
        <div class="w-full sm:w-44">
          <UiInput v-model="filters.player" :icon="Search" placeholder="查询球员..." />
        </div>
        <div class="flex items-center gap-2.5 ml-auto">
          <UiButton variant="danger" size="sm" @click="deleteFilteredMatches">
            <Trash2 class="w-3.5 h-3.5" />
            删除比赛
          </UiButton>
          <UiButton variant="success" size="sm" :href="exportUrl">
            <Download class="w-3.5 h-3.5" />
            导出CSV
          </UiButton>
        </div>
      </div>

      <!-- 桌面端表格 -->
      <div class="hidden sm:block max-h-[440px] overflow-y-auto rounded-control border border-line">
        <table class="w-full text-left border-collapse">
          <thead class="sticky top-0 z-10 bg-paper text-xs font-bold text-ink-500">
            <tr>
              <th class="px-4 py-2.5">日期</th>
              <th class="px-4 py-2.5">对阵</th>
              <th class="px-4 py-2.5">组别</th>
              <th class="px-4 py-2.5 text-right">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line/70 bg-white text-sm">
            <tr v-for="m in filteredMatches" :key="m.id" class="hover:bg-brand-50/40 transition-colors">
              <td class="num px-4 py-3 text-ink-500 whitespace-nowrap">{{ m.date }}</td>
              <td class="px-4 py-3 font-bold text-ink-900">
                {{ getPlayerName(m.p1_id) }}
                <span class="num mx-1.5 text-brand-500">{{ m.s1 }}:{{ m.s2 }}</span>
                {{ getPlayerName(m.p2_id) }}
              </td>
              <td class="px-4 py-3"><UiBadge variant="flame">{{ m.group }}</UiBadge></td>
              <td class="px-4 py-3 text-right">
                <UiButton variant="dangerGhost" size="sm" @click="deleteMatch(m.id)">删除</UiButton>
              </td>
            </tr>
          </tbody>
        </table>
        <UiEmpty v-if="filteredMatches.length === 0" text="暂无比赛记录" />
      </div>

      <!-- 移动端卡片列表 -->
      <div class="sm:hidden flex flex-col gap-2.5 max-h-[440px] overflow-y-auto">
        <article
          v-for="m in filteredMatches"
          :key="m.id"
          class="flex items-center justify-between gap-3 p-3.5 rounded-control border border-line bg-white"
        >
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-1.5">
              <UiBadge variant="neutral" class="num">{{ m.date }}</UiBadge>
              <UiBadge variant="flame">{{ m.group }}</UiBadge>
            </div>
            <div class="mt-1.5 text-sm font-bold text-ink-900">
              {{ getPlayerName(m.p1_id) }}
              <span class="num mx-1 text-brand-500">{{ m.s1 }}:{{ m.s2 }}</span>
              {{ getPlayerName(m.p2_id) }}
            </div>
          </div>
          <UiButton variant="dangerGhost" size="sm" class="shrink-0" @click="deleteMatch(m.id)">删除</UiButton>
        </article>
        <UiEmpty v-if="filteredMatches.length === 0" text="暂无比赛记录" />
      </div>
    </UiCard>
  </div>
</template>
