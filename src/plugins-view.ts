// Copyright (C) IITC-CE - GPL-3.0 with Store Exception - see LICENSE and COPYING.STORE
import browser from "webextension-polyfill";
import type { PluginsView } from "lib-iitc-manager";
import type { FrontendMessage } from "@/types/messages";

/**
 * Calls `onView` with the current plugins view and then with every change.
 * Returns a function that stops listening.
 */
export function subscribePluginsView(
  onView: (view: PluginsView) => void,
): () => void {
  let received = false;
  // Returns nothing, so that it never answers a message meant for the background
  const listener = (request: unknown) => {
    const msg = request as FrontendMessage;
    if (msg.type !== "pluginsViewChanged") return;
    received = true;
    const { plugins, categories, core } = msg;
    onView({ plugins, categories, core });
  };
  browser.runtime.onMessage.addListener(listener);
  browser.runtime
    .sendMessage({ type: "getPluginsView" })
    .then((view) => {
      // A view sent while the request was pending is newer
      if (view && !received) onView(view as PluginsView);
    })
    .catch(() => {});
  return () => browser.runtime.onMessage.removeListener(listener);
}
