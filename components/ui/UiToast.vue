<script setup lang="ts">
// 全局 Toast：沿用 useToast 接口，仅调整视觉。
import { AlertCircle, CheckCircle2 } from 'lucide-vue-next';

const { toasts } = useToast();
</script>

<template>
  <div class="fixed top-4 left-4 right-4 sm:left-auto sm:right-5 z-[9999] flex flex-col items-center sm:items-end gap-2 pointer-events-none">
    <TransitionGroup name="toast">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="pointer-events-auto flex items-center gap-2.5 max-w-sm px-4 py-3 rounded-2xl bg-white border border-line shadow-pop text-sm font-bold text-ink-900"
      >
        <span
          class="icon-chip w-7 h-7 rounded-lg"
          :class="toast.type === 'success' ? 'bg-win-soft text-win' : 'bg-loss-soft text-loss'"
        >
          <CheckCircle2 v-if="toast.type === 'success'" class="w-4 h-4" />
          <AlertCircle v-else class="w-4 h-4" />
        </span>
        <span class="min-w-0 break-words">{{ toast.text }}</span>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.28s cubic-bezier(0.18, 0.89, 0.32, 1.28);
}
.toast-enter-from {
  opacity: 0;
  transform: translateY(-12px) scale(0.96);
}
.toast-leave-to {
  opacity: 0;
  transform: translateY(-12px) scale(0.96);
}
</style>
