<script setup lang="ts">
import { computed } from 'vue';
import { OMarkdownPagination } from '@opendesign-plus/components';

import type { DocMenuNodeT } from '@/utils/tree';
import { useLocale } from '@/composables/useLocale';
import { useNodeStore } from '@/stores/node';

const emits = defineEmits<{
  (evt: 'page-change', type: 'prev' | 'next'): void;
}>();

const nodeStore = useNodeStore();

const getPageNodes = (node: DocMenuNodeT): DocMenuNodeT[] => {
  const result: DocMenuNodeT[] = [];
  if (node.type === 'page') {
    result.push(node);
  }

  node.children.forEach((item) => {
    result.push(...getPageNodes(item));
  });

  return result;
};

const allPageNodes = computed(() => {
  return nodeStore.manualNode ? getPageNodes(nodeStore.manualNode) : [];
});

const { t } = useLocale();

const config = computed(() => {
  const idx = allPageNodes.value.findIndex((item) => item.id === nodeStore.pageNode?.id);
  const prev = allPageNodes.value[idx - 1];
  const next = allPageNodes.value[idx + 1];
  return {
    prev: prev?.href && prev?.label ? { title: prev.label, url: prev.href } : null,
    next: next?.href && next?.label ? { title: next.label, url: next.href } : null,
  };
});

const onNavigate = (type: 'prev' | 'next') => {
  emits('page-change', type);
};
</script>

<template>
  <div v-if="config.prev || config.next" class="doc-footer">
    <OMarkdownPagination :prev="config.prev" :next="config.next" :prev-label="t('docs.previous')" :next-label="t('docs.next')" @navigate="onNavigate" />
  </div>
</template>

<style lang="scss" scoped>
.doc-footer {
  margin-top: auto;
  padding-top: 16px;
  padding-bottom: 16px;

  @include respond('phone') {
    padding-bottom: 0;
  }
}

:deep(.o-md-pagination__card) {
  background-color: var(--o-color-fill1) !important;

  @include hover {
    background-color: var(--o-color-fill3) !important;
  }
}
</style>
