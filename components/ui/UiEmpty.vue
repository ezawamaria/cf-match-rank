<script setup lang="ts">
// 空状态：图标 + 文案 + 可选操作区。
// 注意：lucide 图标是函数式组件，不能作为 props 默认值（会被当成默认值工厂调用），因此默认图标用静态标签渲染。
import { Inbox } from 'lucide-vue-next';
import type { Component } from 'vue';

defineProps<{
  text: string;
  icon?: Component;
}>();
</script>

<template>
  <div class="flex flex-col items-center justify-center gap-2 py-10 text-center">
    <span class="icon-chip w-11 h-11 rounded-2xl bg-paper text-ink-400">
      <component :is="icon" v-if="icon" class="w-5 h-5" />
      <Inbox v-else class="w-5 h-5" />
    </span>
    <p class="text-sm font-bold text-ink-500">{{ text }}</p>
    <slot />
  </div>
</template>
