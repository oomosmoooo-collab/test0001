// แทน next/link ในโหมดทดลอง: เปลี่ยนเส้นทางเป็น #hash
import type { AnchorHTMLAttributes } from 'react';

export default function Link({ href, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const to = href === '/' ? '#' : '#' + href.replace(/^\//, '');
  return (
    <a
      {...rest}
      href={to}
      onClick={(e) => {
        e.preventDefault();
        if (to === '#') history.replaceState(null, '', location.pathname + location.search);
        else location.hash = to;
        window.dispatchEvent(new HashChangeEvent('hashchange'));
      }}
    />
  );
}
