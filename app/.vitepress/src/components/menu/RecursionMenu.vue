<script setup lang="ts">
import { provide, type PropType } from 'vue';
import { useVModel } from '@vueuse/core';
import { OMenu } from '@opensig/opendesign';

const props = defineProps({
  modelValue: {
    type: String,
    default: '',
  },
  expanded: {
    type: Array as PropType<string[]>,
    default: () => [],
  },
  defaultExpanded: {
    type: Array as PropType<string[]>,
    default: () => [],
  },
});
provide('parentProps', props);

const emits = defineEmits(['update:modelValue', 'update:expanded']);
const menuValue = useVModel(props, 'modelValue', emits);
const expanded = useVModel(props, 'expanded', emits);
</script>

<template>
  <OMenu v-model="menuValue" v-model:expanded="expanded" class="recursion-menu" size="small" arrow-position="left" :default-expanded="defaultExpanded">
    <slot></slot>
  </OMenu>
</template>

<style lang="scss" scoped>
.recursion-menu {
  // 宽度跟随父容器（sider 拖拽调宽后菜单内容联动）
  --menu-width: 100%;
}
</style>
