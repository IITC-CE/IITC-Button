<!-- @license Copyright (C) IITC-CE - GPL-3.0 with Store Exception - see LICENSE and COPYING.STORE -->
<template>
  <aside class="sidebar">
    <div class="brand">
      <img
        class="brand__logo"
        src="/assets/images/IITC-black-horizontally.svg"
        alt="IITC"
      />
    </div>

    <nav class="nav">
      <div class="nav__group" v-for="group in groups" :key="group.label">
        <div class="nav__group-label">{{ group.label }}</div>
        <div
          v-for="item in group.items"
          :id="item.id"
          :key="item.id"
          class="nav__item"
          :class="{ active: tab === item.id }"
          @click="$emit('setTab', item.id)"
        >
          <i class="material-icons nav__icon">{{ item.icon }}</i>
          <span class="nav__label">{{ item.label }}</span>
        </div>
      </div>
    </nav>

    <div class="sidebar__spacer"></div>

    <SidebarFooter class="sidebar__footer" />
  </aside>
</template>

<script lang="ts">
import { t } from "@/i18n";
import SidebarFooter from "./SidebarFooter.vue";

export default defineComponent({
  name: "Sidebar",
  components: { SidebarFooter },
  props: {
    tab: String,
  },
  emits: ["setTab"],
  computed: {
    groups() {
      return [
        {
          label: t("sidebarPlugins"),
          items: [
            { id: "add", label: t("addExternalPlugin"), icon: "add" },
            { id: "plugins", label: t("pluginList"), icon: "extension" },
          ],
        },
        {
          label: t("sidebarExtension"),
          items: [
            { id: "options", label: t("settings"), icon: "settings" },
            { id: "backup", label: t("backup"), icon: "save" },
            { id: "debug", label: t("debug"), icon: "bug_report" },
          ],
        },
      ];
    },
  },
  methods: {
    t: t,
  },
});
</script>

<style scoped>
.sidebar {
  width: 248px;
  flex-shrink: 0;
  background: var(--sidebar-surface);
  color: var(--sidebar-on-surface-variant);
  border-right: 1px solid var(--sidebar-outline);
  padding: 0 12px 16px;
  display: flex;
  flex-direction: column;
}

.brand {
  padding: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.brand__logo {
  height: 64px;
  width: auto;
  display: block;
}

.nav__group + .nav__group {
  margin-top: 16px;
}

.nav__group-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--sidebar-on-surface-variant);
  padding: 0 14px 8px;
}

.nav__item {
  padding: 10px 14px;
  border-radius: 10px;
  font-size: 13.5px;
  font-weight: 500;
  color: var(--sidebar-on-surface-variant);
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  margin-bottom: 2px;
}

.nav__item:hover {
  background: var(--sidebar-hover);
}

.nav__item.active {
  background: var(--sidebar-surface-container);
  color: var(--sidebar-on-surface);
}

.nav__icon {
  font-size: 19px;
  color: var(--sidebar-on-surface-variant);
  flex-shrink: 0;
}

.nav__item.active .nav__icon {
  color: var(--sidebar-accent);
}

.sidebar__spacer {
  flex: 1;
  min-height: 24px;
}

@media (max-width: 900px) {
  .sidebar {
    width: 100%;
    box-sizing: border-box;
    border-right: 0;
    border-bottom: 1px solid var(--sidebar-outline);
    padding-top: 16px;
  }

  .brand,
  .sidebar__spacer,
  .sidebar__footer {
    display: none;
  }
}
</style>
