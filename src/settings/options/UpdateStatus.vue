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
import type { CheckStatus, UpdateStatus } from "lib-iitc-manager";
import { t } from "@/i18n";
import { managerErrorText } from "@/manager-errors";
import { subscribeUpdateStatus } from "@/update-status";
import { timeAgo, timeUntil } from "@/relative-time";

export default defineComponent({
  name: "UpdateStatus",
  data() {
    return {
      status: null as UpdateStatus | null,
      // Ticks while the page is open, so that relative times stay current
      now: Date.now(),
      clock: null as ReturnType<typeof setInterval> | null,
      unsubscribe: null as (() => void) | null,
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
      return retry ? managerErrorText(retry.error) : "";
    },
    statusText(): string {
      if (this.error) return t("updateCheckFailed", this.error);
      const lastCheck = this.check?.lastCheck;
      if (lastCheck) return t("updateLastCheck", timeAgo(lastCheck, this.now));
      return this.isChecking ? t("updateChecking") : "";
    },
    statusDetail(): string {
      const check = this.check;
      // Without a result the first line already says that a check runs
      if (!check?.lastCheck && !check?.retry) return "";
      if (check.checking) return t("updateChecking");
      const time = timeUntil(check.nextCheck, this.now);
      return t(this.error ? "updateNextAttempt" : "updateNextCheck", time);
    },
  },
  methods: {
    t: t,
    retry() {
      browser.runtime.sendMessage({ type: "forceFullUpdate" }).catch(() => {});
    },
  },
  mounted() {
    this.clock = setInterval(() => (this.now = Date.now()), 1000);
    this.unsubscribe = subscribeUpdateStatus(
      (status) => (this.status = status),
    );
  },
  beforeUnmount() {
    this.unsubscribe?.();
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
