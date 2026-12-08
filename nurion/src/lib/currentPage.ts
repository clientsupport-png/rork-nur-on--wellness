/** Whether a menu link leads to the page being read. A service or a journal note belongs to its index. */
export function isCurrentPage(href: string): boolean {
  const pathname = window.location.pathname.replace(/\/+$/, "") || "/";
  return href === pathname || ((href === "/services" || href === "/blogs") && pathname.startsWith(`${href}/`));
}

/** Keep same-page menu links on the site's smooth-scroll path. */
export function localAnchor(href: string): string | undefined {
  const cut = href.indexOf("#");
  if (cut === -1) return;
  if (cut === 0 || href.slice(0, cut) === window.location.pathname.replace(/\/+$/, "")) return href.slice(cut);
}
