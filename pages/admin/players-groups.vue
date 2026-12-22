<script setup lang="ts">
// 本文件为页面交互逻辑，所有函数用途均使用中文注释。
import { Pencil, Plus, Search, Tags, Trash2, Users, X } from 'lucide-vue-next';

definePageMeta({ layout: 'admin' });

const { data, refresh } = await useFetch('/api/data');
const { show } = useToast();

const playerForm = reactive({ id: '', name: '', groups: [] as string[] });
const selectedPlayerIds = ref<number[]>([]);
const batchGroups = ref<string[]>([]);
const searchInput = ref('');
const activeGroup = ref('');

/** 按姓名与组别筛选球员列表。 */
const filteredPlayers = computed(() => {
  if (!data.value) return [];
  const q = searchInput.value.trim().toLowerCase();
  return data.value.players.filter((p) => {
    const matchName = q === '' || p.name.toLowerCase().includes(q);
    const matchGroup = activeGroup.value === '' || p.groups.includes(activeGroup.value);
    return matchName && matchGroup;
  });
});

// 通用表单提交函数：将对象转 FormData 后发送到后端。
async function postForm(url: string, payload: Record<string, any>) {
  const fd = new FormData();
  Object.entries(payload).forEach(([k, v]) => {
    if (Array.isArray(v)) {
      v.forEach((item) => fd.append(k, String(item)));
    } else {
      fd.append(k, String(v));
    }
  });
  const resp = await fetch(url, { method: 'POST', body: fd });
  const text = await resp.text();
  if (!resp.ok) throw new Error(text || '操作失败');
  return text;
}

// 保存球员信息并刷新列表。
async function savePlayer() {
  try {
    const text = await postForm('/api/player/save', playerForm as any);
    show(text || '保存成功');
    playerForm.id = '';
    playerForm.name = '';
    playerForm.groups = [];
    refresh();
  } catch (e: any) {
    show(e.message || '操作失败', 'error');
  }
}

// 删除球员。
async function deletePlayer(id: number) {
  try {
    const text = await postForm('/api/player/delete', { id });
    show(text || '删除成功');
    selectedPlayerIds.value = selectedPlayerIds.value.filter((selectedId) => selectedId !== id);
    refresh();
  } catch (e: any) {
    show(e.message || '删除失败', 'error');
  }
}

/** 批量更新已选择球员的组别。 */
async function updateSelectedPlayersGroups() {
  try {
    const text = await postForm('/api/player/batch-update-groups', {
      ids: JSON.stringify(selectedPlayerIds.value),
      groups: batchGroups.value,
    });
    show(text || '组别调整成功');
    selectedPlayerIds.value = [];
    batchGroups.value = [];
    refresh();
  } catch (e: any) {
    show(e.message || '组别调整失败', 'error');
  }
}

// 新增组别。
async function addGroup(name: string) {
  try {
    const text = await postForm('/api/group/add', { name });
    show(text || '添加成功');
    refresh();
  } catch (e: any) {
    show(e.message || '操作失败', 'error');
  }
}

// 删除组别。
async function deleteGroup(name: string) {
  try {
    const text = await postForm('/api/group/delete', { name });
    show(text || '删除成功');
    refresh();
  } catch (e: any) {
    show(e.message || '操作失败', 'error');
  }
}

const newGroup = ref('');
/** 点击组别后仅展示该组球员。 */
const filterByGroup = (groupName: string) => {
  searchInput.value = '';
  activeGroup.value = groupName;
  show(`正在查看: ${groupName}`);
};
/** 清空球员筛选条件并展示全部。 */
const clearPlayerFilter = () => {
  activeGroup.value = '';
  searchInput.value = '';
};
/** 仅选择当前筛选结果中的全部球员。 */
const toggleFilteredPlayers = () => {
  const ids = filteredPlayers.value.map((player) => player.id);
  const allSelected = ids.length > 0 && ids.every((id) => selectedPlayerIds.value.includes(id));
  selectedPlayerIds.value = allSelected
    ? selectedPlayerIds.value.filter((id) => !ids.includes(id))
    : [...new Set([...selectedPlayerIds.value, ...ids])];
};
const isAllFilteredPlayersSelected = computed(() => (
  filteredPlayers.value.length > 0
  && filteredPlayers.value.every((player) => selectedPlayerIds.value.includes(player.id))
));
/** 将球员信息回填到表单，进入编辑态。 */
const editPlayer = (p: any) => {
  playerForm.id = String(p.id);
  playerForm.name = p.name;
  playerForm.groups = [...p.groups];
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

/** 新增组别后清空输入。 */
const submitNewGroup = () => {
  const name = newGroup.value.trim();
  if (!name) return;
  addGroup(name);
  newGroup.value = '';
};
</script>

<template>
  <div v-if="data">
    <UiPageHeader title="球员与组别管理" subtitle="新增、编辑球员与组别，支持批量调整组别" />

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
      <!-- 球员管理 -->
      <UiCard title="球员管理" :icon="Users" accent="brand" class="lg:col-span-2">
        <template #header>
          <UiBadge v-if="playerForm.id" variant="brand">编辑中：{{ playerForm.name }}</UiBadge>
        </template>

        <form class="mb-5 p-4 rounded-control bg-brand-50/60 border border-brand-100 space-y-3" @submit.prevent="savePlayer">
          <input v-model="playerForm.id" type="hidden">
          <UiInput v-model="playerForm.name" placeholder="姓名" required />
          <div class="flex flex-wrap gap-2">
            <label
              v-for="g in data.groups"
              :key="g"
              class="inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-line bg-white text-xs font-bold text-ink-500 cursor-pointer select-none transition-colors has-[:checked]:border-brand-300 has-[:checked]:bg-brand-50 has-[:checked]:text-brand-600"
            >
              <input v-model="playerForm.groups" type="checkbox" :value="g">
              {{ g }}
            </label>
          </div>
          <UiButton type="submit" block>{{ playerForm.id ? '保存球员修改' : '保存球员信息' }}</UiButton>
        </form>

        <div class="flex items-center gap-2.5 mb-3">
          <div class="flex-1">
            <UiInput v-model="searchInput" :icon="Search" placeholder="搜索姓名..." />
          </div>
          <UiButton variant="secondary" size="sm" @click="clearPlayerFilter">显示全部</UiButton>
        </div>

        <UiBadge v-if="activeGroup" variant="grape" size="md" class="mb-3">正在查看：{{ activeGroup }}</UiBadge>

        <!-- 批量调整组别 -->
        <form
          v-if="selectedPlayerIds.length > 0"
          class="mb-4 p-4 rounded-control border border-brand-200 bg-brand-50/60 space-y-3"
          @submit.prevent="updateSelectedPlayersGroups"
        >
          <p class="text-sm font-bold text-brand-600">已选择 {{ selectedPlayerIds.length }} 名球员，调整为以下组别：</p>
          <div class="flex flex-wrap gap-2">
            <label
              v-for="g in data.groups"
              :key="g"
              class="inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-line bg-white text-xs font-bold text-ink-500 cursor-pointer select-none transition-colors has-[:checked]:border-brand-300 has-[:checked]:bg-brand-50 has-[:checked]:text-brand-600"
            >
              <input v-model="batchGroups" type="checkbox" :value="g">
              {{ g }}
            </label>
          </div>
          <UiButton type="submit" size="sm">批量调整组别</UiButton>
        </form>

        <label v-if="filteredPlayers.length > 0" class="mb-2.5 flex items-center gap-2 text-xs font-bold text-ink-500 cursor-pointer select-none">
          <input type="checkbox" :checked="isAllFilteredPlayersSelected" @change="toggleFilteredPlayers">
          全选当前列表
        </label>

        <div class="space-y-2">
          <div
            v-for="p in filteredPlayers"
            :key="p.id"
            class="flex items-center justify-between gap-3 px-3.5 py-3 rounded-control border border-line bg-white hover:border-brand-200 transition-colors"
          >
            <label class="flex min-w-0 items-center gap-3 cursor-pointer">
              <input v-model="selectedPlayerIds" type="checkbox" :value="p.id" :aria-label="`选择${p.name}`" class="w-4 h-4">
              <div class="min-w-0">
                <div class="font-bold text-sm text-ink-900 truncate">{{ p.name }}</div>
                <div class="mt-1 flex flex-wrap gap-1">
                  <UiBadge v-for="g in p.groups" :key="g" variant="grape">{{ g }}</UiBadge>
                </div>
              </div>
            </label>
            <div class="flex items-center gap-1 shrink-0">
              <UiButton variant="ghost" size="sm" @click="editPlayer(p)">
                <Pencil class="w-3.5 h-3.5" />
                编辑
              </UiButton>
              <UiButton variant="dangerGhost" size="sm" @click="deletePlayer(p.id)">
                <Trash2 class="w-3.5 h-3.5" />
                删除
              </UiButton>
            </div>
          </div>
        </div>

        <UiEmpty v-if="filteredPlayers.length === 0" text="没有匹配的球员" />
      </UiCard>

      <!-- 组别管理 -->
      <UiCard title="组别管理" :icon="Tags" accent="grape" subtitle="点击组别名可查看组内球员">
        <form class="mb-4 space-y-2.5" @submit.prevent="submitNewGroup">
          <UiInput v-model="newGroup" placeholder="新组别名" required />
          <UiButton type="submit" variant="secondary" block>
            <Plus class="w-4 h-4" />
            添加组别
          </UiButton>
        </form>

        <div class="space-y-2">
          <div
            v-for="g in data.groups"
            :key="g"
            class="flex items-center justify-between gap-2 px-3 h-11 rounded-control border border-line bg-white hover:border-grape-500/40 transition-colors"
          >
            <button
              type="button"
              class="flex-1 min-w-0 text-left font-bold text-sm text-ink-900 truncate"
              @click="filterByGroup(g)"
            >
              {{ g }}
            </button>
            <button
              type="button"
              class="w-8 h-8 rounded-lg text-ink-400 hover:bg-loss-soft hover:text-loss flex items-center justify-center transition-colors"
              :aria-label="`删除组别 ${g}`"
              @click="deleteGroup(g)"
            >
              <X class="w-4 h-4" />
            </button>
          </div>
        </div>

        <UiEmpty v-if="data.groups.length === 0" text="暂无组别" />
      </UiCard>
    </div>
  </div>
</template>
