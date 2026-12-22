<script setup lang="ts">
// 本文件为页面交互逻辑，所有函数用途均使用中文注释。
import { onBeforeUnmount, onMounted } from 'vue';
import { Calendar, ChevronDown, Megaphone } from 'lucide-vue-next';
import { buildStandings } from '~/shared/utils/ranking';
import { applySeasonFilter } from '~/shared/utils/season';

const { show } = useToast();

// 拉取全量数据（后续在前端筛选与计算）
const { data } = await useFetch('/api/data');

// 前端筛选与展示状态
const filterStartDate = ref('');
const filterEndDate = ref('');
const selectedGroup = ref('');
const groupQuery = ref('');
const showGroupOptions = ref(false);
const groupOptionMode = ref<'dropdown' | 'search'>('dropdown');
const groupSelectorRef = ref<HTMLElement | null>(null);
const SELECTED_GROUP_CACHE_KEY = 'home:selectedGroup';

/** 计算各组积分榜数据。 */
const standings = computed(() => {
  if (!data.value) return {};

  const hasManualDateFilter = !!filterStartDate.value || !!filterEndDate.value;
  const sourceMatches = hasManualDateFilter
    ? data.value.matches
    : applySeasonFilter(data.value.matches, data.value.settings.seasonSettings);

  const filteredMatches = sourceMatches.filter((m) => {
    if (!filterStartDate.value && !filterEndDate.value) return true;

    if (filterStartDate.value && m.date < filterStartDate.value) return false;
    if (filterEndDate.value && m.date > filterEndDate.value) return false;
    return true;
  });

  return buildStandings({
    groups: data.value.groups,
    players: data.value.players,
    matches: filteredMatches,
    rankingRules: data.value.settings.rankingRules,
    rankingRuleEnabled: data.value.settings.rankingRuleEnabled,
  });
});

const groupOptions = computed(() => data.value?.groups ?? []);

/** 站点标题：后台未设置时使用默认名称，避免头部塌陷。 */
const siteTitle = computed(() => data.value?.settings?.title?.trim() || '网球积分赛');

/** 标题越长字号越小：任意长度都能完整显示，又不会撑爆首屏。 */
const titleSizeClass = computed(() => {
  const length = siteTitle.value.length;
  if (length <= 12) return 'text-[clamp(28px,7.2vw,52px)]';
  if (length <= 24) return 'text-[clamp(24px,5.6vw,40px)]';
  return 'text-[clamp(20px,4.4vw,32px)]';
});

/** 按输入关键字过滤组别候选项。 */
const filteredGroupOptions = computed(() => {
  const query = groupQuery.value.trim().toLowerCase();
  if (!query) return groupOptions.value;

  return groupOptions.value.filter(group => group.toLowerCase().includes(query));
});

/** 返回当前应展示的组别列表（下拉/搜索两种模式）。 */
const visibleGroupOptions = computed(() => {
  if (groupOptionMode.value === 'dropdown') return groupOptions.value;
  return filteredGroupOptions.value;
});

/** 当前选中组别对应的积分榜。 */
const displayedStandings = computed(() => {
  if (!selectedGroup.value) return [];
  return standings.value[selectedGroup.value] ?? [];
});

/** 选择组别并同步输入框文本。 */
const selectGroup = (group: string, persist = true) => {
  selectedGroup.value = group;
  groupQuery.value = group;
  showGroupOptions.value = false;

  if (persist && import.meta.client) {
    localStorage.setItem(SELECTED_GROUP_CACHE_KEY, group);
  }
};

/** 打开组别下拉列表（非搜索模式）。 */
const openGroupOptions = () => {
  groupOptionMode.value = 'dropdown';
  showGroupOptions.value = true;
};

/** 切换组别下拉列表显示状态。 */
const toggleGroupOptions = () => {
  groupOptionMode.value = 'dropdown';
  showGroupOptions.value = !showGroupOptions.value;
};

/** 处理组别输入：进入搜索模式并自动定位可选组。 */
const handleGroupInput = () => {
  groupOptionMode.value = 'search';
  showGroupOptions.value = true;

  const query = groupQuery.value.trim();
  const exactMatch = groupOptions.value.find(group => group === query);
  if (exactMatch) {
    selectedGroup.value = exactMatch;
    return;
  }

  const firstMatch = filteredGroupOptions.value[0];
  if (firstMatch) selectedGroup.value = firstMatch;
};

/** 计算页面标题中展示的日期范围文案。 */
const displayDateRange = computed(() => {
  if (!filterStartDate.value && !filterEndDate.value) return '';
  if (filterStartDate.value && filterEndDate.value) {
    return filterStartDate.value === filterEndDate.value
      ? filterStartDate.value
      : `${filterStartDate.value} ~ ${filterEndDate.value}`;
  }
  return filterStartDate.value
    ? `${filterStartDate.value} 起`
    : `至 ${filterEndDate.value}`;
});

/** 重置筛选条件并恢复默认组别。 */
const resetFilter = () => {
  filterStartDate.value = '';
  filterEndDate.value = '';

  if (!selectedGroup.value && groupOptions.value.length > 0) {
    if (import.meta.client) {
      const cachedGroup = localStorage.getItem(SELECTED_GROUP_CACHE_KEY) || '';
      if (cachedGroup && groupOptions.value.includes(cachedGroup)) {
        selectGroup(cachedGroup);
      } else {
        selectGroup(groupOptions.value[0]);
      }
    } else {
      selectGroup(groupOptions.value[0]);
    }
  }

  show(`已展示 ${selectedGroup.value || '当前组别'} 的全部比赛`);
};

/** 点击组件外部时关闭组别下拉框。 */
const handleOutsideClick = (event: MouseEvent) => {
  if (!groupSelectorRef.value) return;
  if (groupSelectorRef.value.contains(event.target as Node)) return;
  showGroupOptions.value = false;
};

/** 初始化默认组别：优先使用本地缓存（仅在允许读缓存时），否则取首个组别。 */
const applyDefaultGroup = (groups: string[], useCache: boolean, persist = true) => {
  if (!groups.length) {
    selectedGroup.value = '';
    groupQuery.value = '';
    return;
  }

  if (useCache) {
    const cachedGroup = localStorage.getItem(SELECTED_GROUP_CACHE_KEY) || '';
    if (cachedGroup && groups.includes(cachedGroup)) {
      selectGroup(cachedGroup);
      return;
    }
  }

  if (!selectedGroup.value || !groups.includes(selectedGroup.value)) {
    selectGroup(groups[0], persist);
  }
};

// 首帧：服务端与客户端都先取首个组别，保证两端渲染一致（避免 hydration 不匹配），且不覆盖本地缓存
applyDefaultGroup(groupOptions.value, false, false);

// 组别列表后续变化时，重新套用缓存或回退首个组别
watch(
  () => groupOptions.value,
  (groups) => applyDefaultGroup(groups, import.meta.client)
);

/** 页面挂载后套用本地缓存的组别，并注册全局点击监听。 */
onMounted(() => {
  applyDefaultGroup(groupOptions.value, true);
  document.addEventListener('click', handleOutsideClick);
});

/** 页面卸载前移除全局点击监听。 */
onBeforeUnmount(() => {
  document.removeEventListener('click', handleOutsideClick);
});
</script>

<template>
  <div class="mx-auto w-full max-w-3xl px-4 sm:px-6 pt-7 sm:pt-10 pb-16">
    <!-- 页面头部：标题与公告均来自后台设置 -->
    <header v-if="data" class="text-center mb-6 animate-fade-in-down">
      <h1 class="site-title display-title leading-[1.12] break-words text-balance" :class="titleSizeClass">
        {{ siteTitle }}
      </h1>
      <div
        v-if="data.settings.notice"
        class="site-notice mt-3 inline-flex items-center gap-1.5 max-w-full px-4 py-1.5 rounded-full font-bold text-xs sm:text-sm shadow-[0_6px_18px_rgba(198,244,50,0.45)]"
      >
        <Megaphone class="w-3.5 h-3.5 shrink-0" />
        <span class="break-words text-left">{{ data.settings.notice }}</span>
      </div>
    </header>

    <!-- 积分查看卡片 -->
    <section class="surface-card p-4 sm:p-5 mb-6">
      <div class="flex items-center justify-center gap-1.5 text-xs font-bold text-ink-500 mb-3">
        <Calendar class="w-3.5 h-3.5 text-brand-500 shrink-0" />
        <span class="break-words">
          {{ displayDateRange ? `积分查看 · ${selectedGroup} · ${displayDateRange}` : `积分查看${selectedGroup ? ` · ${selectedGroup}` : ''}` }}
        </span>
      </div>

      <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
        <div class="sm:w-[260px]">
          <DateRangePicker
            :start-date="filterStartDate"
            :end-date="filterEndDate"
            input-class="field-input"
            placeholder="选择日期范围"
            @update:start-date="filterStartDate = $event"
            @update:end-date="filterEndDate = $event"
          />
        </div>

        <div class="flex items-center gap-2.5">
          <div ref="groupSelectorRef" class="relative flex-1 sm:w-[200px]">
            <input
              v-model="groupQuery"
              type="text"
              placeholder="输入或选择组别"
              class="field-input pr-10"
              role="combobox"
              aria-label="组别"
              :aria-expanded="showGroupOptions"
              @focus="openGroupOptions"
              @input="handleGroupInput"
            >
            <button
              type="button"
              class="absolute right-0 top-0 h-11 w-10 flex items-center justify-center text-ink-400 hover:text-ink-700"
              aria-label="展开组别列表"
              @click="toggleGroupOptions"
            >
              <ChevronDown class="w-4 h-4" />
            </button>

            <div
              v-if="showGroupOptions"
              class="absolute z-50 mt-2 w-full bg-white border border-line rounded-control shadow-pop max-h-56 overflow-auto py-1"
            >
              <button
                v-for="group in visibleGroupOptions"
                :key="group"
                type="button"
                class="w-full text-left px-3.5 py-2 text-sm transition-colors"
                :class="group === selectedGroup
                  ? 'bg-brand-50 text-brand-600 font-bold'
                  : 'text-ink-700 hover:bg-brand-50 hover:text-brand-600'"
                @click="selectGroup(group)"
              >
                {{ group }}
              </button>
              <div v-if="visibleGroupOptions.length === 0" class="px-3.5 py-2 text-sm text-ink-400">
                无匹配组别
              </div>
            </div>
          </div>

          <UiButton class="shrink-0" @click="resetFilter">全部</UiButton>
        </div>
      </div>
    </section>

    <!-- 加载态 -->
    <div v-if="!data" class="max-w-xl mx-auto space-y-3">
      <UiSkeleton height-class="h-28" />
      <UiSkeleton height-class="h-16" />
      <UiSkeleton height-class="h-16" />
    </div>

    <!-- 积分榜区域 -->
    <div v-else class="max-w-xl mx-auto">
      <RankingLeaderboardCard
        :group-name="selectedGroup"
        :players="displayedStandings"
      />
    </div>

    <!-- 页面底部 -->
    <div class="text-center mt-10">
      <UiButton to="/admin" variant="secondary" size="sm">管理后台</UiButton>
    </div>
  </div>
</template>
