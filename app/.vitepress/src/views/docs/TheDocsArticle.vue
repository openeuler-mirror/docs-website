<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useData, useRoute, useRouter } from 'vitepress';
import { isClient } from '@opensig/opendesign';
import { OArticle } from '@opendesign-plus/components';

import { type DocMenuNodeT } from '@/utils/tree';
import { getDomId, getSourceUrl } from '@/utils/common';
import { getOffsetTop, getScrollRemainingBottom } from '@/utils/element';
import { useViewStore } from '@/stores/view';
import { useNodeStore } from '@/stores/node';
import { useAppearance } from '@/stores/common';
import { useLocale } from '@/composables/useLocale';

import titleBgLight from '@/assets/category/docs/title-bg-light.png';
import titleBgDark from '@/assets/category/docs/title-bg-dark.png';

const emits = defineEmits<{
  (evt: 'update-menu-expaned'): void;
  (evt: 'change-anchor', value: string): void;
  (evt: 'navigate', type: 'prev' | 'next'): void;
  (evt: 'click-hash-link'): void;
}>();

const viewStore = useViewStore();
const nodeStore = useNodeStore();
const router = useRouter();
const route = useRoute();
const appearanceStore = useAppearance()

const sourceUrl = ref('');
const isDark = computed(() => appearanceStore.theme === 'dark');
const titleBg = computed(() => isDark.value ? titleBgDark : titleBgLight);

watch(
  () => route.path,
  () => {
    if (isClient) {
      sourceUrl.value = getSourceUrl(nodeStore.pageNode);
    }
  }
);

onMounted(() => {
  sourceUrl.value = getSourceUrl(nodeStore.pageNode);
});

// -------------------- 菜单更新锚点选中 --------------------
let scrollUpdateAnchorTimer: NodeJS.Timeout | null;
const onScrollUpdateAnchor = (_: any, flag = false) => {
  clearTimeout(scrollUpdateAnchorTimer!);

  if (viewStore.isScrolling) {
    return;
  }

  if (!nodeStore.pageNode || nodeStore.pageNode.children.every((item) => item.type !== 'anchor')) {
    return;
  }

  const scrollContainer = document.querySelector<HTMLElement>('.ly-main > .o-scroller > .o-scroller-container');
  if (!scrollContainer) {
    return;
  }

  if (scrollContainer.scrollTop === 0 && !flag) {
    scrollUpdateAnchorTimer = setTimeout(() => {
      scrollUpdateAnchorTimer = null;
      onScrollUpdateAnchor(_, true);
    }, 100);
    return;
  }

  const contentDom = document.querySelector('.ly-doc');
  if (!contentDom) {
    return;
  }

  const scrollRemainingBottom = getScrollRemainingBottom(scrollContainer);
  const distances: Array<{ item: DocMenuNodeT; top: number }> = [];
  const titleDom = contentDom.querySelector<HTMLElement>('h1');
  if (titleDom) {
    const top = getOffsetTop(titleDom, scrollContainer);
    if (top < 110 || (scrollRemainingBottom < 100 && top >= 110)) {
      distances.push({
        item: nodeStore.pageNode,
        top,
      });
    }
  }

  const allChildren: DocMenuNodeT[] = [];
  nodeStore.pageNode.children.forEach((item) => {
    allChildren.push(item);
    if (item.children.length > 0) {
      item.children.forEach((e) => {
        allChildren.push(e);
      });
    }
  });

  for (const item of allChildren) {
    if (!item.href || !item.href.includes('#')) {
      continue;
    }

    const [_, hash] = item.href.split('#');
    const id = decodeURIComponent(hash);
    const target = contentDom.querySelector<HTMLElement>(`#user-content-${id}`);
    if (!target) {
      continue;
    }

    const top = getOffsetTop(target, scrollContainer);

    if (top < 110 || (scrollRemainingBottom < 100 && top >= 110)) {
      distances.push({
        item,
        top,
      });
    }
  }

  if (distances.length) {
    if (scrollRemainingBottom < 10) {
      emits('change-anchor', distances[distances.length - 1].item.id);
    } else if (scrollRemainingBottom < 110) {
      const overNodes = distances.filter((item) => item.top >= 110);
      if (overNodes.length) {
        const average = Math.round(110 / overNodes.length);
        const node = overNodes.find((_, i) => (i + 1) * average < 110 - scrollRemainingBottom);
        if (node) {
          emits('change-anchor', node.item.id);
        }
      }
    } else {
      const max = distances.reduce((prev, cur) => (prev.top > cur.top ? prev : cur));
      emits('change-anchor', max.item.id);
    }
  } else {
    emits('change-anchor', nodeStore.pageNode.id);
  }
};

onMounted(() => {
  const scrollContainer = document.querySelector<HTMLElement>('.ly-main > .o-scroller > .o-scroller-container');
  scrollContainer?.addEventListener('scroll', onScrollUpdateAnchor);
});

onUnmounted(() => {
  const scrollContainer = document.querySelector<HTMLElement>('.ly-main > .o-scroller > .o-scroller-container');
  scrollContainer?.removeEventListener('scroll', onScrollUpdateAnchor);
});

// -------------------- 监听hash变化刷新锚点选中 --------------------
const { hash } = useData();
const docBody = ref<HTMLElement>();

const refreshHashAnchor = async () => {
  if (!isClient || !hash.value || !docBody.value) {
    return;
  }

  const decodedHash = decodeURIComponent(hash.value);
  const target =
    docBody.value.querySelector<HTMLElement>(`#user-content-${decodedHash.slice(1)}`) ||
    docBody.value.querySelector<HTMLElement>(`#user-content-${getDomId(decodedHash.slice(1))}`) ||
    docBody.value.querySelector<HTMLElement>(decodedHash) ||
    docBody.value.querySelector<HTMLElement>(`[name='${decodedHash.slice(1)}']`);

  if (target?.tagName !== 'H1' && target?.tagName !== 'H2') {
    setTimeout(() => {
      onScrollUpdateAnchor(null);
    }, 500);
  }
};

onMounted(() => {
  setTimeout(refreshHashAnchor, 300);
});

watch(hash, () => {
  setTimeout(refreshHashAnchor, 100);
});

// -------------------- 点击锚点链接滚动到指定位置 --------------------
const onClickContent = (evt: PointerEvent) => {
  if (evt.target && (evt.target as HTMLLinkElement)?.tagName === 'A') {
    setTimeout(() => {
      emits('update-menu-expaned');
      if ((evt.target as HTMLLinkElement).href?.includes('#')) {
        emits('click-hash-link');
      }
    }, 200);
  }
};

// -------------------- 处理跨语言、跨指南跳转 --------------------
router.onBeforeRouteChange = (to) => {
  const [_1, _2, _3, maybeLange, ...paths] = to.split('/');
  if (maybeLange === 'zh' || maybeLange === 'en') {
    const [_4, _5, _6, version] = window.location.pathname.split('/');
    router.go(`/${maybeLange}/docs/${version}/${paths.join('/')}`);
    return false;
  }
  return true;
};

// -------------------- 上一篇 / 下一篇 --------------------
const { t } = useLocale();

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

const pagination = computed(() => {
  const idx = allPageNodes.value.findIndex((item) => item.id === nodeStore.pageNode?.id);
  const prev = allPageNodes.value[idx - 1];
  const next = allPageNodes.value[idx + 1];
  return {
    prev: prev?.href && prev?.label ? { title: prev.label, url: prev.href } : null,
    next: next?.href && next?.label ? { title: next.label, url: next.href } : null,
  };
});

const onNavigate = (type: 'prev' | 'next') => {
  emits('navigate', type);
};
</script>

<template>
  <div ref="docBody" class="doc-body">
    <OArticle
      type="doc"
      :title="nodeStore.pageNode?.label ?? ''"
      :header-bg="titleBg"
      :source-url="sourceUrl"
      :prev="pagination.prev"
      :next="pagination.next"
      :prev-label="t('docs.previous')"
      :next-label="t('docs.next')"
      enable-copy-link
      @navigate="onNavigate"
    >
      <Content @click="onClickContent" />
    </OArticle>
  </div>
</template>

<style lang="scss" scoped>
.doc-body {
  position: relative;
  flex: 1;
  border-radius: var(--o-radius-xs);
  background: var(--o-color-fill2);
  display: flex;
  flex-direction: column;

  // 正文不满一屏时逐级撑满，翻页器贴底
  :deep(.o-article) {
    flex: 1;
  }

  :deep(.o-article__content),
  :deep(.o-markdown),
  :deep(.o-markdown-content) {
    display: flex;
    flex-direction: column;
    flex: 1;
  }

  :deep(.o-article-pagination) {
    margin-top: auto;
  }
}
</style>
