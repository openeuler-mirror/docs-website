import { getOffsetTop, isElementVisible } from './element';
import { getScroll, scrollIntoView, scrollTo } from './scroll-to';

export const refreshSelectedMenuItemPosition = (() => {
  let timer: NodeJS.Timeout;

  return () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const parent = document.querySelector<HTMLElement>('#menuScrollDom .o-scroller-container');
      const activeItem = document.querySelector<HTMLElement>('#rec-active-menu-item');
      const subMenuTitle = activeItem?.querySelector<HTMLElement>(':scope > .o-sub-menu-title') || null;
      const el = subMenuTitle || activeItem;
      const isExpandedParent = !!(parent && subMenuTitle && activeItem?.classList.contains('o-sub-menu-expanded'));
      if (parent && el) {
        const offsetTop = getOffsetTop(el, parent);
        const visible = isElementVisible(el, parent, el.offsetHeight);
        if (isExpandedParent) {
          const targetTop = (parent.clientHeight - subMenuTitle.offsetHeight) / 2 - 100;
          if (offsetTop > targetTop) {
            const { scrollTop } = getScroll(parent);
            const y = scrollTop + offsetTop - targetTop;
            scrollTo(y, { container: parent, duration: 150 });
          } else if (!visible) {
            scrollIntoView(el, parent, el.offsetHeight * 3, 150);
          }
        } else if (!visible) {
          scrollIntoView(el, parent, el.offsetHeight * 3, 150);
        }
      }
    }, 350);
  };
})();
