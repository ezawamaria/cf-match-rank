<script setup lang="ts">
// 通用输入框：支持左侧图标与 v-model。
import type { Component } from 'vue';

withDefaults(defineProps<{
  modelValue?: string | number;
  type?: string;
  placeholder?: string;
  icon?: Component;
  disabled?: boolean;
  required?: boolean;
  min?: string | number;
  max?: string | number;
  inputClass?: string;
}>(), {
  type: 'text',
  inputClass: '',
});

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

/** 将原生输入值同步给父组件。 */
const onInput = (event: Event) => {
  emit('update:modelValue', (event.target as HTMLInputElement).value);
};
</script>

<template>
  <div class="relative">
    <component
      :is="icon"
      v-if="icon"
      class="w-4 h-4 text-ink-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
    />
    <input
      :type="type"
      :value="modelValue"
      :placeholder="placeholder"
      :disabled="disabled"
      :required="required"
      :min="min"
      :max="max"
      :class="['field-input', icon ? 'pl-10' : '', inputClass]"
      @input="onInput"
    >
  </div>
</template>
