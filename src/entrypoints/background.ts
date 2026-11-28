// Copyright (C) IITC-CE - GPL-3.0 with Store Exception - see LICENSE and COPYING.STORE
import { Manager, GM_API_UID } from "lib-iitc-manager";
import type { StorageAPI } from "lib-iitc-manager";
import browser from "webextension-polyfill";
import type WebExt from "webextension-polyfill";
import { IS_SCRIPTING_API, IS_USERSCRIPTS_API } from "@/userscripts/env";
import {
  onUpdatedListener,
  onRemovedListener,
  onRequestOpenIntel,
  onToggleIITC,
} from "@/background/intel";
import { openUserJsWithoutInterception } from "@/background/requests";
import {
  is_iitc_enabled,
  is_userscripts_api_available,
} from "@/userscripts/utils";
import {
  inject_plugin_via_content_scripts,
  manage_userscripts_api,
} from "@/background/injector";
import { xmlHttpRequestFallbackHandler } from "@/background/xhr-fallback";
import type { BackgroundMessage } from "@/types/messages";

export default defineBackground(() => {
  let updateChecking = false;
  let pluginDownloads = 0;
  const isProgressbarActive = () => updateChecking || pluginDownloads > 0;
  const sendProgressbarState = () => {
    browser.runtime
      .sendMessage({ type: "showProgressbar", value: isProgressbarActive() })
      .catch(() => {}); // If popup is closed, message goes nowhere and an error occurs. Ignore.
  };

  const manager = new Manager({
    storage: browser.storage.local as unknown as StorageAPI,
    onUpdateStatusChanged: (status) => {
      updateChecking = status.internal.checking || status.external.checking;
      sendProgressbarState();
      browser.runtime
        .sendMessage({ type: "updateStatusChanged", status })
        .catch(() => {}); // If no page is open, message goes nowhere and an error occurs. Ignore.
    },
    onPluginsViewChanged: ({ plugins, categories, core }) => {
      browser.runtime
        .sendMessage({ type: "pluginsViewChanged", plugins, categories, core })
        .then()
        .catch(() => {});
    },
    injectPlugin: async (plugin) => {
      if (IS_USERSCRIPTS_API) return;

      const iitc_status = await is_iitc_enabled();
      if (iitc_status === false) return;

      await inject_plugin_via_content_scripts(plugin);
    },
    onPluginEvent: async (data) => {
      if (!IS_USERSCRIPTS_API) return;
      await manage_userscripts_api(data);
    },
    gmApi: {
      bridgeAdapterCode: `
      window.__iitc_gm_bridge__ = {
        send(data) {
          document.dispatchEvent(new CustomEvent('bridgeRequest', { detail: data }));
        },
        onResponse(cb) {
          addEventListener('bridgeResponse', function(e) { cb(e.detail); });
        }
      };
    `,
    },
    sourceUrlPrefix: browser.runtime.getURL("/"),
    isDaemon: true,
  });

  manager.run().catch((error) => {
    console.error("IITC Button: manager startup failed", error);
  });

  if (IS_SCRIPTING_API) {
    const { onUpdated, onRemoved } = browser.tabs;
    onUpdated.addListener((tabId, status, tab) =>
      onUpdatedListener(tabId, status, tab, manager),
    );
    onRemoved.addListener(onRemovedListener);
  }

  browser.runtime.onMessage.addListener(
    async (request: unknown, sender: WebExt.Runtime.MessageSender) => {
      const msg = request as BackgroundMessage;
      // A cold-started background can receive a message before the Manager has
      // loaded channel/networkHost from storage - wait so handlers never read defaults.
      await manager.ready;
      switch (msg.type) {
        case "requestOpenIntel":
          await onRequestOpenIntel();
          break;
        case "toggleIITC":
          await onToggleIITC(msg.value);
          if (msg.value === true) {
            await initUserscriptsApi();
          }
          break;
        case "popupWasOpened":
          await initUserscriptsApi();
          break;
        case "XHRFallbackRequest":
          await xmlHttpRequestFallbackHandler(msg.value, sender);
          break;
        case "getPluginsView":
          return await manager.getPluginsView();
        case "getProgressbarState":
          return isProgressbarActive();
        case "getUpdateStatus":
          return await manager.getUpdateStatus();
        case "managePlugin":
          if (msg.action !== "on") {
            await manager.managePlugin(msg.uid, msg.action);
            break;
          }
          // Enabling may download the plugin code
          pluginDownloads++;
          sendProgressbarState();
          try {
            await manager.managePlugin(msg.uid, msg.action);
          } finally {
            pluginDownloads--;
            sendProgressbarState();
          }
          break;
        case "setChannel":
          await manager.setChannel(msg.value);
          break;
        case "safeUpdate":
          await manager.checkUpdates(false);
          break;
        case "forceFullUpdate":
          await manager.checkUpdates(true);
          break;
        case "addUserScripts":
          // TODO: The onMessage method should be able to return a value, but does not do so because of a bug.
          //  More info: https://github.com/mozilla/webextension-polyfill/issues/172
          browser.runtime
            .sendMessage({
              type: "resolveAddUserScripts",
              id: msg.id,
              scripts: await manager.addUserScripts(msg.scripts),
            })
            .then()
            .catch(() => {}); // If tab is closed, message goes nowhere and an error occurs. Ignore.
          break;
        case "getPluginInfo":
          browser.runtime
            .sendMessage({
              type: "resolveGetPluginInfo",
              info: await manager.getPluginInfo(msg.uid),
            })
            .then()
            .catch(() => {}); // If tab is closed, message goes nowhere and an error occurs. Ignore.
          break;
        case "getBackupData":
          browser.runtime
            .sendMessage({
              type: "resolveGetBackupData",
              data: await manager.getBackupData(msg.params),
            })
            .then()
            .catch(() => {}); // If tab is closed, message goes nowhere and an error occurs. Ignore.
          break;
        case "setBackupData":
          browser.runtime
            .sendMessage({
              type: "resolveSetBackupData",
              data: await manager.setBackupData(msg.params, msg.backup_data),
            })
            .then()
            .catch(() => {}); // If tab is closed, message goes nowhere and an error occurs. Ignore.
          break;
        case "checkUserScriptsApiAvailable":
          browser.runtime
            .sendMessage({
              type: "resolveCheckUserScriptsApiAvailable",
              data: is_userscripts_api_available(),
            })
            .then()
            .catch(() => {}); // If tab is closed, message goes nowhere and an error occurs. Ignore.
          break;
        case "getChannel":
          return manager.channel;
        case "getUpdateCheckInterval":
          return await manager.getUpdateCheckInterval(msg.channel);
        case "getNetworkHost":
          return manager.networkHost;
        case "setCustomChannelUrl":
          await manager.setCustomChannelUrl(msg.value);
          break;
        case "openUserJsWithoutInterception":
          if (sender.tab?.id !== undefined) {
            await openUserJsWithoutInterception(sender.tab.id, msg.url);
          }
          break;
        case "setUpdateCheckInterval":
          await manager.setUpdateCheckInterval(msg.interval, msg.channel);
          await createCheckUpdateAlarm(true);
          break;
      }
    },
  );

  async function initUserscriptsApi() {
    if (!IS_USERSCRIPTS_API) return;

    let scripts: WebExt.UserScripts.RegisteredUserScript[] = [];
    try {
      scripts = await browser.userScripts.getScripts();
      // eslint-disable-next-line no-empty
    } catch {}

    const is_gm_api_plugin_exist = scripts.some(
      (script) => script.id === GM_API_UID,
    );
    if (is_gm_api_plugin_exist) return;

    if (is_userscripts_api_available()) {
      try {
        browser.userScripts.configureWorld({
          csp: "script-src 'self' 'unsafe-inline'",
          messaging: true,
        });
        // eslint-disable-next-line no-empty
      } catch {}
    }

    const plugins_event = {
      event: "add" as const,
      plugins: await manager.getEnabledPlugins(),
    };
    await manage_userscripts_api(plugins_event);
  }

  async function createCheckUpdateAlarm(need_to_update = false) {
    const alarm_name = "check-update-alarm";
    if (!need_to_update) {
      const alarm = await browser.alarms.get(alarm_name);
      if (alarm) {
        return;
      }
    }

    const channel_interval = await manager.getUpdateCheckInterval();
    const external_interval = await manager.getUpdateCheckInterval("external");

    let interval_seconds = Math.min(channel_interval, external_interval);
    if (interval_seconds < 30) {
      interval_seconds = 30;
    }
    await browser.alarms.create(alarm_name, {
      periodInMinutes: interval_seconds / 60,
    });
  }

  browser.alarms.onAlarm.addListener(async () => {
    await manager.checkUpdates(false);
  });

  browser.runtime.onInstalled.addListener((details) => {
    if (details.reason !== "update") return;
    console.log(
      "Extension updated, scheduling force update check in 10 seconds",
    );
    setTimeout(() => {
      console.log("Running force update after extension update");
      manager.checkUpdates(true).then();
    }, 10_000);
  });

  self.addEventListener("activate", () => {
    initUserscriptsApi().then();
  });

  createCheckUpdateAlarm().then();
});
