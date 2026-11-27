<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vitepress';
import { OBreadcrumb, OBreadcrumbItem, OIcon } from '@opensig/opendesign';

import { useLocale } from '@/composables/useLocale';
import { useViewStore } from '@/stores/view';
import { useNodeStore } from '@/stores/node';
import { useSearchingStore } from '@/stores/common';

import IconChevronRight from '~icons/app/icon-chevron-right.svg';
import { useVersionStore } from '@/stores/version';

const route = useRoute();
const { t, locale } = useLocale();
const viewStore = useViewStore();
const nodeStore = useNodeStore();
const searchStore = useSearchingStore();
const versionStore = useVersionStore();

const noMenuLabel = ref('');

onMounted(() => {
  setTimeout(() => {
    if (!nodeStore.currentNode) {
      noMenuLabel.value = document.querySelector('.markdown-body h1 .title')?.textContent || '';
    }
  }, 300);
});

// -------------------- 是否需要显示模块节点 --------------------
const showModuleItem = computed(() => {
  const pathname = route.path.split(versionStore.version)?.[1] || '';
  if (pathname.startsWith('/getting_start/')) {
    return false;
  }
  
  return (!viewStore.isOverview && !viewStore.isCommonView) || (viewStore.isOverview && searchStore.isSearching);
});

// -------------------- 当前节点标题 --------------------
const currentTitle = computed(() => {
  if (!nodeStore.currentNode) {
    return noMenuLabel.value;
  }

  return viewStore.isOverview ? nodeStore.moduleNode?.label : nodeStore.pageNode?.label;
});

// -------------------- 跳转 --------------------
const router = useRouter();
const goToPage = (href: string) => {
  if (href === `/${locale.value}/`) {
    window.location.href = href; // 分支容器没有/zh和/en相关资源，需要重载触发转发
  } else {
    router.go(href);
  }

  useSearchingStore().isSearching = false;
};
</script>

<template>
  <div class="breadcrumb" :class="{ docs: !viewStore.isOverview }">
    <OBreadcrumb>
      <template #separator>
        <OIcon> <IconChevronRight /> </OIcon>
      </template>
      <!-- 文档聚合页 -->
      <OBreadcrumbItem :href="`/${locale}/`" @click.prevent="goToPage(`/${locale}/`)">{{ t('home.docCenter') }}</OBreadcrumbItem>
      <!-- 模块 -->
      <OBreadcrumbItem
        v-if="showModuleItem && nodeStore.moduleNode"
        :href="nodeStore.moduleNode?.href || ''"
        @click.prevent="goToPage(nodeStore.moduleNode?.href || '')"
        >{{ nodeStore.moduleNode?.label }}</OBreadcrumbItem
      >
      <!-- 当前节点 -->
      <OBreadcrumbItem>{{ searchStore.isSearching ? t('docs.searchResult') : currentTitle }}</OBreadcrumbItem>
    </OBreadcrumb>
  </div>
</template>

<style lang="scss" scoped>
.breadcrumb {
  height: 24px;
  margin-bottom: 12px;
  @include respond('<=laptop') {
    height: 18px;
  }
}

.breadcrumb.docs {
  padding-left: var(--o-gap-16px);
}
</style>
