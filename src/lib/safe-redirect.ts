// Where to send the user after they log in, taken from `?next=`. Anyone can
// craft a login link, so only paths on this site are allowed: "/posts/new" is
// fine, while "https://evil.com" and "//evil.com" (which browsers treat as
// another site) fall back to the home page.
export function safeRedirectPath(value: string | null | undefined) {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.startsWith("/\\")
  ) {
    return "/";
  }
  return value;
}
