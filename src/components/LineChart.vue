<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as echarts from 'echarts/core';
import { LineChart as ELineChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { t } from '../lib/copy';

echarts.use([ELineChart, GridComponent, LegendComponent, TooltipComponent, CanvasRenderer]);

const props = defineProps<{
  title: string;
  categories: string[];
  series: { name: string; data?: (number | null)[]; points?: [string, number | null][] }[];
  meme: boolean;
  percent?: boolean;
  pairs?: boolean;
}>();

const el = ref<HTMLDivElement | null>(null);
let chart: echarts.ECharts | null = null;
let ro: ResizeObserver | null = null;

function render() {
  if (!chart) return;
  chart.setOption({
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    legend: props.series.length > 1 ? { textStyle: { color: '#9a9aa8' }, top: 0 } : undefined,
    grid: { left: 44, right: 12, top: props.series.length > 1 ? 28 : 12, bottom: 24 },
    xAxis: {
      type: 'time',
      axisLabel: { color: '#9a9aa8' },
      axisLine: { lineStyle: { color: '#3a3a44' } },
    },
    yAxis: {
      type: 'value',
      max: props.percent ? 100 : undefined,
      axisLabel: { color: '#9a9aa8', formatter: props.percent ? '{value}%' : '{value}' },
      splitLine: { lineStyle: { color: '#26262f' } },
    },
    series: props.series.map((s, i) => ({
      name: s.name,
      type: 'line',
      showSymbol: false,
      connectNulls: false,
      smooth: true,
      // pairs 模式：各序列自带 [time, value]，采样时刻不一致时也不按索引错位配对
      data: props.pairs ? (s.points ?? []) : props.categories.map((time, idx) => [time, s.data?.[idx] ?? null]),
      lineStyle: { width: 2, color: i === 0 ? '#ff7a29' : undefined },
      areaStyle: i === 0 ? { opacity: 0.12, color: '#ff7a29' } : undefined,
    })),
  });
}

onMounted(() => {
  chart = echarts.init(el.value!);
  render();
  ro = new ResizeObserver(() => chart?.resize());
  ro.observe(el.value!);
});
watch(() => [props.categories, props.series], render, { deep: true });
onBeforeUnmount(() => {
  ro?.disconnect();
  chart?.dispose();
});
</script>

<template>
  <div class="rounded-xl border border-line bg-card p-3">
    <div class="mb-1 text-sm font-medium">{{ title }}</div>
    <!-- 图表容器常驻 DOM：否则空数据时 el 不存在，echarts.init(null) 会抛错且数据到达后也无法初始化 -->
    <div class="relative">
      <div ref="el" class="h-48 w-full" />
      <div v-if="categories.length === 0" class="absolute inset-0 flex items-center justify-center bg-card text-sm text-mute">
        {{ t('emptyChart', meme) }}
      </div>
    </div>
  </div>
</template>
