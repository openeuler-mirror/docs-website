<script setup lang="ts">
import { ref, computed, onMounted, watch, type PropType } from 'vue';
import { useRoute } from 'vitepress';
import { isClient } from '@opensig/opendesign';

import { OSearchDocResult, OSearchResultItem } from '@opendesign-plus/components';

import { getSearchDocs } from '@/api/api-search';

import type { SearchDocItemT } from '@/@types/type-search';

import { DocMenuTree, type DocMenuNodeT } from '@/utils/tree';

import { useScreen } from '@/composables/useScreen';
import { useLocale } from '@/composables/useLocale';
import { useSearchingStore } from '@/stores/common';
import { scrollToTop } from '@/utils/common';
import { useNodeStore } from '@/stores/node';
import { useViewStore } from '@/stores/view';

const props = defineProps({
  // 菜单数据
  node: {
    type: Array as PropType<DocMenuNodeT[]>,
    default: () => [],
  },
  scroller: {
    type: Object as PropType<HTMLElement>,
  }
});

const result = ref<SearchDocItemT[]>([]);
const route = useRoute();
const { t, locale } = useLocale();
const searchStore = useSearchingStore();
const { lePadV } = useScreen();
const nodeStore = useNodeStore();
const viewStore = useViewStore();

// n叉树
const tree = computed(() => {
  return new DocMenuTree(props.node as any, '');
});

// 分页数据
const total = ref(0);
const currentPage = ref(1);
const pagesize = ref(10);
const pageSizes = ref([10, 20, 50]);

// 是否加载loading
const isLoading = ref(false);

// 移动端触底加载是否已到底
const noMore = computed(() => result.value.length >= total.value);

// ----------------------- 监听是否加载loading -----------------------
watch(
  () => searchStore.isLoading,
  () => {
    isLoading.value = searchStore.isLoading;
  },
  { immediate: true }
);

// ----------------------- 获取搜索结果 -----------------------
const searchResult = async () => {
  try {
    searchStore.setIsLoading(true);
    const url = (viewStore.isOverview ? nodeStore.moduleNode?.href : nodeStore.manualNode?.href) || route.path;

    // 去掉语言前缀，得到文档路径
    let searchPath = url.replace(`/${locale.value}/`, '');

    // 目录首页（xxx/index.html）直接取目录路径
    searchPath = searchPath.replace(/\/index\.html$/, '');

    // url 以 .html 结尾时去掉页面文件名，仅保留目录路径：aaa/bbb/ccc.html -> aaa/bbb
    if (searchPath.endsWith('.html')) {
      const lastSlashIndex = searchPath.lastIndexOf('/');

      searchPath = lastSlashIndex > -1 ? searchPath.slice(0, lastSlashIndex) : '';
    }

    const res = await getSearchDocs({
      keyword: searchStore.keyword,
      lang: locale.value,
      page: currentPage.value,
      version: route.path.split('/')?.[3],
      path: searchPath,
    });

    let records: SearchDocItemT[] = [];
    if (res.status == 200) {
      records = res.obj.records;
      records.map((item) => {
        if (item.path) {
          item.path = `/${item.path}.html`;

          let pathTempData = [];

          let node = tree.value.getNode(tree.value.root, 'href', item.path);

          if (node) {
            while (node && node.depth !== 0 && node.parent) {
              pathTempData.unshift(node);
              node = node?.parent;
            }
          }

          item.sourceData = pathTempData.slice(pathTempData.length - 1);
        }
      });
    }

    // 移动端触底加载时累加结果
    result.value = lePadV.value && currentPage.value > 1 ? [...result.value, ...records] : records;
    total.value = res?.obj?.count || 0;
  } finally {
    searchStore.setIsLoading(false);
    if (!lePadV.value) {
      scrollToTop(0, false, true);
    }
  }
};

onMounted(() => {
  searchDoc();
});

// ----------------------- 监听搜索词变化触发搜索 -----------------------
watch(
  () => searchStore.keyword,
  () => {
    searchDoc();
  },
  { deep: true }
);
// ----------------------- 获取搜索结果数量及结果 -----------------------
const searchDoc = () => {
  if (isClient) {
    currentPage.value = 1;
    searchResult();
  }
};
// ----------------------- 分页 -----------------------
const onPageChange = (page: number) => {
  currentPage.value = page;
  searchStore.setCurrentPage(page);
  searchResult();
  scrollToTop();
};

const onPageSizeChange = (pageSize: number) => {
  pagesize.value = pageSize;
  searchResult();
  scrollToTop();
};

// ----------------------- 移动端触底加载 -----------------------
const onReachBottom = () => {
  currentPage.value += 1;
  searchResult();
};

// ----------------------- 来源 -----------------------
const getFromLabels = (item: SearchDocItemT): string[] => {
  const labels: string[] = [t('common.docCenter')];
  if (nodeStore.moduleNode?.label) {
    labels.push(nodeStore.moduleNode.label);
  }
  return labels.concat((item.sourceData ?? []).map((node) => node.label));
};
</script>
<template>
  <div class="inner-search">
    <OSearchDocResult
      class="search-result"
      :items="result"
      :loading="isLoading"
      :total="total"
      :page-sizes="pageSizes"
      :no-more="noMore"
      :scroll-container="scroller"
      :page="currentPage"
      :page-size="pagesize"
      hide-sort
      @update:page="onPageChange"
      @update:page-size="onPageSizeChange"
      @reach-bottom="onReachBottom"
      @back="searchStore.isSearching = false"
    >
      <template #list="{ items }">
        <OSearchResultItem
          v-for="item in items"
          :key="item.path"
          :title="item.title"
          :detail="item.textContent"
          :href="item.path"
          :from="getFromLabels(item)"
          :version="item.version"
        />
      </template>
    </OSearchDocResult>
  </div>
</template>

<style lang="scss" scoped>
.inner-search {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.search-result {
  flex: 1;
  border-radius: 8px;

  :deep(.o-search-doc-result-content.is-empty) {
    flex: 1;
  }

  :deep(.o-search-result-empty) {
    padding: 0;
  }
}
</style>
