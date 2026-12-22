<script setup lang="ts">
// 本文件为页面交互逻辑，所有函数用途均使用中文注释。
import { Settings } from 'lucide-vue-next';

definePageMeta({ layout: 'admin' });

const { data, refresh } = await useFetch('/api/data');
const { show } = useToast();

const form = reactive({ title: '', notice: '', background: '', favicon: '' });

/** 当远端设置变化时，同步到本地编辑表单。 */
watchEffect(() => {
  if (data.value) {
    form.title = data.value.settings.title;
    form.notice = data.value.settings.notice;
    form.background = data.value.settings.background;
    form.favicon = data.value.settings.favicon || '';
  }
});

// 保存全局设置。
async function save() {
  const fd = new FormData();
  fd.append('title', form.title);
  fd.append('notice', form.notice);
  fd.append('background', form.background);
  fd.append('favicon', form.favicon);

  const resp = await fetch('/api/settings', { method: 'POST', body: fd });
  const text = await resp.text();
  if (resp.ok) {
    show(text || '设置已更新');
    refresh();
  } else {
    show(text || '保存失败', 'error');
  }
}
</script>

<template>
  <div>
    <UiPageHeader title="网站设置" subtitle="以下内容会作用于前台首页" />

    <UiCard v-if="data" title="站点信息" :icon="Settings" accent="flame" class="max-w-2xl">
      <form class="space-y-4" @submit.prevent="save">
        <div>
          <label class="field-label">网站标题</label>
          <UiInput v-model="form.title" placeholder="例如：快乐网球积分赛" />
        </div>
        <div>
          <label class="field-label">滚动公告</label>
          <UiInput v-model="form.notice" placeholder="显示在标题下方的一句话" />
        </div>
        <div>
          <label class="field-label">背景图URL (可选)</label>
          <UiInput v-model="form.background" type="url" placeholder="https://.../bg.jpg" />
          <p class="mt-1.5 text-xs text-ink-400">留空使用默认米白底；设置后前台会自动叠加遮罩，保证文字可读</p>
        </div>
        <div>
          <label class="field-label">站点图标URL (favicon，可选)</label>
          <UiInput v-model="form.favicon" type="url" placeholder="https://.../favicon.png" />
        </div>
        <UiButton type="submit" block size="lg">保存网站设置</UiButton>
      </form>
    </UiCard>
  </div>
</template>
