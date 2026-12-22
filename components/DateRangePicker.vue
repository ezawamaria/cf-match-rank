<script setup lang="ts">

const props = withDefaults(defineProps<{
  startDate: string;
  endDate: string;
  placeholder?: string;
  inputClass?: string;
}>(), {
  placeholder: '选择日期范围',
  inputClass: '',
});

const emit = defineEmits<{
  'update:startDate': [value: string];
  'update:endDate': [value: string];
}>();

interface FlatpickrInstance {
  selectedDates: Date[];
  calendarContainer?: HTMLElement;
  setDate: (dates: string[] | Date[], triggerChange?: boolean, format?: string) => void;
  clear: (emitChangeEvent?: boolean, toInitial?: boolean) => void;
  formatDate: (dateObj: Date, frmt: string) => string;
  close: () => void;
  destroy: () => void;
}

type FlatpickrFn = (
  element: HTMLElement,
  options: Record<string, unknown>,
) => FlatpickrInstance;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ASSET_TIMEOUT_MS = 10000;
const FLATPICKR_SCRIPT_CANDIDATES = [
  'https://cdn.jsdelivr.net/npm/flatpickr/dist/flatpickr.min.js',
  'https://unpkg.com/flatpickr/dist/flatpickr.min.js',
];
const FLATPICKR_STYLE_CANDIDATES = [
  'https://cdn.jsdelivr.net/npm/flatpickr/dist/flatpickr.min.css',
  'https://unpkg.com/flatpickr/dist/flatpickr.min.css',
];
const FLATPICKR_LOCALE_ZH_CANDIDATES = [
  'https://cdn.jsdelivr.net/npm/flatpickr/dist/l10n/zh.js',
  'https://unpkg.com/flatpickr/dist/l10n/zh.js',
];

const inputRef = ref<HTMLInputElement | null>(null);
const pickerReady = ref(false);
let picker: FlatpickrInstance | null = null;
let removeDayDoubleClickListener: (() => void) | null = null;
let removeClearButtonListener: (() => void) | null = null;
let panelBindFrameId: number | null = null;
let selectionTipElement: HTMLSpanElement | null = null;
let flatpickrLocaleEnabled = false;
let frozenBodyMinHeight: string | null = null;

const normalizeManualRangeInput = (value: string) => {
  const normalized = value
    .trim()
    .replace(/\s+/g, '')
    .replace(/至|~|—|–/g, 'to')
    .replace(/,/g, 'to');

  if (!normalized) return ['', ''] as const;

  const matchedDates = normalized.match(/\d{4}-\d{2}-\d{2}/g) || [];
  if (matchedDates.length === 1) {
    const [date] = matchedDates;
    if (!isValidYmd(date)) return ['', ''] as const;
    return [date, ''] as const;
  }

  if (matchedDates.length >= 2) {
    const startDate = matchedDates[0];
    const endDate = matchedDates[1];
    if (!isValidYmd(startDate) || !isValidYmd(endDate)) return ['', ''] as const;
    return endDate < startDate
      ? [endDate, startDate] as const
      : [startDate, endDate] as const;
  }

  return ['', ''] as const;
};

const START_DATE_TIP = '请选择开始日期';
const END_DATE_TIP = '请选择结束日期';

const isValidYmd = (value: string) => {
  if (!DATE_RE.test(value)) return false;

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
};

const getModelDates = () => {
  const startDate = isValidYmd(props.startDate) ? props.startDate : '';
  const endDate = isValidYmd(props.endDate) ? props.endDate : '';

  if (startDate && endDate && endDate < startDate) {
    return [endDate, startDate] as const;
  }

  return [startDate, endDate] as const;
};

const withTimeout = (promise: Promise<void>, label: string) => Promise.race([
  promise,
  new Promise<void>((_, reject) => {
    setTimeout(() => reject(new Error(`${label} 加载超时`)), ASSET_TIMEOUT_MS);
  }),
]);

const loadScriptFromCandidates = async (selector: string, sources: string[], datasetKey: string) => {
  const existingScript = document.querySelector<HTMLScriptElement>(selector);
  if (existingScript) {
    if (existingScript.dataset.loaded === 'true') return true;

    await withTimeout(new Promise<void>((resolve, reject) => {
      existingScript.addEventListener('load', () => resolve(), { once: true });
      existingScript.addEventListener('error', () => reject(new Error(`${existingScript.src} 加载失败`)), { once: true });
    }), existingScript.src);
    return true;
  }

  for (const src of sources) {
    try {
      await withTimeout(new Promise<void>((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.async = true;
        script.dataset[datasetKey] = 'true';
        script.addEventListener('load', () => {
          script.dataset.loaded = 'true';
          resolve();
        }, { once: true });
        script.addEventListener('error', () => {
          script.remove();
          reject(new Error(`${src} 加载失败`));
        }, { once: true });
        document.head.appendChild(script);
      }), src);
      return true;
    } catch (error) {
      console.warn(`[DateRangePicker] ${src} 加载失败，尝试下一资源源。`, error);
    }
  }

  return false;
};

const ensureStyle = async () => {
  if (document.querySelector('link[data-flatpickr-css="true"]')) return true;

  for (const href of FLATPICKR_STYLE_CANDIDATES) {
    try {
      await withTimeout(new Promise<void>((resolve, reject) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = href;
        link.dataset.flatpickrCss = 'true';
        link.addEventListener('load', () => resolve(), { once: true });
        link.addEventListener('error', () => {
          link.remove();
          reject(new Error(`${href} 加载失败`));
        }, { once: true });
        document.head.appendChild(link);
      }), href);
      return true;
    } catch (error) {
      console.warn(`[DateRangePicker] ${href} 加载失败，尝试下一样式源。`, error);
    }
  }

  return false;
};

const ensureFlatpickrAssets = async () => {
  if (!import.meta.client) return false;

  const cssReady = await ensureStyle();
  if (!cssReady) {
    console.warn('[DateRangePicker] flatpickr 样式资源加载失败。');
  }

  const coreReady = await loadScriptFromCandidates(
    'script[data-flatpickr-core="true"]',
    FLATPICKR_SCRIPT_CANDIDATES,
    'flatpickrCore',
  );
  if (!coreReady) {
    console.error('[DateRangePicker] flatpickr 核心脚本加载失败，将回退为手动输入模式。');
    return false;
  }

  const win = window as typeof window & { flatpickr?: FlatpickrFn & { l10ns?: { zh?: unknown } } };
  if (!win.flatpickr) {
    console.error('[DateRangePicker] flatpickr 全局对象未就绪，将回退为手动输入模式。');
    return false;
  }

  flatpickrLocaleEnabled = false;
  const localeReady = await loadScriptFromCandidates(
    'script[data-flatpickr-locale-zh="true"]',
    FLATPICKR_LOCALE_ZH_CANDIDATES,
    'flatpickrLocaleZh',
  );
  if (localeReady && win.flatpickr.l10ns?.zh) {
    flatpickrLocaleEnabled = true;
  }

  return true;
};

const getDisplayText = () => {
  const [startDate, endDate] = getModelDates();
  if (!startDate && !endDate) return '';
  if (startDate && !endDate) return startDate;
  return `${startDate} 至 ${endDate}`;
};

const syncFromManualInput = (event: Event) => {
  if (pickerReady.value) return;
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;

  const [startDate, endDate] = normalizeManualRangeInput(target.value);
  emit('update:startDate', startDate);
  emit('update:endDate', endDate);
  target.value = startDate && endDate ? `${startDate} 至 ${endDate}` : startDate;
};

const applyModelToPicker = () => {
  if (!picker) return;

  const [startDate, endDate] = getModelDates();
  const nextDates = [startDate, endDate].filter(Boolean);
  const currentDates = picker.selectedDates
    .map((date) => picker?.formatDate(date, 'Y-m-d') || '')
    .filter(Boolean);

  if (nextDates.length === currentDates.length && nextDates.every((value, index) => value === currentDates[index])) {
    return;
  }

  if (nextDates.length === 0) {
    picker.clear(false);
    return;
  }

  picker.setDate(nextDates, false, 'Y-m-d');
};

/**
 * 面板打开期间锁定页面高度。
 * 筛选后列表收缩会改变文档高度，浏览器随之修正滚动位置，
 * 日历相对视口跳动会导致第二次点击落到别的日期。
 */
const freezePageHeight = () => {
  if (frozenBodyMinHeight !== null || !picker?.calendarContainer) return;

  const calendar = picker.calendarContainer;
  const previousDisplay = calendar.style.display;
  calendar.style.display = 'none';
  const pageHeight = document.documentElement.scrollHeight;
  calendar.style.display = previousDisplay;

  frozenBodyMinHeight = document.body.style.minHeight;
  document.body.style.minHeight = `${pageHeight}px`;
};

const releasePageHeight = () => {
  if (frozenBodyMinHeight === null) return;
  document.body.style.minHeight = frozenBodyMinHeight;
  frozenBodyMinHeight = null;
};

const bindDayDoubleClick = () => {
  if (!picker?.calendarContainer) return;

  removeDayDoubleClickListener?.();

  const handleDayDoubleClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;

    const dayElement = target.closest('.flatpickr-day');
    if (!(dayElement instanceof HTMLElement)) return;
    if (dayElement.classList.contains('flatpickr-disabled')) return;

    const dayDate = (dayElement as HTMLElement & { dateObj?: Date }).dateObj;
    if (!(dayDate instanceof Date) || !Number.isFinite(dayDate.getTime()) || !picker) return;

    const ymd = picker.formatDate(dayDate, 'Y-m-d');
    picker.setDate([ymd, ymd], true, 'Y-m-d');
    picker.close();
  };

  picker.calendarContainer.addEventListener('dblclick', handleDayDoubleClick);
  removeDayDoubleClickListener = () => {
    picker?.calendarContainer?.removeEventListener('dblclick', handleDayDoubleClick);
  };
};

const bindClearButton = () => {
  if (!picker?.calendarContainer) return;

  removeClearButtonListener?.();

  const calendar = picker.calendarContainer;
  let actionContainer = calendar.querySelector<HTMLElement>('.flatpickr-panel-actions');
  if (!actionContainer) {
    actionContainer = document.createElement('div');
    actionContainer.className = 'flatpickr-panel-actions';
    calendar.appendChild(actionContainer);
  }

  let selectionTip = actionContainer.querySelector<HTMLSpanElement>('.flatpickr-selection-tip');
  if (!selectionTip) {
    selectionTip = document.createElement('span');
    selectionTip.className = 'flatpickr-selection-tip';
    actionContainer.appendChild(selectionTip);
  }
  selectionTipElement = selectionTip;

  let clearButton = actionContainer.querySelector<HTMLButtonElement>('.flatpickr-clear-btn');
  if (!clearButton) {
    clearButton = document.createElement('button');
    clearButton.type = 'button';
    clearButton.className = 'flatpickr-clear-btn';
    clearButton.textContent = '清空';
    actionContainer.appendChild(clearButton);
  }

  const handleClearClick = () => {
    if (!picker) return;
    picker.clear(true);
    picker.close();
  };

  clearButton.addEventListener('click', handleClearClick);
  removeClearButtonListener = () => {
    clearButton?.removeEventListener('click', handleClearClick);
  };
};

const updateSelectionTip = () => {
  if (!selectionTipElement || !picker) return;

  const validDates = picker.selectedDates.filter((date) => Number.isFinite(date.getTime()));
  selectionTipElement.textContent = validDates.length === 1 ? END_DATE_TIP : START_DATE_TIP;
};

const bindPanelEnhancements = () => {
  bindDayDoubleClick();
  bindClearButton();
  updateSelectionTip();
};

const queueBindPanelEnhancements = () => {
  if (!picker?.calendarContainer) return;

  if (panelBindFrameId !== null) {
    cancelAnimationFrame(panelBindFrameId);
    panelBindFrameId = null;
  }

  panelBindFrameId = requestAnimationFrame(() => {
    panelBindFrameId = requestAnimationFrame(() => {
      bindPanelEnhancements();
      panelBindFrameId = null;
    });
  });
};

onMounted(async () => {
  if (!inputRef.value) return;

  const isReady = await ensureFlatpickrAssets();
  const flatpickr = (window as typeof window & { flatpickr?: FlatpickrFn }).flatpickr;
  if (!isReady || !flatpickr) return;

  picker = flatpickr(inputRef.value, {
    mode: 'range',
    dateFormat: 'Y-m-d',
    allowInput: false,
    // 在移动端保留 flatpickr 面板，避免 readonly 输入触发原生日期框失败导致无法点击。
    disableMobile: true,
    clickOpens: true,
    appendTo: document.body,
    positionElement: inputRef.value,
    locale: flatpickrLocaleEnabled ? 'zh' : undefined,
    // 月份用纯文本展示，避免原生下拉与主题不一致。
    monthSelectorType: 'static',
    onChange: (selectedDates: Date[]) => {
      const validDates = selectedDates.filter((date) => Number.isFinite(date.getTime()));
      if (validDates.length === 0) {
        emit('update:startDate', '');
        emit('update:endDate', '');
        updateSelectionTip();
        return;
      }

      const startDate = picker?.formatDate(validDates[0], 'Y-m-d') || '';
      const endDate = validDates[1]
        ? picker?.formatDate(validDates[1], 'Y-m-d') || ''
        : '';
      emit('update:startDate', startDate);
      emit('update:endDate', endDate);
      updateSelectionTip();
    },
    onReady: () => {
      pickerReady.value = true;
      queueBindPanelEnhancements();
    },
    onOpen: () => {
      freezePageHeight();
      queueBindPanelEnhancements();
    },
    onClose: () => {
      releasePageHeight();
    },
    onMonthChange: () => {
      queueBindPanelEnhancements();
    },
    onYearChange: () => {
      queueBindPanelEnhancements();
    },
  });

  applyModelToPicker();
});

watch(() => [props.startDate, props.endDate], () => {
  if (!pickerReady.value) return;
  applyModelToPicker();
  updateSelectionTip();
});

onBeforeUnmount(() => {
  removeDayDoubleClickListener?.();
  removeDayDoubleClickListener = null;
  removeClearButtonListener?.();
  removeClearButtonListener = null;
  if (panelBindFrameId !== null) {
    cancelAnimationFrame(panelBindFrameId);
    panelBindFrameId = null;
  }
  selectionTipElement = null;
  releasePageHeight();
  picker?.destroy();
  picker = null;
});
</script>

<template>
  <input
    ref="inputRef"
    type="text"
    :placeholder="placeholder"
    :value="getDisplayText()"
    :class="[inputClass, pickerReady ? 'cursor-pointer' : '']"
    :readonly="pickerReady"
    @change="syncFromManualInput"
  >
</template>

<style>
/* flatpickr 主题：与站点设计体系（米白底、电光蓝主色、细描边 + 柔和投影）保持一致 */
.flatpickr-calendar {
  --fp-brand: #2B5BFF;
  --fp-brand-soft: #E8EDFF;
  --fp-ink: #141B2D;
  --fp-ink-500: #5B6478;
  --fp-ink-300: #B4BBC8;
  --fp-line: #EAE3D5;
  /* 不设左右内边距：flatpickr 日期网格使用固定列宽，左右留白由内部各行自行控制 */
  padding: 8px 0 0;
  border: 1px solid var(--fp-line);
  border-radius: 20px;
  background: #FFFFFF;
  box-shadow: 0 2px 4px rgba(20, 27, 45, 0.05), 0 18px 44px rgba(43, 91, 255, 0.16);
  font-family: inherit;
  overflow: hidden;
}

.flatpickr-calendar.arrowTop::before,
.flatpickr-calendar.arrowTop::after,
.flatpickr-calendar.arrowBottom::before,
.flatpickr-calendar.arrowBottom::after {
  display: none;
}

.flatpickr-calendar .flatpickr-months {
  padding: 4px 8px 0;
}

.flatpickr-calendar .flatpickr-months .flatpickr-month {
  height: 44px;
}

.flatpickr-calendar .flatpickr-current-month {
  padding-top: 11px;
  font-size: 15px;
  font-weight: 800;
  font-style: italic;
  letter-spacing: -0.01em;
  color: var(--fp-ink);
}

.flatpickr-calendar .flatpickr-current-month .cur-month,
.flatpickr-calendar .flatpickr-current-month input.cur-year {
  font-weight: 800;
  color: var(--fp-ink);
}

.flatpickr-calendar .flatpickr-current-month input.cur-year:focus {
  outline: none;
}

.flatpickr-calendar .flatpickr-current-month .numInputWrapper span {
  border-color: var(--fp-line);
}

.flatpickr-calendar .flatpickr-months .flatpickr-prev-month,
.flatpickr-calendar .flatpickr-months .flatpickr-next-month {
  top: 10px;
  width: 32px;
  height: 32px;
  padding: 8px;
  border-radius: 10px;
  color: var(--fp-ink-500);
  transition: background-color 0.15s ease, color 0.15s ease;
}

.flatpickr-calendar .flatpickr-months .flatpickr-prev-month:hover,
.flatpickr-calendar .flatpickr-months .flatpickr-next-month:hover {
  background: var(--fp-brand-soft);
  color: var(--fp-brand);
}

.flatpickr-calendar .flatpickr-weekdays {
  height: 30px;
  background: transparent;
}

.flatpickr-calendar span.flatpickr-weekday {
  font-size: 12px;
  font-weight: 700;
  color: var(--fp-ink-300);
}

.flatpickr-calendar .flatpickr-days {
  border: 0;
}

.flatpickr-calendar .flatpickr-day {
  height: 36px;
  line-height: 36px;
  margin: 2px 0;
  border: 1px solid transparent;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 600;
  color: var(--fp-ink);
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.flatpickr-calendar .flatpickr-day:hover {
  background: var(--fp-brand-soft);
  border-color: var(--fp-brand-soft);
  color: var(--fp-brand);
}

.flatpickr-calendar .flatpickr-day.today {
  border-color: var(--fp-brand);
  color: var(--fp-brand);
}

.flatpickr-calendar .flatpickr-day.today:hover {
  background: var(--fp-brand-soft);
  border-color: var(--fp-brand);
}

.flatpickr-calendar .flatpickr-day.prevMonthDay,
.flatpickr-calendar .flatpickr-day.nextMonthDay {
  color: var(--fp-ink-300);
}

.flatpickr-calendar .flatpickr-day.inRange {
  background: var(--fp-brand-soft);
  border-color: var(--fp-brand-soft);
  box-shadow: -5px 0 0 var(--fp-brand-soft), 5px 0 0 var(--fp-brand-soft);
  color: var(--fp-brand);
}

.flatpickr-calendar .flatpickr-day.selected,
.flatpickr-calendar .flatpickr-day.startRange,
.flatpickr-calendar .flatpickr-day.endRange {
  background: var(--fp-brand);
  border-color: var(--fp-brand);
  box-shadow: none;
  font-weight: 800;
  color: #FFFFFF;
}

.flatpickr-calendar .flatpickr-day.selected:hover,
.flatpickr-calendar .flatpickr-day.startRange:hover,
.flatpickr-calendar .flatpickr-day.endRange:hover {
  background: var(--fp-brand);
  border-color: var(--fp-brand);
  color: #FFFFFF;
}

.flatpickr-calendar .flatpickr-day.startRange {
  border-radius: 10px 0 0 10px;
}

.flatpickr-calendar .flatpickr-day.endRange {
  border-radius: 0 10px 10px 0;
}

.flatpickr-calendar .flatpickr-day.startRange.endRange,
.flatpickr-calendar .flatpickr-day.selected.startRange.endRange {
  border-radius: 10px;
}

/* 相邻的起止两天之间不留缝隙 */
.flatpickr-calendar .flatpickr-day.selected.startRange + .endRange:not(:nth-child(7n+1)),
.flatpickr-calendar .flatpickr-day.startRange.startRange + .endRange:not(:nth-child(7n+1)),
.flatpickr-calendar .flatpickr-day.endRange.startRange + .dayContainer + .flatpickr-day:not(:nth-child(7n+1)) {
  box-shadow: -10px 0 0 var(--fp-brand);
}

.flatpickr-calendar .flatpickr-day.flatpickr-disabled,
.flatpickr-calendar .flatpickr-day.flatpickr-disabled:hover {
  background: transparent;
  border-color: transparent;
  color: var(--fp-ink-300);
}

.flatpickr-calendar .flatpickr-panel-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  min-height: 48px;
  margin-top: 6px;
  padding: 10px 12px;
  border-top: 1px dashed var(--fp-line);
}

.flatpickr-calendar .flatpickr-selection-tip {
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  color: var(--fp-ink-500);
}

.flatpickr-calendar .flatpickr-clear-btn {
  padding: 7px 14px;
  border: 1px solid var(--fp-line);
  border-radius: 999px;
  background: #FFFFFF;
  font-size: 12px;
  font-weight: 700;
  line-height: 1;
  color: var(--fp-ink);
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.flatpickr-calendar .flatpickr-clear-btn:hover {
  background: var(--fp-brand-soft);
  border-color: var(--fp-brand);
  color: var(--fp-brand);
}
</style>
