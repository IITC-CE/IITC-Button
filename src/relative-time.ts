// Copyright (C) IITC-CE - GPL-3.0 with Store Exception - see LICENSE and COPYING.STORE
import browser from "webextension-polyfill";
import { t } from "@/i18n";

const rtf = new Intl.RelativeTimeFormat(browser.i18n.getUILanguage(), {
  numeric: "auto",
});

/** Relative time of a past unix time in seconds, as seen at `now` in milliseconds */
export function timeAgo(time: number, now: number): string {
  const diff = Math.floor(now / 1000 - time);
  if (diff < 60) return t("updateLastCheckJustNow");
  if (diff < 3600) return rtf.format(-Math.floor(diff / 60), "minute");
  if (diff < 86400) return rtf.format(-Math.floor(diff / 3600), "hour");
  return rtf.format(-Math.floor(diff / 86400), "day");
}

/** Relative time of a future unix time in seconds, as seen at `now` in milliseconds */
export function timeUntil(time: number, now: number): string {
  const diff = Math.max(Math.ceil(time - now / 1000), 1);
  if (diff < 60) return rtf.format(diff, "second");
  const minutes = Math.ceil(diff / 60);
  if (minutes < 60) return rtf.format(minutes, "minute");
  const hours = Math.round(diff / 3600);
  if (hours < 24) return rtf.format(hours, "hour");
  return rtf.format(Math.round(diff / 86400), "day");
}
