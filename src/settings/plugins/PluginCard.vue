<!-- @license Copyright (C) IITC-CE - GPL-3.0 with Store Exception - see LICENSE and COPYING.STORE -->
<template>
  <div class="plugin-card" :class="plugin.status" :data-uid="plugin.uid">
    <PluginInfo :meta="plugin" variant="card">
      <template #header-end>
        <button
          class="plugin-card__switch"
          type="button"
          role="switch"
          :aria-checked="isOn"
          :aria-label="plugin.name"
          :disabled="isCore"
          @click="$emit('toggle', plugin)"
        >
          <Switch :checked="isOn" :disabled="isCore"></Switch>
        </button>
      </template>
    </PluginInfo>

    <div class="plugin-card__footer" v-if="badge || hasActions">
      <span
        v-if="badge"
        class="plugin-card__badge"
        :class="`plugin-card__badge--${badge}`"
        >{{
          badge === "override" ? t("pluginOverrideBadge") : t("pluginUserBadge")
        }}</span
      >
      <div class="plugin-card__actions">
        <a
          v-if="homepageURL"
          class="plugin-card__action"
          :href="homepageURL"
          target="_blank"
          rel="noopener noreferrer"
          :title="t('pluginOpenHomepage')"
        >
          <i class="material-icons">home</i>
        </a>
        <a
          v-if="issueTracker"
          class="plugin-card__action"
          :href="issueTracker"
          target="_blank"
          rel="noopener noreferrer"
          :title="t('pluginOpenIssues')"
        >
          <i class="material-icons">bug_report</i>
        </a>
        <button
          v-if="plugin.user"
          class="plugin-card__action"
          type="button"
          :title="t('pluginSave')"
          @click="save"
        >
          <i class="material-icons">save</i>
        </button>
        <button
          v-if="badge"
          class="plugin-card__action plugin-card__action--danger"
          type="button"
          :title="
            plugin.override ? t('pluginRemoveOverride') : t('pluginDelete')
          "
          @click="$emit('remove', plugin)"
        >
          <i class="material-icons">delete</i>
        </button>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { type PropType } from "vue";
import type { Plugin } from "lib-iitc-manager";
import { t } from "@/i18n";
import { savePluginFile } from "@/plugin-file";
import PluginInfo from "@/components/PluginInfo.vue";
import Switch from "@/components/Switch.vue";

// The links come from the script's metadata, so only http(s) reaches href
function webURL(value: unknown): string {
  return typeof value === "string" && /^https?:\/\//i.test(value) ? value : "";
}

export default defineComponent({
  name: "PluginCard",
  components: { PluginInfo, Switch },
  props: {
    plugin: {
      type: Object as PropType<Plugin>,
      required: true as const,
    },
  },
  emits: ["toggle", "remove"],
  computed: {
    // IITC core has no status and cannot be turned off
    isCore(): boolean {
      return !this.plugin.status;
    },
    isOn(): boolean {
      return this.isCore || this.plugin.status === "on";
    },
    badge(): "override" | "user" | null {
      if (this.plugin.override) return "override";
      if (this.plugin.user) return "user";
      return null;
    },
    homepageURL(): string {
      return webURL(this.plugin.homepageURL ?? this.plugin.homepage);
    },
    issueTracker(): string {
      return webURL(this.plugin.issueTracker);
    },
    hasActions(): boolean {
      return Boolean(this.homepageURL || this.issueTracker || this.badge);
    },
  },
  methods: {
    t: t,
    save() {
      savePluginFile(this.plugin);
    },
  },
});
</script>

<style scoped>
.plugin-card {
  display: flex;
  flex-direction: column;
  padding: 14px 16px;
  background: var(--surface-container);
  border: 1px solid var(--outline);
  border-radius: 14px;
  --plugin-info-name-size: 14px;
}
.plugin-card__switch {
  display: inline-flex;
  align-self: flex-start;
  padding: 6px 0 6px 8px;
  border: 0;
  background: transparent;
  cursor: pointer;
}
.plugin-card__switch:disabled {
  cursor: default;
}
.plugin-card__footer {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-top: 10px;
  margin-top: auto;
}
.plugin-card__badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font-size: 12px;
  font-weight: 600;
  color: var(--on-surface-variant);
}
.plugin-card__badge::before {
  content: "";
  flex-shrink: 0;
  width: 9px;
  height: 9px;
  border-radius: 50%;
}
.plugin-card__badge--user::before {
  background: var(--badge-user);
}
.plugin-card__badge--override::before {
  background: var(--state-warning);
}
.plugin-card__actions {
  display: flex;
  gap: 2px;
  margin-left: auto;
}
.plugin-card__action {
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--on-surface-variant);
  text-decoration: none;
  cursor: pointer;
}
.plugin-card__action:hover {
  background: var(--state-hover);
  color: var(--on-surface);
}
.plugin-card__action .material-icons {
  font-size: 18px;
}
.plugin-card__action--danger:hover {
  color: var(--state-error);
}
</style>
