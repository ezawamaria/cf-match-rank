<script setup lang="ts">
// 应用根组件：挂载页面、布局与全局提示组件，并按后台设置注入标题与 favicon。
const { data } = await useFetch('/api/data');

useHead(() => {
  const favicon = data.value?.settings?.favicon?.trim();
  const title = data.value?.settings?.title?.trim();
  return {
    title: title || '网球积分赛',
    link: favicon
      ? [{ rel: 'icon', href: favicon, type: 'image/png' }]
      : [],
  };
});
</script>

<!-- 中文注释说明：应用根组件，负责挂载页面、布局与全局提示组件。 -->
<template>
  <div class="min-h-screen">
    <NuxtLoadingIndicator color="#2B5BFF" />
    <UiToast />
    <UiConfirm />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </div>
</template>
