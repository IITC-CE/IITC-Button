<!-- @license Copyright (C) IITC-CE - GPL-3.0 with Store Exception - see LICENSE and COPYING.STORE -->
<template>
  <div class="update-status">
    <div class="update-status__text">
      <div
        class="update-status__line"
        :class="{ 'update-status__line--error': error }"
      >
        {{ statusText }}
      </div>
      <div class="update-status__line">{{ statusDetail }}</div>
    </div>
    <!-- Hidden, not removed: the text keeps its width when an error appears -->
    <button
      class="btn-ghost-sm"
      :style="{ visibility: error && !isChecking ? 'visible' : 'hidden' }"
      @click="retry"
    >
      {{ t("updateRetry") }}
    </button>
  </div>
</template>

<script lang="ts">
import browser from "webextension-polyfill";
import type { CheckStatus, FetchError, UpdateStatus } from "lib-iitc-manager";
import { t } from "@/i18n";
import type { FrontendMessage } from "@/types/messages";

/** Why a check failed; a check that threw has no error and reads as a network error */
function errorText(error?: FetchError): string {
  if (error?.kind === "http")
    return t("serverError", String(error.status ?? ""));
  if (error?.kind === "invalid") return t("serverInvalidResponse");
  return t("serverNotAvailable");
}

export default defineComponent({
  name: "UpdateStatus",
  data() {
    return {
      status: null as UpdateStatus | null,
      // Ticks while the page is open, so that relative times stay current
      now: Date.now(),
      clock: null as ReturnType<typeof setInterval> | null,
    };
  },
  computed: {
    // The library keeps the stored result while a check runs, so the lines do not blink
    check(): CheckStatus | undefined {
      return this.status?.internal;
    },
    isChecking(): boolean {
      return !!this.check?.checking;
    },
    error(): string {
      const retry = this.check?.retry;
      return retry ? errorText(retry.error) : "";
    },
    statusText(): string {
      if (this.error) return t("updateCheckFailed", this.error);
      const lastCheck = this.check?.lastCheck;
      if (lastCheck) return t("updateLastCheck", this.timeAgo(lastCheck));
      return this.isChecking ? t("updateChecking") : "";
    },
    statusDetail(): string {
      const check = this.check;
      // Without a result the first line already says that a check runs
      if (!check?.lastCheck && !check?.retry) return "";
      if (check.checking) return t("updateChecking");
      const time = this.timeUntil(check.nextCheck);
      return t(this.error ? "updateNextAttempt" : "updateNextCheck", time);
    },
  },
  methods: {
    t: t,
    retry() {
      browser.runtime.sendMessage({ type: "forceFullUpdate" }).catch(() => {});
    },
    relativeTime(): Intl.RelativeTimeFormat {
      return new Intl.RelativeTimeFormat(browser.i18n.getUILanguage(), {
        numeric: "auto",
      });
    },
    /** Relative time of a past unix time in seconds */
    timeAgo(time: number): string {
      const diff = Math.floor(this.now / 1000 - time);
      if (diff < 60) return t("updateLastCheckJustNow");
      const rtf = this.relativeTime();
      if (diff < 3600) return rtf.format(-Math.floor(diff / 60), "minute");
      if (diff < 86400) return rtf.format(-Math.floor(diff / 3600), "hour");
      return rtf.format(-Math.floor(diff / 86400), "day");
    },
    /** Relative time of a future unix time in seconds */
    timeUntil(time: number): string {
      const diff = Math.max(Math.ceil(time - this.now / 1000), 1);
      const rtf = this.relativeTime();
      if (diff < 60) return rtf.format(diff, "second");
      const minutes = Math.ceil(diff / 60);
      if (minutes < 60) return rtf.format(minutes, "minute");
      const hours = Math.round(diff / 3600);
      if (hours < 24) return rtf.format(hours, "hour");
      return rtf.format(Math.round(diff / 86400), "day");
    },
    onMessage(request: unknown) {
      const msg = request as FrontendMessage;
      if (msg.type === "updateStatusChanged") this.status = msg.status;
    },
  },
  async mounted() {
    this.clock = setInterval(() => (this.now = Date.now()), 1000);
    browser.runtime.onMessage.addListener(this.onMessage);
    const status = (await browser.runtime.sendMessage({
      type: "getUpdateStatus",
    })) as UpdateStatus | undefined;
    // A status sent while the request was pending is newer
    if (status && !this.status) this.status = status;
  },
  beforeUnmount() {
    browser.runtime.onMessage.removeListener(this.onMessage);
    if (this.clock) clearInterval(this.clock);
  },
});
</script>

<style scoped>
.update-status {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
}

.update-status__text {
  flex: 1;
  min-width: 0;
}

.update-status__line {
  font-size: 12.5px;
  line-height: 18px;
  min-height: 18px;
  color: var(--on-surface-variant);
}

.update-status__line--error {
  color: var(--state-error);
}
</style>
