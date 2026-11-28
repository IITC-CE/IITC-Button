// Copyright (C) IITC-CE - GPL-3.0 with Store Exception - see LICENSE and COPYING.STORE
import browser from "webextension-polyfill";
import type { UpdateStatus } from "lib-iitc-manager";
import type { FrontendMessage } from "@/types/messages";

/**
 * Calls `onStatus` with the current update status and then with every change.
 * Returns a function that stops listening.
 */
export function subscribeUpdateStatus(
  onStatus: (status: UpdateStatus) => void,
): () => void {
  let received = false;
  // Returns nothing, so that it never answers a message meant for the background
  const listener = (request: unknown) => {
    const msg = request as FrontendMessage;
    if (msg.type !== "updateStatusChanged") return;
    received = true;
    onStatus(msg.status);
  };
  browser.runtime.onMessage.addListener(listener);
  browser.runtime
    .sendMessage({ type: "getUpdateStatus" })
    .then((status) => {
      // A status sent while the request was pending is newer
      if (status && !received) onStatus(status as UpdateStatus);
    })
    .catch(() => {});
  return () => browser.runtime.onMessage.removeListener(listener);
}
