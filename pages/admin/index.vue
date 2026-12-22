<script setup lang="ts">
// 后台首页：四个管理入口。登录校验与导航外壳由 layouts/admin.vue 负责。
import { ArrowRight, ClipboardList, Ruler, Settings, Users } from 'lucide-vue-next';

definePageMeta({ layout: 'admin' });

const { data } = await useFetch('/api/data');

const accentClass: Record<string, string> = {
  brand: 'bg-brand-50 text-brand-500',
  grape: 'bg-grape-50 text-grape-500',
  flame: 'bg-flame-50 text-flame-500',
  candy: 'bg-candy-50 text-candy-500',
};

const cards = computed(() => [
  {
    to: '/admin/matches',
    title: '比赛成绩管理',
    desc: '录入比分，筛选、导入导出与删除记录',
    icon: ClipboardList,
    accent: 'brand',
    meta: `${data.value?.matches.length ?? 0} 场比赛`,
  },
  {
    to: '/admin/players-groups',
    title: '球员与组别管理',
    desc: '新增、编辑球员，批量调整组别',
    icon: Users,
    accent: 'grape',
    meta: `${data.value?.players.length ?? 0} 名球员 · ${data.value?.groups.length ?? 0} 个组别`,
  },
  {
    to: '/admin/settings',
    title: '网站设置',
    desc: '网站标题、公告、背景图与站点图标',
    icon: Settings,
    accent: 'flame',
    meta: '作用于前台首页',
  },
  {
    to: '/admin/rules',
    title: '规则设置',
    desc: '排名规则顺序与赛季统计范围',
    icon: Ruler,
    accent: 'candy',
    meta: '影响总榜计算',
  },
]);
</script>

<template>
  <div>
    <UiPageHeader title="管理后台" subtitle="选择要管理的内容" />

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <NuxtLink
        v-for="card in cards"
        :key="card.to"
        :to="card.to"
        class="surface-card group flex items-start gap-3.5 p-5 no-underline hover:shadow-card-hover transition-all"
      >
        <span class="icon-chip w-11 h-11 rounded-2xl" :class="accentClass[card.accent]">
          <component :is="card.icon" class="w-5 h-5" />
        </span>
        <div class="min-w-0 flex-1">
          <h2 class="display-title text-lg text-ink-900 group-hover:text-brand-500 transition-colors">{{ card.title }}</h2>
          <p class="mt-1 text-xs text-ink-500">{{ card.desc }}</p>
          <p class="num mt-2 text-xs font-bold text-ink-400">{{ card.meta }}</p>
        </div>
        <ArrowRight class="w-4 h-4 text-ink-300 group-hover:text-brand-500 group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
      </NuxtLink>
    </div>
  </div>
</template>
