<script setup lang="ts">
// 本文件为页面交互逻辑，所有函数用途均使用中文注释。
import type { PropType } from 'vue';
import { ChevronRight, Trophy } from 'lucide-vue-next';

interface PlayerStat {
  id: number;
  name: string;
  rank: number;
  score: number;
  matches: number;
  wins: number;
  draws: number;
  losses: number;
}

const props = defineProps({
  groupName: { type: String, required: true },
  players: { type: Array as PropType<PlayerStat[]>, required: true }
});

/** 前三名（按榜单顺序），用于领奖台展示。 */
const topPlayers = computed(() => props.players.slice(0, 3));

/** 领奖台三个位置：亚军、冠军、季军；不足三人时以空位占位。 */
const podiumSlots = computed(() => [
  topPlayers.value[1] ?? null,
  topPlayers.value[0] ?? null,
  topPlayers.value[2] ?? null,
]);

/** 第四名及以后的选手列表。 */
const restPlayers = computed(() => props.players.slice(3));

/** 奖牌名次：前三名按实际名次给金银铜（并列时同名次同奖牌）。 */
const medalRank = (rank: number) => Math.min(Math.max(rank, 1), 3) as 1 | 2 | 3;
</script>

<template>
  <section class="surface-card overflow-hidden">
    <!-- 榜单头部 -->
    <header class="relative overflow-hidden bg-brand-500 text-white px-5 py-4">
      <svg class="pointer-events-none absolute -right-10 -top-10 w-40 h-40 opacity-25" viewBox="0 0 160 160" fill="none" aria-hidden="true">
        <circle cx="80" cy="80" r="74" stroke="#FFFFFF" stroke-width="2" />
        <circle cx="80" cy="80" r="50" stroke="#C6F432" stroke-width="3" />
      </svg>
      <div class="relative flex items-center gap-2">
        <Trophy class="w-5 h-5 text-ball shrink-0" />
        <h2 class="display-title text-xl truncate">{{ groupName }}</h2>
      </div>
      <p class="relative mt-0.5 text-xs font-bold text-white/75">共 {{ players.length }} 名选手</p>
    </header>

    <!-- 前三名领奖台 -->
    <div
      v-if="topPlayers.length"
      class="px-3 sm:px-5 pt-6 pb-5 bg-gradient-to-b from-brand-50/80 via-brand-50/30 to-transparent"
    >
      <div class="grid grid-cols-3 gap-2 items-end">
        <div
          v-for="(item, index) in podiumSlots"
          :key="item ? item.id : `empty-${index}`"
          class="flex flex-col items-center text-center min-w-0"
          :class="index === 1 ? 'pb-2' : ''"
        >
          <template v-if="item">
            <UiMedal :rank="medalRank(item.rank)" :size="index === 1 ? 'lg' : 'md'" />
            <NuxtLink
              :to="`/player/${item.id}`"
              class="mt-2 max-w-full truncate font-bold text-sm text-ink-900 no-underline hover:text-brand-500 transition-colors"
            >
              {{ item.name }}
            </NuxtLink>
            <div class="num display-title text-2xl sm:text-3xl text-brand-500 leading-none mt-1">{{ item.score }}</div>
            <div class="text-[11px] font-bold text-ink-400 mt-0.5">积分</div>
            <div class="num mt-1.5 text-[11px] text-ink-500 leading-tight">
              {{ item.matches }}场
              <span class="text-win font-bold">{{ item.wins }}胜</span>
              <span class="text-draw font-bold">{{ item.draws }}平</span>
              <span class="text-loss font-bold">{{ item.losses }}负</span>
            </div>
          </template>
        </div>
      </div>
    </div>

    <!-- 其余名次列表 -->
    <div v-if="restPlayers.length" class="divide-y divide-line/70 border-t border-line/70">
      <NuxtLink
        v-for="player in restPlayers"
        :key="player.id"
        :to="`/player/${player.id}`"
        class="group flex items-center gap-3 px-4 sm:px-5 py-3.5 no-underline hover:bg-brand-50/50 transition-colors"
      >
        <span class="num w-8 h-8 rounded-full bg-paper text-ink-500 font-bold text-sm flex items-center justify-center shrink-0">
          {{ player.rank }}
        </span>
        <div class="min-w-0 flex-1">
          <div class="font-bold text-base text-ink-900 truncate group-hover:text-brand-500 transition-colors">{{ player.name }}</div>
          <div class="num mt-0.5 text-xs text-ink-500">
            {{ player.matches }}场
            <span class="text-win font-bold">{{ player.wins }}胜</span>
            <span class="text-draw font-bold">{{ player.draws }}平</span>
            <span class="text-loss font-bold">{{ player.losses }}负</span>
          </div>
        </div>
        <div class="text-right shrink-0">
          <div class="num display-title text-2xl text-brand-500 leading-none">{{ player.score }}</div>
          <div class="text-[11px] font-bold text-ink-400 mt-1">积分</div>
        </div>
        <ChevronRight class="w-4 h-4 text-ink-300 group-hover:text-brand-400 shrink-0 transition-colors" />
      </NuxtLink>
    </div>

    <UiEmpty v-if="players.length === 0" text="暂无选手" />
  </section>
</template>
