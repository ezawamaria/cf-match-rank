<script setup lang="ts">
// 通用徽标：用于组别、状态、标签等短文本。
withDefaults(defineProps<{
  variant?: 'brand' | 'flame' | 'ball' | 'grape' | 'candy' | 'win' | 'draw' | 'loss' | 'neutral';
  size?: 'sm' | 'md';
}>(), {
  variant: 'neutral',
  size: 'sm',
});

const variantClass: Record<string, string> = {
  brand: 'bg-brand-50 text-brand-600',
  flame: 'bg-flame-50 text-flame-600',
  ball: 'bg-ball-soft text-ball-ink',
  grape: 'bg-grape-50 text-grape-600',
  candy: 'bg-candy-50 text-candy-600',
  win: 'bg-win-soft text-win',
  draw: 'bg-draw-soft text-draw',
  loss: 'bg-loss-soft text-loss',
  neutral: 'bg-paper text-ink-500',
};
</script>

<template>
  <span
    class="inline-flex items-center gap-1 rounded-full font-bold whitespace-nowrap"
    :class="[variantClass[variant], size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs']"
  >
    <slot />
  </span>
</template>
