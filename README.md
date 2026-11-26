# YAML 配置说明文档

本文档说明单仓库配置文件 `.docs-ci.yaml` 的字段含义。

## 目录

- [1. 配置文件说明](#1-配置文件说明)
- [2. 顶层字段](#2-顶层字段)
- [3. 通用约定](#3-通用约定)
- [4. 配置继承](#4-配置继承)
- [5. 检查项字段说明](#5-检查项字段说明)
- [6. 完整示例](#6-完整示例)
- [7. 注意事项](#7-注意事项)

## 1. 配置文件说明

- `.docs-ci.yaml` 是单仓库配置文件，一个文件只描述一个仓库
- 文件可放在仓库内任意路径，也可托管在远程地址，由 `--ciConfigUrl` 指定：
  - 本地：`--ciConfigUrl="<仓库存放路径>/.docs-ci.yaml"`
  - 远程：`--ciConfigUrl="https://.../.docs-ci.yaml"`
- `--targetOwnerRepo` 为必需参数，用于与 `owner_repo` 匹配

## 2. 顶层字段

```yaml
name: openEuler 文档检查配置
owner_repo: openeuler/docs
doc_path: "docs/(zh|en)"
extend_config_url: https://.../base.docs-ci.yaml # 可选
```

| 字段 | 必填 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `name` | 否 | string | - | 配置名称 |
| `owner_repo` | 否 | string | `all` | 仓库名称，格式为 `owner/repo`；与 `--targetOwnerRepo` 匹配，不一致时依次尝试 `--targetOwnerName`、`all` |
| `doc_path` | 否 | string | `.*` | 文档路径，正则表达式，匹配到的文件才进行检查 |
| `extend_config_url` | 否 | string | - | 继承的基础配置地址，可填本地路径或网络地址，详见第 4 节 |

## 3. 通用约定

- 每个检查项对应一个顶层小节，`enable: true` 表示启用，未写或为 `false` 表示不启用
- `remote_*_url` 与 `extend_config_url` 支持网络地址，也支持本地文件路径；本地相对路径相对当前配置文件所在目录，也可直接写绝对路径
- `local_whitelist` 与 `remote_whitelist_url` 同时存在时，两者会**合并**使用（内联在前，远程在后），内联不会覆盖远程
- `markdownlint.config` 为内联规则，会与远程配置合并，**同名规则以内联为准**
- 未配置 `remote_*_url` 时使用内置默认值（markdownlint 默认规则、链接白名单默认值、codespell 空白名单）
- 代理由运行环境提供，不在本文件配置

## 4. 配置继承

通过 `extend_config_url` 可以继承一份基础配置，当前配置会覆盖基础配置中的同名字段。

### 4.1 基础配置示例

`base.docs-ci.yaml`：

```yaml
name: 基础文档检查配置
doc_path: "docs"

markdownlint:
  enable: true
  remote_config_url: https://.../markdownlint.config.json
  config:
    default: true
    MD013: false

link-validity-check:
  enable: true
  remote_whitelist_url: https://.../url.whitelist.json
  local_whitelist:
    - "^(https?://)?localhost.*"

toc-check:
  enable: true
```

### 4.2 当前配置示例

`.docs-ci.yaml`：

```yaml
extend_config_url: ./base.docs-ci.yaml
owner_repo: openeuler/docs
doc_path: "docs/(zh|en)"

markdownlint:
  config:
    MD013: true

link-validity-check:
  local_whitelist:
    - "^(https?://)?10\\..*"
```

合并后的效果：

- `owner_repo`、`doc_path` 使用当前配置
- `markdownlint` 的 `enable`、`remote_config_url` 继承基础配置；`config.default` 继承，`MD013` 被当前配置覆盖为 `true`
- `link-validity-check` 的远程白名单地址继承基础配置；`local_whitelist` 合并为「localhost + 10.x 网段」
- `toc-check` 继承基础配置的启用状态

合并规则：

| 配置类型 | 规则 |
| --- | --- |
| `name` / `owner_repo` / `doc_path` | 当前有值则覆盖，缺失时继承 |
| 检查项小节的字段（`enable`、`disable_*`、`in_same_level`、`remote_*_url` 等） | 逐字段合并，当前有值则覆盖 |
| `local_whitelist` | 基础在前、当前追加、去重 |
| `markdownlint.config` | 深合并，同名规则当前优先 |

补充说明：

- 仅支持一层继承：基础配置中再写 `extend_config_url` 会被忽略
- 地址解析：网络地址可直接写绝对地址；本地相对路径相对当前配置文件所在目录；网络配置中的相对地址基于当前配置 URL 解析
- 基础配置中的 `owner_repo` 仅作兜底，最终以当前文件为准
- 仅支持继承单仓库格式配置

## 5. 检查项字段说明

### 5.0 检查项一览

| 检查项 | 作用 | 关键字段 |
| --- | --- | --- |
| `markdownlint` | Markdown 语法检查 | `remote_config_url`、`config` |
| `tag-closed-check` | HTML 标签闭合检查 | - |
| `link-validity-check` | 链接有效性检查（内链、外链、锚点） | `remote_whitelist_url`、`local_whitelist`、`disable_*` |
| `resource-existence-check` | 资源有效性检查（内链、外链） | `remote_whitelist_url`、`local_whitelist`、`in_same_level`、`disable_*` |
| `toc-check` | `_toc.yaml` 语法、md 文档是否在目录中维护 | `disable_md_in_toc` |
| `codespell-check` | 单词拼写检查 | `remote_whitelist_url`、`local_whitelist` |
| `file-naming-check` | 目录和文件命名规范检查 | - |
| `file-naming-consistency-check` | 中英文文档名称一致性检查 | - |

### 5.1 markdownlint

Markdown 语法检查。

| 字段 | 必填 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `enable` | 否 | boolean | `false` | 是否启用 |
| `remote_config_url` | 否 | string | - | markdownlint 规则配置文件地址 |
| `config` | 否 | object | - | 内联 markdownlint 规则，覆盖远程同名规则 |

`config` 中 `default: true` 表示默认开启所有规则，将某条规则设置为 `false` 即可关闭；规则说明见 <https://github.com/DavidAnson/markdownlint/blob/HEAD/doc/md001.md>。

### 5.2 tag-closed-check

HTML 标签闭合检查。

| 字段 | 必填 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `enable` | 否 | boolean | `false` | 是否启用 |

### 5.3 link-validity-check

链接有效性检查（内链、外链、锚点）。

| 字段 | 必填 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `enable` | 否 | boolean | `false` | 是否启用 |
| `remote_whitelist_url` | 否 | string | - | 链接白名单地址 |
| `local_whitelist` | 否 | string[] | - | 内联链接白名单，支持正则 |
| `disable_external_url` | 否 | boolean | `false` | 禁用外部链接检查 |
| `disable_internal_url` | 否 | boolean | `false` | 禁用内部链接检查 |
| `disable_anchor` | 否 | boolean | `false` | 禁用锚点检查 |
| `disable_only_404_status` | 否 | boolean | `false` | 禁用仅检查 404 链接，禁用后会检查其它异常状态，误报会增加 |

### 5.4 resource-existence-check

资源有效性检查（内链、外链）。

| 字段 | 必填 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `enable` | 否 | boolean | `false` | 是否启用 |
| `remote_whitelist_url` | 否 | string | - | 资源白名单地址 |
| `local_whitelist` | 否 | string[] | - | 内联资源白名单，支持正则 |
| `in_same_level` | 否 | boolean | `false` | 启用资源同层检查（本地资源禁止 `../` 跨目录引用） |
| `disable_external_url` | 否 | boolean | `false` | 禁用外部链接检查 |
| `disable_internal_url` | 否 | boolean | `false` | 禁用内部链接检查 |
| `disable_only_404_status` | 否 | boolean | `false` | 禁用仅检查 404 资源，禁用后会检查其它异常状态，误报会增加 |

### 5.5 toc-check

Toc 检查（`_toc.yaml` 语法、md 文档是否在目录中维护）。

| 字段 | 必填 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `enable` | 否 | boolean | `false` | 是否启用 |
| `disable_md_in_toc` | 否 | boolean | `false` | 禁用 "md 文件是否加入 toc" 检查 |

### 5.6 codespell-check

单词拼写检查。

| 字段 | 必填 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `enable` | 否 | boolean | `false` | 是否启用 |
| `remote_whitelist_url` | 否 | string | - | 单词白名单地址 |
| `local_whitelist` | 否 | string[] | - | 内联单词白名单 |

### 5.7 file-naming-check

目录和文件命名规范检查（小写字母、下划线连接）。

| 字段 | 必填 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `enable` | 否 | boolean | `false` | 是否启用 |

### 5.8 file-naming-consistency-check

Markdown 中英文文档名称一致性检查。

| 字段 | 必填 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `enable` | 否 | boolean | `false` | 是否启用 |

## 6. 完整示例

未使用继承的完整配置：

```yaml
name: openEuler 文档检查配置
owner_repo: openeuler/docs
doc_path: "docs/(zh|en)"

markdownlint:
  enable: true
  remote_config_url: https://raw.gitcode.com/openeuler/docs/raw/stable-common/.doctools/markdownlint.config.json
  config:
    default: true
    MD003:
      style: atx
    MD029:
      style: ordered
    MD004: false
    MD007: false
    MD009: false
    MD013: false
    MD033: false

tag-closed-check:
  enable: true

link-validity-check:
  enable: true
  disable_external_url: false
  disable_internal_url: false
  disable_anchor: false
  disable_only_404_status: false
  remote_whitelist_url: https://raw.gitcode.com/openeuler/docs/raw/stable-common/.doctools/url.whitelist.json
  local_whitelist:
    - "^(mailto:|file://|ftp://).*"
    - "^(https?://)?localhost.*"
    - "^(https?://)?192\\.168\\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?).*"

resource-existence-check:
  enable: true
  in_same_level: true
  disable_external_url: false
  disable_internal_url: false
  disable_only_404_status: false
  remote_whitelist_url: https://raw.gitcode.com/openeuler/docs/raw/stable-common/.doctools/url.whitelist.json
  local_whitelist:
    - "^(mailto:|file://|ftp://).*"
    - "^(https?://)?localhost.*"

toc-check:
  enable: true
  disable_md_in_toc: true

codespell-check:
  enable: false
  remote_whitelist_url: https://raw.gitcode.com/openeuler/docs/raw/stable-common/.doctools/codespell.whitelist.json
  local_whitelist:
    - "padddd"

file-naming-check:
  enable: true

file-naming-consistency-check:
  enable: true
```

如需继承基础配置，在文件顶部增加一行即可，其余字段按需覆盖：

```yaml
extend_config_url: https://.../base.docs-ci.yaml
```

## 7. 注意事项

1. 文件需使用 UTF-8 编码，否则中文可能出现乱码
2. `doc_path` 为正则表达式，匹配的是文件相对仓库根目录的路径；未加 `^` 时为包含匹配（如 `docs/(zh|en)`），需要锚定开头时使用 `^docs/(zh|en)/`
3. `local_whitelist` 中每一项都会按正则参与匹配，注意转义反斜杠
4. 只有 `enable: true` 的检查项才会执行，未启用的小节可以整体省略
5. 未传 `--ciConfigUrl` 时 docs-ci 会直接判定门禁未通过
6. 使用 `extend_config_url` 时，基础配置加载失败会忽略继承并继续检查，建议在日志中关注相关告警
7. 修改配置后需要重新触发检查（重新执行 CI 或扩展重新检查）才会生效
8. 基础配置中的 `owner_repo` 仅作兜底，最终以当前文件中的 `owner_repo` 为准
