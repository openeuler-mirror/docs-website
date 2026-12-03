/**
 * 官网 nav 共享 JSON 类型（结构与官网 OHeader navData / NavItemT 契约对齐）。
 * 数据链路：官网 .content/nav → gen-nav.cjs → public/nav/{zh,en}.json
 * → 本仓 scripts/fetch-nav-json.js 固化到 src/config/nav-data/ → useNavData。
 * icon 为图标标识字符串（'outlink'/'chevron-right'），useNavData 映射回组件；
 * 官网站内相对路径 href（/zh/... 开头）由 useNavData 补官网域名，其余为完整 URL。
 */
export interface NavJsonChildItemT {
  label: string;
  description?: string;
  href?: string;
  tag?: 'HOT' | 'NEW' | null;
  tagExpire?: string;
  icon?: string;
  target?: string;
  line?: number;
  disabled?: boolean;
  children?: NavJsonChildItemT[];
}

export interface NavJsonShortcutItemT {
  label: string;
  description?: string;
  picture?: string;
  pictureDark?: string;
  href?: string;
  tag?: 'HOT' | 'NEW' | null;
  tagExpire?: string;
  remark?: string;
  type?: string;
  target?: string;
  icon?: string;
  isBlank?: boolean;
  analyticsName?: string;
}

export interface NavJsonItemT {
  label: string;
  id: string;
  href?: string;
  target?: string;
  withPicture?: boolean;
  children: NavJsonChildItemT[];
  shortcut: NavJsonShortcutItemT[];
  tag?: string;
  tagExpire?: string;
  disabled?: boolean;
}

export type NavJsonT = NavJsonItemT[];
