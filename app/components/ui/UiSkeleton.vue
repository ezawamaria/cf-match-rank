<script setup lang="ts">
// 骨架屏占位块。
withDefaults(defineProps<{
  heightClass?: string;
}>(), {
  heightClass: 'h-24',
});
</script>

<template>
  <div class="rounded-card bg-line/60 animate-pulse" :class="heightClass" />
</template>
