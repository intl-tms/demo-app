// Where the sign-in page sends an Editor afterwards: Storybook's sign-in
// pop-up, when it sent them there. Only a path on this website, never another
// site, or the login for Editors becomes a way to send them anywhere.

const BASE = 'http://return.invalid';

/**
 * The path to return to, or nothing. A browser drops tabs and line breaks from
 * an address and reads a backslash as a slash, so "/\t/evil.example" is
 * "//evil.example" to it: any of them, or any space or control character,
 * refuses the address outright, and what is left must stay on this website.
 * The path is checked again after the URL parser has resolved "." and ".."
 * segments: "/.//evil.example" resolves to "//evil.example", which a browser
 * reads as another site.
 */
export function safeReturn(returnTo: string | undefined): string | undefined {
  if (returnTo === undefined || !returnTo.startsWith('/') || returnTo.startsWith('//')) return undefined;
  if (/[\u0000- \u007f\\]/.test(returnTo)) return undefined;
  const url = new URL(returnTo, BASE);
  if (url.origin !== BASE || url.pathname.startsWith('//')) return undefined;
  return `${url.pathname}${url.search}${url.hash}`;
}
