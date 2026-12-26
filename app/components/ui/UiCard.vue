<script setup lang="ts">
// 通用卡片：可选标题、副标题、图标与右侧操作区。
import type { Component } from 'vue';

const props = withDefaults(defineProps<{
  title?: string;
  subtitle?: string;
  icon?: Component;
  accent?: 'brand' | 'flame' | 'ball' | 'grape' | 'candy' | 'win' | 'none';
  bodyClass?: string;
}>(), {
  accent: 'brand',
  bodyClass: 'px-5 pb-5',
});

const accentClass: Record<string, string> = {
  brand: 'bg-brand-50 text-brand-500',
  flame: 'bg-flame-50 text-flame-500',
  ball: 'bg-ball-soft text-ball-ink',
  grape: 'bg-grape-50 text-grape-500',
  candy: 'bg-candy-50 text-candy-500',
  win: 'bg-win-soft text-win',
  none: 'hidden',
};
</script>

<template>
  <section class="surface-card">
    <header v-if="title || $slots.header" class="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
      <div class="flex items-center gap-2.5 min-w-0">
        <span v-if="icon" class="icon-chip" :class="accentClass[props.accent]">
          <component :is="icon" class="w-4 h-4" />
        </span>
        <div class="min-w-0">
          <h2 class="display-title text-lg text-ink-900 truncate">{{ title }}</h2>
          <p v-if="subtitle" class="text-xs text-ink-500 mt-0.5 truncate">{{ subtitle }}</p>
        </div>
      </div>
      <div v-if="$slots.header" class="flex items-center gap-2 shrink-0">
        <slot name="header" />
      </div>
    </header>
    <div :class="bodyClass">
      <slot />
    </div>
  </section>
</template>
