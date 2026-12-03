import { ref, watchEffect } from 'vue';

import { useLocale } from '@/composables/useLocale';

import footerZh from '@/config/footer-data/zh.json';
import footerEn from '@/config/footer-data/en.json';

import type { FooterJsonT } from '@/@types/type-footer-json';

const FOOTER_JSON: Record<string, FooterJsonT> = {
  zh: footerZh as FooterJsonT,
  en: footerEn as FooterJsonT,
};

const footerData = ref<FooterJsonT>(FOOTER_JSON.zh);
// fetchSeq：locale 快速切换时丢弃过期的异步结果（成功/回退/异常三条路径写值前统一校验）
let fetchSeq = 0;

const fetchFooter = async (loc: string) => {
  const seq = ++fetchSeq;
  const applyFallback = () => {
    if (seq !== fetchSeq) return;
    // 拉取失败回退构建期副本（scripts/fetch-footer-json.js 下载）
    footerData.value = FOOTER_JSON[loc] ?? FOOTER_JSON.zh;
  };
  try {
    // 直连官网共享数据（官网 /footer/ 已配 Access-Control-Allow-Origin 解决跨域；
    // 域名随环境：app/.env=test 官网、app/.env.production=生产官网）
    const res = await fetch(`${import.meta.env.VITE_MAIN_DOMAIN_URL}/footer/${loc}.json`);
    if (!res.ok) return applyFallback();
    const data = (await res.json()) as FooterJsonT;
    // 结构校验：footer JSON 必须含数组型 quickNav，坏结构走回退不用脏数据覆盖
    if (!data || !Array.isArray(data.quickNav)) return applyFallback();
    if (seq !== fetchSeq) return;
    footerData.value = data;
  } catch {
    applyFallback();
  }
};

/**
 * 页脚共享数据（官网 JSON）：
 * 构建期 JSON 先渲染（SSG/首屏完整页脚），随后无条件重新 fetch 线上 JSON 刷新。
 * 每次调用建组件作用域 watchEffect：SSG 逐页渲染自建自毁、按当页 locale 取值
 * （修复模块级单例导致的 en 页 SSG 渲染出中文页脚），组件 unmount 自动 stop；
 * AppFooter/DocFooter 互斥挂载，实际单份 fetch，fetchSeq 防竞态。
 */
export const useFooterData = () => {
  const { locale } = useLocale();

  watchEffect(() => {
    const loc = locale.value;
    footerData.value = FOOTER_JSON[loc] ?? FOOTER_JSON.zh;
    void fetchFooter(loc);
  });

  return { footerData };
};
