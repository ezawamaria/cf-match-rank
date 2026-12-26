<script setup lang="ts">
// 金银铜奖牌徽标（纯 SVG，无图片资源）。
const props = withDefaults(defineProps<{
  rank: 1 | 2 | 3;
  size?: 'sm' | 'md' | 'lg';
}>(), {
  size: 'md',
});

const uid = useId();

const palette: Record<1 | 2 | 3, { from: string; to: string; ink: string; ribbon: string }> = {
  1: { from: '#FFE08A', to: '#F5A524', ink: '#7A4B00', ribbon: '#2B5BFF' },
  2: { from: '#F1F4F8', to: '#9AA4B2', ink: '#3D465A', ribbon: '#5C84FF' },
  3: { from: '#F6C79B', to: '#C2783A', ink: '#6B3410', ribbon: '#FF6A3D' },
};

const tone = computed(() => palette[props.rank]);
const sizeClass: Record<string, string> = {
  sm: 'w-7 h-7',
  md: 'w-10 h-10',
  lg: 'w-14 h-14',
};
</script>

<template>
  <svg
    :class="['shrink-0', sizeClass[size]]"
    viewBox="0 0 64 64"
    role="img"
    :aria-label="`第${rank}名`"
  >
    <defs>
      <linearGradient :id="`medal-${uid}-disc`" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" :stop-color="tone.from" />
        <stop offset="100%" :stop-color="tone.to" />
      </linearGradient>
    </defs>
    <!-- 绶带 -->
    <path d="M17 3h11l6 17-11 5z" :fill="tone.ribbon" />
    <path d="M47 3H36l-6 17 11 5z" :fill="tone.ribbon" opacity="0.82" />
    <!-- 奖牌 -->
    <circle cx="32" cy="40" r="21" :fill="`url(#medal-${uid}-disc)`" />
    <circle cx="32" cy="40" r="21" fill="none" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="1.5" />
    <circle cx="32" cy="40" r="15" fill="#FFFFFF" fill-opacity="0.38" />
    <text
      x="32"
      y="46.5"
      text-anchor="middle"
      font-size="19"
      font-weight="900"
      font-style="italic"
      :fill="tone.ink"
    >{{ rank }}</text>
  </svg>
</template>
