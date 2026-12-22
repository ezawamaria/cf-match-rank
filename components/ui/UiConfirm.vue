<script setup lang="ts">
// 二次确认弹窗：替代原生 window.confirm，语义保持一致。
import { AlertTriangle } from 'lucide-vue-next';

const { state, respond } = useConfirm();

/** 按 Esc 视为取消。 */
const onKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && state.value.open) respond(false);
};

onMounted(() => document.addEventListener('keydown', onKeydown));
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown));
</script>

<template>
  <Teleport to="body">
    <Transition name="dialog">
      <div
        v-if="state.open"
        class="fixed inset-0 z-[9998] flex items-center justify-center p-4 bg-ink-900/45 backdrop-blur-[2px]"
        role="dialog"
        aria-modal="true"
        @click.self="respond(false)"
      >
        <div class="surface-card w-full max-w-sm p-6 animate-pop-in">
          <div class="flex items-start gap-3">
            <span class="icon-chip bg-flame-50 text-flame-500">
              <AlertTriangle class="w-4 h-4" />
            </span>
            <div class="min-w-0">
              <h3 class="display-title text-lg text-ink-900">{{ state.title }}</h3>
              <p class="mt-1 text-sm text-ink-500 break-words">{{ state.message }}</p>
            </div>
          </div>
          <div class="mt-6 flex justify-end gap-2">
            <UiButton variant="secondary" size="sm" @click="respond(false)">取消</UiButton>
            <UiButton variant="primary" size="sm" @click="respond(true)">确定</UiButton>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.dialog-enter-active,
.dialog-leave-active {
  transition: opacity 0.18s ease-out;
}
.dialog-enter-from,
.dialog-leave-to {
  opacity: 0;
}
</style>
