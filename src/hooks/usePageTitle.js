/**
 * 根据页面设置浏览器标签标题。
 * @param {string} title 页面标题，不传时只显示全站名称
 */
import { useEffect } from 'react';
import { APP_NAME } from '../utils/constants';

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME;
  }, [title]);
}
