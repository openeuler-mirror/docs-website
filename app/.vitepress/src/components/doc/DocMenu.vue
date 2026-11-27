<script setup lang="ts">
import { computed, type PropType } from 'vue';
import { useVModel } from '@vueuse/core';
import { OButton, OIcon, OScroller, OMenu, isArray } from '@opensig/opendesign';

import RecursionMenu from '@/components/menu/RecursionMenu.vue';
import RecursionMenuItem from '@/components/menu/RecursionMenuItem.vue';

import IconDocMenu from '~icons/app/icon-doc-menu-left.svg';
import IconMenuExpand from '~icons/app/icon-menu-expand.svg';

import { getNodeHrefSafely, type DocMenuNodeT } from '@/utils/tree';
import { getDomId } from '@/utils/common';

const props = defineProps({
  // 绑定值
  modelValue: {
    type: String,
    default: '',
  },
  // 菜单数据
  items: {
    type: Array as PropType<DocMenuNodeT[]>,
    default: () => [],
  },
  // 是否递归渲染子菜单，默认 false，最多只渲染第一层的children
  recursion: {
    type: Boolean,
    default: false,
  },
  // 节点菜单定位
  nodeIndex: {
    type: Number,
    default: 0,
  },
  // 展开子项
  expanded: {
    type: Array as PropType<string[]>,
    default: () => [],
  },
  // 递归渲染默认展开子菜单项
  defaultExpanded: {
    type: Array as PropType<string[]>,
    default: () => [],
  },
});

const emits = defineEmits<{
  (evt: 'update:modelValue', value: string): void;
  (evt: 'update:expanded', value: string): void;
  (evt: 'click', item: DocMenuNodeT, newOpener?: boolean): void;
  (evt: 'click-title', item: DocMenuNodeT): void;
}>();

const menuValue = useVModel(props, 'modelValue', emits);
const expanded = useVModel(props, 'expanded', emits);

// ================ 一键展开/收起 ================
// 收集全部可展开节点 id
const allExpandIds = computed(() => {
  const ids: string[] = [];
  const walk = (node: DocMenuNodeT) => {
    if (isArray(node.children) && node.children.length > 0) {
      ids.push(node.id);
      node.children.forEach(walk);
    }
  };
  if (props.items.length > 0) {
    walk(props.items[0]);
  }
  return ids;
});

const isAllExpanded = computed(() => allExpandIds.value.length > 0 && allExpandIds.value.every((id) => expanded.value.includes(id)));

const toggleAllExpanded = () => {
  expanded.value = isAllExpanded.value ? [] : allExpandIds.value;
};

// ================埋点================
const reportTocNodePath = (node: DocMenuNodeT) => {
  let _node = node as DocMenuNodeT | null;
  const path = [] as string[];
  while (_node && _node.type !== 'root') {
    path.unshift(_node.label);
    _node = _node.parent;
  }
  const sp = location.pathname.split('/');
  if (sp.length > 3) {
    path.unshift(sp[3]);
  }
  return {
    ...path.reduce(
      (acc, item, index) => {
        acc[`level_${index + 1}`] = item;
        return acc;
      },
      {} as Record<string, string>
    ),
    url: location.origin + getNodeHrefSafely(node),
  };
};
</script>

<template>
  <aside class="doc-menu">
    <OScroller id="menuScrollDom" show-type="hover" size="small" disabled-x>
      <RecursionMenu v-if="recursion" v-model="menuValue" v-model:expanded="expanded" :default-expanded="defaultExpanded">
        <template v-if="items.length > 0">
          <div class="menu-title">
            <OIcon class="title-icon"><IconDocMenu /></OIcon>
            <span class="title-text">{{ items[0].label }}</span>
            <OButton variant="text" size="medium" class="fold-button" @click="toggleAllExpanded">
              <template #icon>
                <IconMenuExpand />
              </template>
            </OButton>
          </div>
          <!-- 手册只有一篇文章且和手册名相同 -->
          <template v-if="items[0].children.length === 1 && items[0].children[0].label === items[0].label">
            <RecursionMenuItem
              v-for="item in items[0].children[0].children"
              :key="item.id"
              :node="item"
              @click="(el) => emits('click', el)"
            />
          </template>
          <template v-else>
            <RecursionMenuItem v-for="item in items[0].children" :key="item.id" :node="item" @click="(el) => emits('click', el)" />
          </template>
        </template>
      </RecursionMenu>

      <OMenu v-else class="chapter-menu">
        <div
          v-for="(chapter, i) in items"
          :key="chapter.id"
          class="chapter-item"
          :class="[chapter.isManual || chapter.children?.length === 0 ? 'chapter-item-is-manual' : '']"
        >
          <!-- 第二层-手册节点 -->
          <template v-if="chapter.isManual || chapter.children?.length === 0">
            <a
              v-analytics.bubble="() => reportTocNodePath(chapter)"
              class="chapter-menu-item2"
              :value="chapter.href"
              target="_blank"
              rel="noopener noreferrer"
              :href="getNodeHrefSafely(chapter)"
            >
              {{ chapter.label }}
            </a>
          </template>
          <template v-else>
            <p :id="getDomId(chapter.label)" v-analytics.bubble="() => reportTocNodePath(chapter)" class="chapter-title" :class="{ 'chapter-title-active': nodeIndex === i }" @click="emits('click-title', chapter)">
              {{ chapter.label }}
            </p>
            <template v-if="isArray(chapter.children) && chapter.children?.length">
              <template v-for="item in chapter.children" :key="item.id">
                <!-- 第三层-手册节点 -->
                <template v-if="item.isManual || item.href?.startsWith('http')">
                  <a
                    v-analytics.bubble="() => reportTocNodePath(item)"
                    class="chapter-menu-item"
                    :value="item.href"
                    target="_blank"
                    rel="noopener noreferrer"
                    :href="getNodeHrefSafely(item)"
                  >
                    {{ item.label }}
                  </a>
                </template>
                <!-- 第四层-手册节点 -->
                <template v-else-if="item.children.length > 0">
                  <p class="chapter-menu-item4">{{ item.label }}</p>
                  <div class="sub-menu-children">
                    <a
                      v-for="child in item.children"
                      :key="child.id"
                      v-analytics.bubble="() => reportTocNodePath(child)"
                      class="child-chapter-menu-item"
                      :value="child.href"
                      :href="getNodeHrefSafely(child)"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {{ child.label }}
                    </a>
                  </div>
                </template>
              </template>
            </template>
          </template>
        </div>
      </OMenu>
    </OScroller>
  </aside>
</template>

<style lang="scss" scoped>
.doc-menu {
  height: 100%;

  .o-scroller {
    height: 100%;
    margin-right: -14px;
    padding-right: 14px;

    @include respond('<=laptop') {
      margin-right: -12px;
      padding-right: 12px;
    }

    @include respond('phone') {
      margin-right: -8px;
      padding-right: 8px;
    }

    // flex item 默认 min-width:auto 会被长标题菜单项撑开，需允许收缩以跟随 sider 宽度
    :deep(.o-scroller-container) {
      min-width: 0;
    }
  }

  .menu-title {
    --menu-padding-v: 0;
    --menu-padding-h: 0;
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 600;
    margin-bottom: var(--o-gap-12px);
    cursor: auto;
    @include text1;

    .title-icon {
      flex-shrink: 0;
      font-size: 24px;
      color: var(--o-color-info1);
    }

    .title-text {
      flex: 1;
      min-width: 0;
      margin-left: -8px;
      @include text-truncate(1);
    }

    .fold-button {
      flex-shrink: 0;
    }

    @include hover {
      --menu-item-bg-color-hover: transparent;
    }
  }
  
  .chapter-menu {
    // 宽度跟随父容器（sider 拖拽调宽后菜单内容联动）
    width: 100%;
    --menu-padding-v: 8px;
    --menu-padding-h: 4px;

    @include respond('<=laptop') {
      --menu-padding-v: 5px;
    }

    .chapter-item {
      position: relative;
      &::before {
        content: '';
        position: absolute;
        height: calc(100% + 16px);
        left: 0;
        top: 4px;
        bottom: 4px;
        border-left: 1px solid var(--o-color-control4);
      }
      &:last-of-type {
        &::before {
          height: 36px;
        }
      }
    }

    .chapter-item-is-manual {
      &::before {
        display: none;
      }
    }

    .chapter-menu-item {
      padding: 8px 12px 8px 4px;
      display: block;
      border-radius: var(--o-radius-xs);

      @include hover {
        background-color: var(--o-color-control2-light);
      }
    }

    .chapter-menu-item2 {
      display: block;
      padding: 8px 12px 8px 4px;
      color: var(--o-color-info2);
      border-radius: var(--o-radius-xs);
      @include text1;

      @include hover {
        --menu-item-bg-color-hover: transparent;
        color: var(--o-color-primary2);
      }
    }

    .chapter-item:has(.chapter-menu-item) + .chapter-item {
      margin-top: 16px;
    }

    .chapter-title {
      font-weight: 500;
      color: var(--o-color-info1);
      margin: 0 0 4px 4px;
      padding: 8px 4px;
      cursor: pointer;
      @include text1;

      &:not(.chapter-title-active) {
        @include hover {
          background-color: var(--o-color-control2-light);
        }
      }
    }

    .chapter-title-active {
      color: var(--o-color-primary1);
      background-color: var(--o-color-primary1-light);
      border-radius: var(--o-radius-xs);
      position: relative;
      font-weight: 600;

      &::before {
        content: '';
        position: absolute;
        height: auto;
        left: -4px;
        top: 4px;
        bottom: 4px;
        border-left: 2px solid var(--o-color-primary1);
        border-radius: 2px;
      }
    }

    .chapter-menu-item {
      color: var(--o-color-info2);

      margin-left: 16px;
      @include text1;

      @include hover {
        color: var(--o-color-info2);
      }

      @include respond('<=laptop') {
        margin-left: 13px;
      }
    }

    .chapter-menu-item {
      position: relative;
      &::before {
        content: '';
        position: absolute;
        height: 100%;
        left: 0;
        top: 4px;
        bottom: 4px;
      }
      &:last-of-type {
        &::before {
          height: calc(100% - 8px);
        }
      }
    }

    .chapter-menu-item4 {
      display: block;
      padding: 8px 12px 8px 0px;
      color: var(--o-color-info4);
      margin-left: 16px;
      margin-top: 4px;
      cursor: auto;
      @include text1;

      @include hover {
      }

      @include respond('<=laptop') {
        margin-left: 13px;
      }
    }

    .sub-menu-children {
      margin-left: 16px;

      @include respond('<=laptop') {
        margin-left: 13px;
      }

      .child-chapter-menu-item {
        display: block;
        padding: 8px 12px 8px 4px;
        color: var(--o-color-info2);
        border-radius: var(--o-radius-xs);
        @include text1;

        @include hover {
          color: var(--o-color-primary2);
        }
      }
    }

    a {
      color: inherit;

      @include hover {
        color: var(--o-color-primary2);
      }
    }
  }
}

@include in-dark {
  .doc-menu {
    .chapter-title-active {
      background-color: var(--o-color-control3-light);
    }
  }
}
</style>
