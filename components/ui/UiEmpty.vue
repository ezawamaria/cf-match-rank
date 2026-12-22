<script setup lang="ts">
// 空状态：图标 + 文案 + 可选操作区。
import { Inbox } from 'lucide-vue-next';
import type { Component } from 'vue';

withDefaults(defineProps<{
  text: string;
  icon?: Component;
}>(), {
  icon: Inbox,
});
</script>

<template>
  <div class="flex flex-col items-center justify-center gap-2 py-10 text-center">
    <span class="icon-chip w-11 h-11 rounded-2xl bg-paper text-ink-400">
      <component :is="icon" class="w-5 h-5" />
    </span>
    <p class="text-sm font-bold text-ink-500">{{ text }}</p>
    <slot />
  </div>
</template>
