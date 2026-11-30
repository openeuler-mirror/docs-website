<script setup lang="ts">
import { onMounted, ref, computed, watch, onUpdated, onUnmounted, shallowRef, nextTick } from 'vue';
import { useRouter, useData, inBrowser, useRoute } from 'vitepress';
import { useMessage } from '@opensig/opendesign';
import { ODocLayout } from '@opendesign-plus/components';

import DocFooter from '@/components/doc/DocFooter.vue';
import DocType from '@/components/doc/DocType.vue';
import DocTypeMobile from '@/components/doc/DocTypeMobile.vue';
import DocVersion from '@/components/doc/DocVersion.vue';
import DocVersionMobile from '@/components/doc/DocVersionMobile.vue';
import DocSearch from '@/components/doc/DocSearch.vue';
import DocMenu from '@/components/doc/DocMenu.vue';
import DocBreadCrumb from '@/components/doc/DocBreadCrumb.vue';
import DocBug from '@/components/doc/DocBug.vue';
import FloatingButtonDocs from '@/components/FloatingButtonDocs.vue';

import TheDocsArticle from '@/views/docs/TheDocsArticle.vue';
import TheDocsNode from '@/views/docs/TheDocsNode.vue';
import TheSearchResult from '@/views/search/TheSearchResult.vue';

import { useLocale } from '@/composables/useLocale';
import { useScreen } from '@/composables/useScreen';
import { useSearchingStore } from '@/stores/common';
import { useNodeStore } from '@/stores/node';
import { useViewStore } from '@/stores/view';

import { getNodeHrefSafely, type DocMenuNodeT } from '@/utils/tree';
import { scrollIntoView } from '@/utils/scroll-to';
import { getDomId } from '@/utils/common';
import { refreshSelectedMenuItemPosition } from '@/utils/refresh-ui';

const { hash, lang } = useData();
const { lePad, lePadV, size } = useScreen();

const router = useRouter();
const route = useRoute();
const viewStore = useViewStore();
const searchStore = useSearchingStore();

// -------------------- 菜单 --------------------
const nodeStore = useNodeStore();
const menuVal = ref('');

const menuExpandedKeys = ref<string[]>([]);
const nodeIndex = ref(0);

watch(
  () => nodeStore.currentNode,
  () => {
    if (nodeStore.currentNode) {
      menuVal.value = nodeStore.currentNode.id;
    }
  }
);

const updateExpandedKeys = () => {
  if (nodeStore.pageNode) {
    const set = new Set([...menuExpandedKeys.value, ...nodeStore.prevNodes.map((item) => item.id)]);
    if (nodeStore.currentNode && nodeStore.currentNode === nodeStore.pageNode) {
      set.add(nodeStore.pageNode.id);
    }

    menuExpandedKeys.value = Array.from(set);
    refreshSelectedMenuItemPosition();
  }
};

watch(lang, () => {
  setTimeout(updateExpandedKeys, 300);
});

onMounted(() => {
  if (nodeStore.currentNode) {
    menuVal.value = nodeStore.currentNode.id;
  }

  updateExpandedKeys();
});

const onPageChange = () => {
  setTimeout(updateExpandedKeys, 300);
};

// 点击菜单跳转文档
const onClickMenuItem = (item: DocMenuNodeT, newOpener?: boolean) => {
  if (item.type !== 'page' && item.type !== 'anchor') {
    return;
  }

  const href = getNodeHrefSafely(item);
  if (href) {
    if (newOpener) {
      window.open(href, '_blank', 'noopener noreferrer');
      return;
    }

    searchStore.clearSearch();
    const url = new URL(`${window.location.origin}${href}`);
    if (url.pathname === window.location.pathname && url.hash === window.location.hash) {
      nextTick(() => {
        setTimeout(scrollIntoTitle, 100);
      });
      return;
    }

    if (url.pathname === window.location.pathname && url.hash) {
      window.history.replaceState({}, '', url.hash);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    } else {
      router.go(href);
    }

    if (size.width < 1200) {
      isSidebarHidden.value = true;
    }
  }
};

const onClickMenuTitle = (item: DocMenuNodeT) => {
  const id = getDomId(item.label);
  const dom = document.querySelector(`#${id}`);
  if (dom) {
    searchStore.clearSearch();
    window.history.replaceState({}, '', `#${id}`);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  }
};

// 滚动到指定锚点
const scrollIntoTitle = async () => {
  if (viewStore.isScrolling) {
    return;
  }

  viewStore.isScrolling = true;
  if (window.location.hash) {
    const contentDom = document.querySelector('.ly-doc');
    if (contentDom) {
      const hash = decodeURIComponent(window.location.hash);
      const target =
        contentDom.querySelector<HTMLElement>(`#user-content-${hash.slice(1)}`) ||
        contentDom.querySelector<HTMLElement>(`#user-content-${getDomId(hash.slice(1))}`) ||
        contentDom.querySelector<HTMLElement>(hash) ||
        contentDom.querySelector<HTMLElement>(`[name='${hash.slice(1)}']`);
      const scrollContainer = document.querySelector<HTMLElement>('.ly-main > .o-scroller > .o-scroller-container');
      if (target && scrollContainer) {
        await scrollIntoView(target, scrollContainer);
      }
    }
  }

  setTimeout(() => {
    viewStore.isScrolling = false;
  }, 100);
};

onMounted(() => {
  setTimeout(scrollIntoTitle, 300);
});

watch(hash, () => {
  setTimeout(scrollIntoTitle, 100); // 延迟执行，避免切换了scroller位置没有变动导致移动异常
});

const onChangeAnchor = (value: string) => {
  menuVal.value = value;
  if (nodeStore.pageNode && !menuExpandedKeys.value.includes(nodeStore.pageNode.id)) {
    updateExpandedKeys();
  }
};

const onChangeNodeIndex = (value: number) => {
  nodeIndex.value = value;
};

// -------------------- 文档模块menu --------------------
const docsMenu = computed(() => {
  if (viewStore.isOverview) {
    return nodeStore.moduleNode?.children || [];
  }

  return nodeStore.manualNode ? [nodeStore.manualNode] : [];
});

// -------------------- 搜索 --------------------
const version = ref('');
const isSidebarHidden = ref(lePad.value);

watch(lePad, (val) => {
  isSidebarHidden.value = val;
});

watch(
  () => route.path,
  (val) => {
    if (val) {
      const sp = val.split('/');
      if (sp.length > 3) {
        version.value = sp[3];
        // 保存当前版本
        searchStore.$patch({
          version: version.value,
        });
      }
    }
  },
  {
    immediate: true,
  }
);

// -------------------- 代码块复制 --------------------
const { t } = useLocale();
const message = useMessage(null);

const popMessage = (ev: Event) => {
  message.success({ content: t('docs.copySuccess') });
  reportCopyClick(ev.target as HTMLElement);
};

const copyDoc = () => {
  const buttonCopy = Array.from(document.querySelectorAll('.copy'));
  for (let index = 0; index < buttonCopy.length; index++) {
    buttonCopy[index].addEventListener('click', popMessage);
  }
};

onMounted(() => {
  copyDoc();
});

onUpdated(() => {
  copyDoc();
});

onUnmounted(() => {
  const buttonCopy = Array.from(document.querySelectorAll('.copy'));
  for (let index = 0; index < buttonCopy.length; index++) {
    buttonCopy[index].removeEventListener('click', popMessage);
  }
});

// -------------------- 埋点 --------------------
/** 当前目录路径 */
const currentTocPath = computed(() => {
  const path = [] as string[];
  let current = nodeStore.currentNode;
  const sp = route.path.split('/');
  let version;
  if (sp.length > 3) {
    version = sp[3];
  }
  while (current?.label) {
    path.unshift(current.label);
    current = current.parent as DocMenuNodeT;
  }
  if (!viewStore.isCommonView) {
    path.unshift(version as string);
  }
  return path;
});

const currentDocContentWrapperDiv = shallowRef<HTMLElement>();
if (typeof document !== 'undefined') {
  watch(
    () => route.path,
    async () => {
      await nextTick();
      currentDocContentWrapperDiv.value = document.querySelector('.markdown-body > div') as HTMLElement;
    },
    { immediate: true }
  );
}

/**
 * 上报代码块复制事件
 * @param button button
 */
const reportCopyClick = (button: Element) => {
  const content = button.parentElement?.querySelector('pre')?.textContent?.trim();
  let el = button;
  while (el) {
    if (!el.parentElement) return;
    if (el.parentElement === currentDocContentWrapperDiv.value) {
      break;
    }
    el = el.parentElement;
  }
  const pattern = /H[1-6]/;
  let currentLevel = Infinity;
  const titlePath = [];
  // 向上查找H元素，作为代码块所在路径的一部分
  while (el) {
    if (pattern.test(el.tagName)) {
      const level = Number(el.tagName.slice(1));
      if (level < currentLevel) {
        currentLevel = level;
        titlePath.unshift(el.textContent.replace(/\u200B/g, '').trim());
      }
    }
    el = el.previousElementSibling!;
  }
  (window as any).__OA_REPORT__?.(
    'click',
    {
      type: 'copy-code',
      $url: location.href,
      target: content,
      title: document.title,
      ...[...new Set([...currentTocPath.value, ...titlePath])].reduce(
        (acc, label, index) => {
          acc[`level_${index + 1}`] = label;
          return acc;
        },
        {} as Record<string, string>
      ),
    },
    'docs'
  );
};

/**
 * 上报菜单点击事件
 */
const reportMenuClick = () => {
  return {
    event: 'click',
    properties: {
      type: 'menu'
    }
  }
};

const reportScroll = () => {
  const scrollContainer = document.querySelector<HTMLElement>('.o-scroller-container');
  if (!scrollContainer) return;
  (window as any).__OA_REPORT__?.('scroll', {
    scrollTop: scrollContainer.scrollTop,
    section: menuVal.value.slice(menuVal.value.lastIndexOf('#') + 1),
    path: menuVal.value,
    $url: location.origin + menuVal.value,
    title: document.title,
    perentage: ((scrollContainer.scrollTop * 100) / (scrollContainer.scrollHeight - scrollContainer.clientHeight)).toFixed(2) + '%',
  });
};

const currentReadingSections = new Set<{ start: HTMLElement; end: HTMLElement | null; startTime: number | null }>();
const clearCurrentReadingSections = () => {
  // 如果当前阅读的章节中有内容,就上报阅读时长
  for (const section of currentReadingSections) {
    if (!section.startTime) continue;
    const duration = Date.now() - section.startTime;
    (window as any).__OA_REPORT__?.('sectionDuration', {
      section: section.start.id,
      $url: location.href,
      title: document.title,
      duration: duration,
    });
    section.startTime = null;
  }
  currentReadingSections.clear();
};
if (inBrowser) {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      if (viewStore.isOverview) return;
      clearCurrentReadingSections();
      reportScroll();
    }
  });
}

let obs: IntersectionObserver | null = null;
let sections = [] as { start: HTMLElement; end: HTMLElement | null; startTime: number | null }[];

const updateObserver = () => {
  if (!obs) return;
  obs.disconnect();
  const mdContent = document.querySelector('.doc-body > .markdown-body > div');
  if (!mdContent) return;
  sections = [];
  for (const element of mdContent.children) {
    if (element.tagName === 'H2') {
      sections.push({
        start: element as HTMLElement,
        end: null,
        startTime: null,
      });
      continue;
    }
    if (!element.nextElementSibling || element.nextElementSibling.tagName === 'H2') {
      const current = sections[sections.length - 1];
      if (!current) continue;
      current.end = element as HTMLElement;
    }
  }
  if (sections.length === 0) return;
  sections.forEach((section) => {
    if (section.start instanceof Element) {
      obs!.observe(section.start);
    }
    
    if (section.end instanceof Element) {
      obs!.observe(section.end!);
    }
  });
};

onMounted(() => {
  router.onBeforeRouteChange = () => {
    clearCurrentReadingSections();
    reportScroll();
  };
});

onUnmounted(() => {
  router.onBeforeRouteChange = undefined;
});

watch(route, () => {
  nextTick(() => {
    updateObserver();
  });
});

onMounted(() => {
  // 滚动时上报文档各个部分停留（阅读）时间
  obs = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        // H2作为某个部分的开头，从页面底部出现时开始阅读
        if (entry.isIntersecting && entry.intersectionRatio >= 1 && entry.target.tagName === 'H2') {
          const section = sections.find((section) => section.start === entry.target);
          if (!section) continue;
          currentReadingSections.add(section);
          section.startTime = Date.now();
          continue;
        }
        // H2的前一个元素作为某个部分的结尾，从页面顶部消失时算阅读结束
        if (!entry.isIntersecting && entry.intersectionRatio <= 0 && entry.target.tagName !== 'H2' && entry.boundingClientRect.top < entry.rootBounds!.top) {
          const section = sections.find((section) => section.end === entry.target);
          if (!section || !section.startTime) continue;
          const duration = Date.now() - section.startTime;
          section.startTime = null;
          currentReadingSections.delete(section);
          (window as any).__OA_REPORT__?.('sectionDuration', {
            $url: location.href,
            title: document.title,
            section: section.start.id,
            duration: duration,
          });
          continue;
        }
        // 当某个H2从页面底部消失，将这一章从“当前正在阅读的章节”中移除
        if (!entry.isIntersecting && entry.intersectionRatio <= 0 && entry.target.tagName === 'H2' && entry.boundingClientRect.top >= window.innerHeight) {
          const section = sections.find((section) => section.start === entry.target);
          if (!section) continue;
          currentReadingSections.delete(section);
        }
      }
    },
    { threshold: [0, 1.0], rootMargin: '-80px 0px 0px 0px' }
  );
  updateObserver();
});

onUnmounted(() => {
  obs?.disconnect();
});
</script>

<template>
  <ODocLayout
    v-model:collapsed="isSidebarHidden"
    class="ly-container"
    :has-sider="docsMenu.length > 0"
    :has-anchor="false"
    :has-float="false"
  >
    <template #sider>
      <DocType :version="version" @refresh="onPageChange" />
      <DocVersion v-if="!viewStore.isCommonView" :version="version" />
      <DocSearch @switchVisible="isSidebarHidden = true" />
      <DocMenu
        v-analytics.catchBubble="reportMenuClick"
        v-model="menuVal"
        v-model:expanded="menuExpandedKeys"
        :items="docsMenu"
        :recursion="!viewStore.isOverview"
        :node-index="nodeIndex"
        @click="onClickMenuItem"
        @click-title="onClickMenuTitle"
      />
    </template>
    <template #header-title>
      <DocTypeMobile :version="version" @refresh="onPageChange" />
    </template>
    <template #header-right>
      <DocVersionMobile v-if="!viewStore.isCommonView" :version="version" />
    </template>
    <template #content="{ scroller }">
      <div class="ly-doc">
        <DocBreadCrumb v-if="!lePadV && !searchStore.isSearching" />
        <div class="doc-content">
          <!-- 文档模块总览 -->
          <TheDocsNode v-if="!searchStore.isSearching && viewStore.isOverview" @change-node-index="onChangeNodeIndex" />
          <!-- 文档内容：保持挂载，避免搜索返回后 lean 组件重渲染导致正文空白，搜索态仅隐藏 -->
          <TheDocsArticle
            v-if="!viewStore.isOverview"
            v-show="!searchStore.isSearching"
            @change-anchor="onChangeAnchor"
            @navigate="onPageChange"
            @update-menu-expaned="updateExpandedKeys"
            @click-hash-link="scrollIntoTitle"
          />
          <!-- 搜索结果 -->
          <TheSearchResult v-if="searchStore.isSearching" :node="docsMenu" :scroller="scroller" />
        </div>
        <DocFooter />
      </div>
      <!-- 文档选中捉虫 -->
      <DocBug v-if="nodeStore.currentNode" />
      <!-- 右侧悬浮组件 -->
      <FloatingButtonDocs />
    </template>
  </ODocLayout>
</template>

<style lang="scss">
// 菜单高度约束（原 .doc-sidebar 样式迁移）
.ly-container.o-doc-layout.o-scroller .o-doc-layout-sider .doc-menu {
  height: calc(100% - 150px);

  @media (max-width: 1200px) {
    height: calc(100% - 124px);
  }
}
</style>

<style lang="scss" scoped>
.ly-doc {
  display: flex;
  flex-direction: column;
  min-height: calc(100vh - var(--layout-header-height));
  padding-top: var(--layout-doc-padding-top);
  padding-bottom: var(--layout-doc-padding-bottom);

  .doc-content {
    flex: 1;
    display: flex;
    flex-direction: column;
  }
}
</style>
