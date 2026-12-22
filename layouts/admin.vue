<script setup lang="ts">
// 后台布局：未登录时展示登录卡，已登录时展示侧边导航外壳。
import { ClipboardList, LayoutDashboard, Ruler, Settings, Users } from 'lucide-vue-next';

const auth = useCookie('auth');
const route = useRoute();
const { data } = await useFetch('/api/data');

const siteTitle = computed(() => data.value?.settings?.title?.trim() || '网球积分后台');

const navItems = [
  { to: '/admin', label: '后台首页', icon: LayoutDashboard, exact: true },
  { to: '/admin/matches', label: '比赛成绩', icon: ClipboardList },
  { to: '/admin/players-groups', label: '球员与组别', icon: Users },
  { to: '/admin/settings', label: '网站设置', icon: Settings },
  { to: '/admin/rules', label: '规则设置', icon: Ruler },
];

/** 判断导航项是否处于当前路由。 */
const isActive = (item: (typeof navItems)[number]) => (
  item.exact ? route.path === item.to : route.path.startsWith(item.to)
);
</script>

<template>
  <div v-if="!auth" class="min-h-screen flex items-center justify-center p-4">
    <AdminLoginCard />
  </div>

  <div v-else class="min-h-screen lg:pl-60">
    <!-- 桌面端侧边导航 -->
    <aside class="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-60 bg-white/90 backdrop-blur border-r border-line z-30">
      <div class="px-5 pt-6 pb-5 border-b border-line">
        <NuxtLink to="/admin" class="flex items-center gap-2.5 no-underline">
          <span class="icon-chip bg-brand-500 text-white">
            <LayoutDashboard class="w-4 h-4" />
          </span>
          <span class="display-title text-lg text-ink-900 truncate">{{ siteTitle }}</span>
        </NuxtLink>
      </div>

      <nav class="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <NuxtLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="flex items-center gap-3 px-3 h-11 rounded-control text-sm font-bold no-underline transition-colors"
          :class="isActive(item)
            ? 'bg-brand-500 text-white shadow-[0_8px_20px_rgba(43,91,255,0.28)]'
            : 'text-ink-500 hover:bg-brand-50 hover:text-brand-500'"
        >
          <component :is="item.icon" class="w-4 h-4 shrink-0" />
          <span class="truncate">{{ item.label }}</span>
        </NuxtLink>
      </nav>

      <div class="p-3 border-t border-line">
        <NuxtLink
          to="/"
          class="flex items-center justify-center gap-2 h-10 rounded-control border border-line text-sm font-bold text-ink-500 no-underline hover:border-brand-200 hover:text-brand-500 transition-colors"
        >
          返回首页
        </NuxtLink>
      </div>
    </aside>

    <!-- 移动端顶栏 -->
    <header class="lg:hidden sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-line">
      <div class="flex items-center justify-between gap-3 px-4 h-14">
        <NuxtLink to="/admin" class="display-title text-base text-ink-900 truncate no-underline">{{ siteTitle }}</NuxtLink>
        <NuxtLink to="/" class="text-xs font-bold text-ink-500 no-underline shrink-0">返回首页</NuxtLink>
      </div>
      <nav class="flex gap-1.5 px-3 pb-2.5 overflow-x-auto">
        <NuxtLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="flex items-center gap-1.5 px-3 h-9 rounded-full text-xs font-bold no-underline shrink-0 transition-colors"
          :class="isActive(item) ? 'bg-brand-500 text-white' : 'bg-paper text-ink-500 hover:text-brand-500'"
        >
          <component :is="item.icon" class="w-3.5 h-3.5" />
          <span>{{ item.label }}</span>
        </NuxtLink>
      </nav>
    </header>

    <main class="mx-auto w-full max-w-5xl px-4 sm:px-6 py-5 sm:py-7">
      <slot />
    </main>
  </div>
</template>
