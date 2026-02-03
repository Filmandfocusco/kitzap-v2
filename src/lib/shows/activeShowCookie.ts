const ACTIVE_SHOW_COOKIE_NAME = "kitzap_active_show";
const ACTIVE_SHOW_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export const readActiveShowIdCookie = () => {
  if (typeof document === "undefined") {
    return null;
  }

  const cookie = document.cookie
    .split("; ")
    .find((item) => item.startsWith(`${ACTIVE_SHOW_COOKIE_NAME}=`));

  return cookie ? decodeURIComponent(cookie.split("=")[1]) : null;
};

export const writeActiveShowIdCookie = (value: string | null) => {
  if (typeof document === "undefined") {
    return;
  }

  if (!value) {
    document.cookie = `${ACTIVE_SHOW_COOKIE_NAME}=; path=/; max-age=0`;
    return;
  }

  document.cookie = `${ACTIVE_SHOW_COOKIE_NAME}=${encodeURIComponent(
    value,
  )}; path=/; max-age=${ACTIVE_SHOW_COOKIE_MAX_AGE_SECONDS}`;
};
