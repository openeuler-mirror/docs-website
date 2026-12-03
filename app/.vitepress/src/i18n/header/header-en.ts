import { markRaw } from 'vue';

import IconOutLink from '~icons/app/icon-out-link.svg';

const OutLink = markRaw(IconOutLink);

// Header texts (en)
// （nav 菜单数据已改为官网共享 JSON：官网 gen-nav.cjs → public/nav/*.json，
//   本仓 scripts/fetch-nav-json.js 构建期固化 + useNavData 运行时刷新）
export default {
  USER_CENTER: 'User Center',
  MESSAGE_CENTER: 'Message Center',
  LOGOUT: 'Logout',
  CODE: 'Code',
  QUICKLINK: 'Quick Link',
  SEARCH: {
    BROWSEHISTORY: 'Recent',
    CLEAN: 'Clean up',
    TOPSEARCH: 'Popular',
    CHANGE: 'Change',
    ONESTEP: 'Quick Navigation',
    SUGGEST: 'Suggestions',
    NO_DATA: 'No data',
    PLEACHOLDER: 'Please enter...',
    PLEACHOLDER_EXTEND: 'Press Enter to start, or refine your search with more info',
    PLEACHOLDER_IMAGE: 'Search by text or upload image of any error',
    UPLOAD_TOOLTIP: 'JPG, PNG, JPEG supported (max 10 MB)',
    UPLOAD_FAILED: 'Upload failed. Check connection and try again.',
    TEXT: 'Search',
  },
  SOURCE_CODE: {
    label: 'Code',
    children: [
      {
        label: 'Code Sources',
        href: 'https://atomgit.com/openeuler',
        icon: OutLink,
      },
      {
        label: 'Package Sources',
        href: 'https://atomgit.com/src-openeuler',
        icon: OutLink,
      },
      {
        label: 'GitHub Mirror',
        href: 'https://github.com/openeuler-mirror',
        icon: OutLink,
      },
    ],
  },
};
