<!-- @license Copyright (C) IITC-CE - GPL-3.0 with Store Exception - see LICENSE and COPYING.STORE -->
<template>
  <div v-if="error" class="channel-banner">
    <div class="channel-banner__text">
      <div>{{ t("channelCheckFailed", error) }}</div>
      <div class="channel-banner__detail">{{ detail }}</div>
    </div>
    <button class="channel-banner__retry" :disabled="busy" @click="retry">
      {{ t("updateRetry") }}
    </button>
  </div>
</template>

<script lang="ts">
import browser from "webextension-polyfill";
import type { UpdateStatus } from "lib-iitc-manager";
import { t } from "@/i18n";
import { managerErrorText } from "@/manager-errors";
import { subscribeUpdateStatus } from "@/update-status";
import { timeUntil } from "@/relative-time";

// A failed check can end within milliseconds - keep the click visible
const MIN_RETRY_FEEDBACK_MS = 500;

export default defineComponent({
  name: "ChannelBanner",
  data() {
    return {
      status: null as UpdateStatus | null,
      retrying: false,
      // Ticks while the popup is open, so that the next attempt time stays current
      now: Date.now(),
      clock: null as ReturnType<typeof setInterval> | null,
      unsubscribe: null as (() => void) | null,
    };
  },
  computed: {
    // Set until a check of the current channel succeeds
    error(): string {
      const retry = this.status?.internal.retry;
      return retry ? managerErrorText(retry.error) : "";
    },
    busy(): boolean {
      return this.retrying || !!this.status?.internal.checking;
    },
    detail(): string {
      if (this.busy) return t("updateChecking");
      const nextCheck = this.status?.internal.nextCheck;
      return nextCheck
        ? t("updateNextAttempt", timeUntil(nextCheck, this.now))
        : "";
    },
  },
  methods: {
    t: t,
    async retry() {
      this.retrying = true;
      // The banner shows the result through the update status
      await Promise.all([
        browser.runtime
          .sendMessage({ type: "forceFullUpdate" })
          .catch(() => {}),
        new Promise((resolve) => setTimeout(resolve, MIN_RETRY_FEEDBACK_MS)),
      ]);
      this.retrying = false;
    },
  },
  mounted() {
    this.clock = setInterval(() => (this.now = Date.now()), 1000);
    this.unsubscribe = subscribeUpdateStatus((status) => {
      this.status = status;
    });
  },
  beforeUnmount() {
    this.unsubscribe?.();
    if (this.clock) clearInterval(this.clock);
  },
});
</script>

<style scoped>
.channel-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  /* With the toolbar's bottom padding and the tags' top padding, 10px on both sides */
  margin: 6px 12px 4px;
  padding: 8px 8px 8px 12px;
  border-radius: 10px;
  background: var(--state-error);
  color: var(--sidebar-on-surface);
}

.channel-banner__text {
  flex: 1;
  min-width: 0;
  font-size: 12.5px;
  line-height: 17px;
}

.channel-banner__detail {
  opacity: 0.8;
}

.channel-banner__retry {
  flex-shrink: 0;
  height: 28px;
  padding: 0 12px;
  border: 0;
  border-radius: 8px;
  background: oklch(100% 0 0 / 0.2);
  color: inherit;
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.15s ease;
}

.channel-banner__retry:hover {
  background: oklch(100% 0 0 / 0.3);
}

.channel-banner__retry:disabled {
  opacity: 0.5;
  cursor: default;
}
</style>
