<script setup lang="ts">
import { computed } from 'vue';

import { OFooter } from '@opendesign-plus/components';

import { useFooterData } from '@/composables/useFooterData';
import { getYearByOffset } from '@/utils/common';
import { useViewStore } from '@/stores/view';

const { footerData } = useFooterData();
const viewStore = useViewStore();

const baseUrl = import.meta.env.VITE_MAIN_DOMAIN_URL;

// 官网 JSON 中链接为完整 URL（env 烙死）或官网站内相对路径，相对路径补官网域名
// startsWith 与 nav 的 useNavData.isExternal 口径一致（includes 会误判含 http 字样的相对路径）
const toUrl = (href: string) => (href.startsWith('http') ? href : `${baseUrl}${href}`);

const footerOption = computed(() => ({
  ...footerData.value.footerOption,
  copyright: footerData.value.footerOption.copyright.replace(
    '{year}',
    String(getYearByOffset())
  ),
  children: footerData.value.footerOption.children.map((item) => ({
    title: item.title,
    href: toUrl(item.href),
  })),
}));
</script>

<template>
  <OFooter :class="{ 'doc-footer-padding': !viewStore.isOverview }" simple :footer-option="footerOption" />
</template>

<style lang="scss" scoped>
.doc-footer-padding {
  padding-left: var(--o-gap-16px);
  padding-right: var(--o-gap-16px);
}
</style>
