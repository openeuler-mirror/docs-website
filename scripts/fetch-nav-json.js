/**
 * 构建前下载官网部署的 nav 共享 JSON 到 src/config/nav-data/，
 * 供 useNavData 静态 import，实现导航数据构建期固化（SSG 可渲染）。
 *
 * 失败语义：拉取失败不影响后续流程（不阻塞构建）——
 * 有本地副本则沿用副本，无副本则写入空兜底 JSON（保证静态 import 始终存在，
 * 导航空渲染，待运行时 fetch 成功后由 useNavData 刷新）。
 *
 * 环境变量：
 * - NAV_JSON_BASE：JSON 基地址，默认 https://www.openeuler.org
 * - NAV_LOCALES：逗号分隔语言列表，默认 zh,en
 */
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = resolve(root, 'app/.vitepress/src/config/nav-data');
const base = (process.env.NAV_JSON_BASE || 'https://www.openeuler.org').replace(/\/+$/, '');
const locales = (process.env.NAV_LOCALES || 'zh,en').split(',').map((s) => s.trim()).filter(Boolean);

// 空兜底 JSON：顶层为导航数组（NavItemT[]），空数组保证 useNavData 静态 import 可用
const EMPTY_FALLBACK = [];

for (const loc of locales) {
  const url = `${base}/nav/${loc}.json`;
  const outFile = resolve(outDir, `${loc}.json`);
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();

    const parsed = JSON.parse(text); // 校验合法 JSON
    // 结构校验：官网 nav JSON 顶层恒为非空数组，异常走 catch 保留本地副本，不用坏数据覆盖
    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new Error('invalid nav JSON: expected non-empty array');
    }
    mkdirSync(dirname(outFile), { recursive: true });
    writeFileSync(outFile, text, 'utf8');
    console.log(`[fetch-nav-json] ${url} -> ${outFile.slice(root.length + 1)}`);
  } catch (err) {
    if (existsSync(outFile)) {
      console.warn(`[fetch-nav-json] 拉取失败(${err.message})，使用已有本地副本 ${outFile.slice(root.length + 1)}`);
    } else {
      mkdirSync(dirname(outFile), { recursive: true });
      writeFileSync(outFile, JSON.stringify(EMPTY_FALLBACK, null, 2), 'utf8');
      console.warn(`[fetch-nav-json] 拉取失败(${err.message})且无本地副本，写入空兜底 JSON（导航空渲染，待运行时刷新）`);
    }
  }
}
