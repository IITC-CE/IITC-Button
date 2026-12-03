// Copyright (C) IITC-CE - GPL-3.0 with Store Exception - see LICENSE and COPYING.STORE
import browser from "webextension-polyfill";
import { sanitizeFileName } from "lib-iitc-manager";
import type { Plugin } from "lib-iitc-manager";
import { uuidv4 } from "@/uuid";

function saveJS(data: string, fileName: string): void {
  const a = document.createElement("a");
  const url = window.URL.createObjectURL(
    new Blob([data], { type: "application/x-javascript" }),
  );
  a.style.display = "none";
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

export async function savePluginFile(plugin: Plugin): Promise<void> {
  const code = plugin.code ?? "";
  const filename =
    plugin.filename || `${sanitizeFileName(plugin.name ?? "")}.user.js`;

  // Safari navigates to blob: URLs from the popup instead of saving them,
  // so hand the payload off to a full extension page that can save it
  if (import.meta.env.BROWSER === "safari") {
    const key = `pluginDownload_${uuidv4()}`;
    await browser.storage.local.set({ [key]: { code, filename } });
    await browser.tabs.create({
      url: browser.runtime.getURL(`/plugin-download.html?key=${key}`),
    });
    return;
  }

  saveJS(code, filename);
}
