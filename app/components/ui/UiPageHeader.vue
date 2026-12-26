<script setup lang="ts">
// 后台页面标题区：标题 + 副标题 + 右侧操作区。
withDefaults(defineProps<{
  title: string;
  subtitle?: string;
}>(), {
  subtitle: '',
});
</script>

<template>
  <div class="flex flex-wrap items-end justify-between gap-3 mb-5">
    <div class="min-w-0">
      <h1 class="display-title text-2xl sm:text-[28px] text-ink-900">{{ title }}</h1>
      <p v-if="subtitle" class="mt-1 text-sm text-ink-500">{{ subtitle }}</p>
    </div>
    <div v-if="$slots.default" class="flex items-center gap-2">
      <slot />
    </div>
  </div>
</template>
