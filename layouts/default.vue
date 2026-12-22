<script setup lang="ts">
// 前台默认布局：背景层（后台自定义背景图或默认装饰）+ 内容区。
const { data } = await useFetch('/api/data');

const backgroundUrl = computed(() => data.value?.settings?.background?.trim() || '');
const hasCustomBg = computed(() => backgroundUrl.value.length > 0);
</script>

<template>
  <div class="page-shell relative min-h-screen" :class="{ 'page-shell--bg': hasCustomBg }">
    <!-- 后台自定义背景图：独立固定层 + 统一遮罩，移动端不卡顿 -->
    <template v-if="hasCustomBg">
      <div
        class="fixed inset-0 -z-20 bg-cover bg-center bg-no-repeat"
        :style="{ backgroundImage: `url('${backgroundUrl}')` }"
        aria-hidden="true"
      />
      <div
        class="fixed inset-0 -z-10 bg-gradient-to-b from-ink-900/60 via-ink-900/45 to-ink-900/60 backdrop-blur-[2px]"
        aria-hidden="true"
      />
    </template>

    <!-- 默认装饰：极简球场线条与网球，仅在没有自定义背景图时出现 -->
    <div v-else class="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <svg class="absolute -top-28 -right-28 w-[460px] h-[460px]" viewBox="0 0 400 400" fill="none">
        <circle cx="200" cy="200" r="190" stroke="#2B5BFF" stroke-opacity="0.1" stroke-width="2" />
        <circle cx="200" cy="200" r="132" stroke="#FF6A3D" stroke-opacity="0.12" stroke-width="2" />
        <path d="M0 200h400M200 0v400" stroke="#2B5BFF" stroke-opacity="0.07" stroke-width="2" />
      </svg>
      <svg class="absolute top-3 -right-7 w-24 h-24 sm:top-4 sm:-right-10 sm:w-36 sm:h-36" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="54" fill="#C6F432" />
        <path d="M18 30c18 10 26 26 26 30s-8 20-26 30" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" />
        <path d="M102 30c-18 10-26 26-26 30s8 20 26 30" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" />
      </svg>
      <div class="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-ball/20 blur-3xl" />
      <div class="absolute top-1/3 -left-20 w-56 h-56 rounded-full bg-brand-500/10 blur-3xl" />
    </div>

    <slot />
  </div>
</template>
