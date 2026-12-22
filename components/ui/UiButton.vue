<script setup lang="ts">
// 通用按钮：支持 primary / secondary / ghost / danger / dangerGhost / success / accent 六种风格。
import type { RouteLocationRaw } from 'vue-router';

const props = withDefaults(defineProps<{
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'dangerGhost' | 'success' | 'accent';
  size?: 'sm' | 'md' | 'lg';
  type?: 'button' | 'submit' | 'reset';
  block?: boolean;
  disabled?: boolean;
  to?: RouteLocationRaw;
  href?: string;
}>(), {
  variant: 'primary',
  size: 'md',
  type: 'button',
});

const variantClass: Record<string, string> = {
  primary: 'bg-brand-500 text-white shadow-[0_8px_20px_rgba(43,91,255,0.28)] hover:bg-brand-600',
  secondary: 'bg-white text-ink-700 border border-line hover:border-brand-200 hover:text-brand-500',
  ghost: 'bg-transparent text-ink-500 hover:bg-brand-50 hover:text-brand-500',
  danger: 'bg-white text-loss border border-loss/30 hover:bg-loss-soft',
  dangerGhost: 'bg-transparent text-loss hover:bg-loss-soft',
  success: 'bg-win text-white shadow-[0_8px_20px_rgba(22,163,74,0.25)] hover:brightness-105',
  accent: 'bg-ball text-ball-ink hover:brightness-95',
};

const sizeClass: Record<string, string> = {
  sm: 'h-9 px-3 text-xs rounded-[10px]',
  md: 'h-11 px-5 text-sm',
  lg: 'h-12 px-6 text-base',
};

const classes = computed(() => [
  'inline-flex items-center justify-center gap-2 rounded-control font-bold no-underline whitespace-nowrap select-none transition-all active:translate-y-[1px]',
  variantClass[props.variant],
  sizeClass[props.size],
  props.block ? 'w-full' : '',
  props.disabled ? 'opacity-50 pointer-events-none' : '',
]);
</script>

<template>
  <NuxtLink v-if="to" :to="to" :class="classes">
    <slot />
  </NuxtLink>
  <a v-else-if="href" :href="href" target="_blank" rel="noopener" :class="classes">
    <slot />
  </a>
  <button v-else :type="type" :disabled="disabled" :class="classes">
    <slot />
  </button>
</template>
