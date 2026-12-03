import { markRaw } from 'vue';

import IconOutLink from '~icons/app/icon-out-link.svg';

const OutLink = markRaw(IconOutLink);

// 页头文案 / Header texts
// （nav 菜单数据已改为官网共享 JSON：官网 gen-nav.cjs → public/nav/*.json，
//   本仓 scripts/fetch-nav-json.js 构建期固化 + useNavData 运行时刷新）
export default {
  USER_CENTER: '个人中心',
  MESSAGE_CENTER: '消息中心',
  LOGOUT: '退出登录',
  CODE: '源码',
  QUICKLINK: '快捷链接',
  SEARCH: {
    BROWSEHISTORY: '历史记录',
    CLEAN: '清除',
    TOPSEARCH: '热门搜索',
    CHANGE: '换一批',
    ONESTEP: '导航搜索直达',
    SUGGEST: '搜索建议',
    NO_DATA: '暂无数据',
    PLEACHOLDER: '搜索',
    PLEACHOLDER_EXTEND: '按下回车立即搜索，或补充更多信息进行搜索',
    PLEACHOLDER_IMAGE: '输入文字搜索，支持粘贴或上传报错截图',
    UPLOAD_TOOLTIP: '报错截图搜索，支持jpg、png、jpeg等，最大10M',
    UPLOAD_FAILED: '图片上传失败，请检查网络后重试',
    TEXT: '搜索',
  },
  SOURCE_CODE: {
    label: '源码',
    children: [
      {
        label: '代码仓',
        href: 'https://atomgit.com/openeuler',
        icon: OutLink,
      },
      {
        label: '软件包仓',
        href: 'https://atomgit.com/src-openeuler',
        icon: OutLink,
      },
      {
        label: 'Github镜像仓',
        href: 'https://github.com/openeuler-mirror',
        icon: OutLink,
      },
      {
        label: 'LFS文件管理',
        href: import.meta.env.VITE_SERVICE_ARTLFS_WEBSITE_URL,
      },
    ],
  },
};
