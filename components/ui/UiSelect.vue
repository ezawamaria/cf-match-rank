<script setup lang="ts">
// 通用下拉框：选项以 { value, label, disabled } 传入，保留非字符串选项值的原始类型。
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
  'update:modelValue': [value: string | number];
}>();

/** 将选中值同步给父组件（优先取选项绑定的原始值）。 */
const onChange = (event: Event) => {
  const select = event.target as HTMLSelectElement;
  const option = select.selectedOptions[0] as (HTMLOptionElement & { _value?: string | number }) | undefined;
  emit('update:modelValue', option && '_value' in option ? option._value as string | number : select.value);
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
