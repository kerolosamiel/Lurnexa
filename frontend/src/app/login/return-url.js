export function safeReturnUrl(value) {
  if (!value?.startsWith("/") || /[\\\u0000-\u0020\u007f]/.test(value))
    return "/";

  const base = "http://localhost";
  const target = URL.parse(value, base);
  if (
    !target ||
    value.startsWith("//") ||
    target.origin !== base ||
    target.pathname.startsWith("//") ||
    /%(?:25)*(?:2f|5c|0[0-9a-f]|1[0-9a-f]|7f)/i.test(target.pathname)
  ) {
    return "/";
  }

  return `${target.pathname}${target.search}${target.hash}`;
}
