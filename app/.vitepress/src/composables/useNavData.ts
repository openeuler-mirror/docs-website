import { ref, watchEffect } from 'vue';
import { markRaw } from 'vue';
import type { Component } from 'vue';
import type { NavItemT } from '@opendesign-plus/components';

import { useLocale } from '@/composables/useLocale';

import IconOutLink from '~icons/app/icon-out-link.svg';
import IconChevronRight from '~icons/app/icon-chevron-right.svg';

import navZh from '@/config/nav-data/zh.json';
import navEn from '@/config/nav-data/en.json';

import type { NavJsonT } from '@/@types/type-nav-json';

// JSON 中 icon 标识字符串对应的图标组件（与官网 .content/nav/README.md 标记表对齐）
// as unknown as Component：unplugin-icons 将 svg 组件推断为 string，仓内既有 markRaw(Icon) 用法同理
const ICON_MAP: Record<string, Component> = {
  outlink: markRaw(IconOutLink as unknown as Component),
  'chevron-right': markRaw(IconChevronRight as unknown as Component),
};

const NAV_JSON: Record<string, NavJsonT> = {
  zh: navZh as NavJsonT,
  en: navEn as NavJsonT,
};

// 官网域名（app/.env=test 官网、app/.env.production=生产官网）：
// JSON 中官网站内相对路径 href（/zh/...）补此前缀，完整 URL（env 烙死/第三方）透传
const BASE_URL = import.meta.env.VITE_MAIN_DOMAIN_URL;

const isExternal = (href: string) => /^https?:\/\//.test(href) || href.startsWith('//');

const resolveHref = (href?: string) =>
  href && !isExternal(href) ? `${BASE_URL}${href}` : href;

/**
 * 导航共享 JSON 后处理（与官网 useNavContent.resolveNode 对称的全递归）：
 * icon 标识映射组件、官网站内相对 href 补官网域名——children/shortcut 全层级覆盖；
 * 其余字段（picture/pictureDark 已是官网完整 URL、tag、remark 等）原样透传
 */
function mapNav(items: NavJsonT): NavItemT[] {
  const walk = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(walk);
    if (node && typeof node === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node)) {
        if (k === 'icon' && typeof v === 'string') {
          out[k] = ICON_MAP[v];
        } else if (k === 'href' && typeof v === 'string') {
          out[k] = resolveHref(v);
        } else {
          out[k] = walk(v);
        }
      }
      return out;
    }
    return node;
  };
  return walk(items) as NavItemT[];
}

const navData = ref<NavItemT[]>(mapNav(NAV_JSON.zh));
// fetchSeq：locale 快速切换时丢弃过期的异步结果（成功/回退/异常三条路径写值前统一校验）
let fetchSeq = 0;

const fetchNav = async (loc: string) => {
  const seq = ++fetchSeq;
  const applyFallback = () => {
    if (seq !== fetchSeq) return;
    // 拉取失败回退构建期副本（scripts/fetch-nav-json.js 下载）
    navData.value = mapNav(NAV_JSON[loc] ?? NAV_JSON.zh);
  };
  try {
    // 直连官网共享数据（官网 /nav/ 已配 Access-Control-Allow-Origin 解决跨域，与 /footer/ 同款）
    const res = await fetch(`${BASE_URL}/nav/${loc}.json`);
    if (!res.ok) return applyFallback();
    const data = (await res.json()) as NavJsonT;
    // 结构校验：官网 nav JSON 顶层恒为非空数组，坏结构走回退不用脏数据覆盖
    if (!Array.isArray(data)) return applyFallback();
    if (seq !== fetchSeq) return;
    navData.value = mapNav(data);
  } catch {
    applyFallback();
  }
};

/**
 * 顶部导航共享数据（官网 JSON）：
 * 构建期 JSON 先渲染（SSG/首屏完整导航），随后无条件重新 fetch 线上 JSON 刷新。
 * 每次调用建组件作用域 watchEffect：SSG 逐页渲染自建自毁、按当页 locale 取值
 * （修复模块级单例的跨页语言污染），组件 unmount 自动 stop（避免重挂载后死数据）；
 * 消费组件互斥挂载，实际单份 fetch，fetchSeq 防竞态。
 */
export const useNavData = () => {
  const { locale } = useLocale();

  watchEffect(() => {
    const loc = locale.value;
    navData.value = mapNav(NAV_JSON[loc] ?? NAV_JSON.zh);
    void fetchNav(loc);
  });

  return { navData };
};
