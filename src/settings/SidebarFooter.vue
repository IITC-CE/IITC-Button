<!-- @license Copyright (C) IITC-CE - GPL-3.0 with Store Exception - see LICENSE and COPYING.STORE -->
<template>
  <div class="sidebar-footer">
    <div class="sidebar-footer__version">
      <span class="sidebar-footer__version-name">IITC-Button</span>
      <span class="sidebar-footer__version-num">v{{ version }}</span>
    </div>

    <div class="sidebar-footer__links">
      <a
        v-for="link in links"
        :key="link.label"
        class="sidebar-footer__link"
        :href="link.href"
        :title="link.title"
        target="_blank"
        rel="noopener"
      >
        <i class="material-icons sidebar-footer__link-icon">{{ link.icon }}</i>
        <span>{{ link.label }}</span>
      </a>
    </div>
  </div>
</template>

<script lang="ts">
import browser from "webextension-polyfill";
import { t } from "@/i18n";

export default defineComponent({
  name: "SidebarFooter",
  data() {
    return {
      version: browser.runtime.getManifest().version,
    };
  },
  computed: {
    links() {
      return [
        {
          label: "iitc.app",
          title: "iitc.app",
          href: "https://iitc.app",
          icon: "public",
        },
        {
          label: "IITC-CE",
          title: "github.com/IITC-CE/ingress-intel-total-conversion",
          href: "https://github.com/IITC-CE/ingress-intel-total-conversion",
          icon: "code",
        },
        {
          label: t("donate"),
          title: t("donate"),
          href: "https://iitc.app/donate",
          icon: "favorite",
        },
        {
          label: "IITC-Button",
          title: "github.com/IITC-CE/IITC-Button",
          href: "https://github.com/IITC-CE/IITC-Button",
          icon: "code",
        },
      ];
    },
  },
});
</script>

<style scoped>
.sidebar-footer__version {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  margin-bottom: 8px;
  border-radius: 10px;
  background: var(--sidebar-hover);
}

.sidebar-footer__version-name {
  font-size: 12px;
  font-weight: 600;
  color: var(--sidebar-on-surface);
}

.sidebar-footer__version-num {
  font-size: 11.5px;
  font-family: var(--font-mono);
  color: var(--sidebar-on-surface-variant);
}

.sidebar-footer__links {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.sidebar-footer__link {
  padding: 8px 10px;
  border-radius: 8px;
  background: transparent;
  color: var(--sidebar-on-surface-variant);
  font-size: 11.5px;
  font-weight: 600;
  border: 1px solid var(--sidebar-outline);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: pointer;
  text-decoration: none;
  min-width: 0;
}

.sidebar-footer__link span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sidebar-footer__link:hover {
  background: var(--sidebar-hover);
  color: var(--sidebar-on-surface);
}

.sidebar-footer__link-icon {
  font-size: 15px;
  flex-shrink: 0;
}
</style>
