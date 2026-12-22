<script setup lang="ts">
// 后台登录卡：沿用原有表单提交方式（POST /api/login，密码正确后跳转 /admin）。
import { KeyRound } from 'lucide-vue-next';
</script>

<template>
  <form
    action="/api/login"
    method="POST"
    class="surface-card w-full max-w-[360px] p-7 text-center animate-pop-in"
  >
    <div class="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500 text-white shadow-[0_8px_20px_rgba(43,91,255,0.3)]">
      <KeyRound class="w-5 h-5" />
    </div>
    <h2 class="display-title text-2xl text-ink-900 mb-1">管理登录</h2>
    <p class="text-xs text-ink-500 mb-5">仅管理员需要登录，公开数据无需登录即可查看</p>

    <input
      type="password"
      name="password"
      placeholder="请输入管理员密码"
      class="field-input mb-3 text-center"
      required
    >
    <button type="submit" class="w-full h-11 rounded-control bg-brand-500 text-white font-bold text-sm shadow-[0_8px_20px_rgba(43,91,255,0.28)] hover:bg-brand-600 active:translate-y-[1px] transition-all">
      进入管理系统
    </button>
  </form>
</template>
