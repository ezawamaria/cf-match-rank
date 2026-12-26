import { useState } from '#imports';

interface ConfirmState {
  open: boolean;
  title: string;
  message: string;
  resolve: ((value: boolean) => void) | null;
}

/**
 * 全局二次确认弹窗。
 * confirm() 返回 Promise<boolean>，用法与 window.confirm 一致。
 */
export const useConfirm = () => {
  const state = useState<ConfirmState>('confirm-dialog', () => ({
    open: false,
    title: '',
    message: '',
    resolve: null,
  }));

  /** 打开确认弹窗并等待用户选择。 */
  const confirm = (message: string, title = '请确认') => new Promise<boolean>((resolve) => {
    state.value = { open: true, title, message, resolve };
  });

  /** 关闭弹窗并回传用户选择。 */
  const respond = (value: boolean) => {
    state.value.resolve?.(value);
    state.value = { open: false, title: '', message: '', resolve: null };
  };

  return { state, confirm, respond };
};
