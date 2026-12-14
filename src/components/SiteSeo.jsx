import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { renderSeoTags } from '../config/siteSeo';

export default function SiteSeo() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    const template = document.createElement('template');
    template.innerHTML = renderSeoTags(pathname);
    document.head.querySelectorAll('[data-site-seo]').forEach(tag => tag.remove());
    document.head.append(template.content);
  }, [pathname]);
  return null;
}
