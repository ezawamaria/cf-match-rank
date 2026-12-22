<script setup lang="ts">
// 通用下拉框：选项以 { value, label, disabled } 传入。
import { ChevronDown } from 'lucide-vue-next';

interface SelectOption {
  value: string | number;
  label: string;
  disabled?: boolean;
}

defineProps<{
  modelValue: string | number;
  options: SelectOption[];
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

/** 将选中值同步给父组件。 */
const onChange = (event: Event) => {
  emit('update:modelValue', (event.target as HTMLSelectElement).value);
};
</script>

<template>
  <div class="relative">
    <select
      :value="modelValue"
      :disabled="disabled"
      class="field-input appearance-none pr-9 cursor-pointer"
      @change="onChange"
    >
      <option
        v-for="option in options"
        :key="String(option.value)"
        :value="option.value"
        :disabled="option.disabled"
      >
        {{ option.label }}
      </option>
    </select>
    <ChevronDown class="w-4 h-4 text-ink-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
  </div>
</template>
