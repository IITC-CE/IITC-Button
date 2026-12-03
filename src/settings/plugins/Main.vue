<!-- @license Copyright (C) IITC-CE - GPL-3.0 with Store Exception - see LICENSE and COPYING.STORE -->
<template>
  <div class="page plugins-page" :class="`layout-${layout}`">
    <header class="page-header">
      <div class="page-header-inner">
        <div>
          <div class="page-crumbs">{{ t("sidebarPlugins") }}</div>
          <h1 class="page-title">{{ t("pluginList") }}</h1>
        </div>
        <div class="page-actions layout">
          <button
            v-for="option in layoutOptions"
            :key="option.layout"
            type="button"
            class="layout__btn"
            :class="{ active: layout === option.layout }"
            :aria-pressed="layout === option.layout"
            :title="option.title"
            :aria-label="option.title"
            @click="setLayout(option.layout)"
          >
            <i class="material-icons">{{ option.icon }}</i>
          </button>
        </div>
      </div>
    </header>
    <div class="page-scroll">
      <div class="page-inner">
        <div class="filters">
          <SearchBar v-model="search_query"></SearchBar>
          <!-- v-show keeps Tags mounted so the selected tag survives a search -->
          <Tags
            v-show="!search_query"
            class="filters__tags"
            :categories="categories"
            :all_plugins="plugins"
          ></Tags>
        </div>

        <template v-if="showSections">
          <section v-if="enabledPlugins.length">
            <div class="block-head">
              <div class="block-title">
                {{ t("pluginListEnabledPlugins") }}
              </div>
            </div>
            <div class="grid">
              <PluginCard
                v-for="plugin in enabledPlugins"
                :key="plugin.uid"
                :plugin="plugin"
                @toggle="togglePlugin"
                @remove="removePlugin"
              ></PluginCard>
            </div>
          </section>
          <section>
            <div class="block-head">
              <div class="block-title">{{ t("pluginListAllPlugins") }}</div>
            </div>
            <div class="grid">
              <PluginCard
                v-for="plugin in listedPlugins"
                :key="plugin.uid"
                :plugin="plugin"
                @toggle="togglePlugin"
                @remove="removePlugin"
              ></PluginCard>
            </div>
            <NoData v-if="!listedPlugins.length"></NoData>
          </section>
        </template>
        <section v-else>
          <div class="grid">
            <PluginCard
              v-for="plugin in listedPlugins"
              :key="plugin.uid"
              :plugin="plugin"
              @toggle="togglePlugin"
              @remove="removePlugin"
            ></PluginCard>
          </div>
          <NoData v-if="!listedPlugins.length"></NoData>
        </section>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { toRaw } from "vue";
import browser from "webextension-polyfill";
import type {
  CategoryViewDict,
  ManagePluginResult,
  Plugin,
  PluginDict,
} from "lib-iitc-manager";
import { t } from "@/i18n";
import { mixin } from "@/popup/components/mixins";
import { emitter } from "@/popup/eventBus";
import { searchPlugins } from "@/popup/search";
import { managerErrorText } from "@/manager-errors";
import { subscribePluginsView } from "@/plugins-view";
import SearchBar from "@/popup/components/SectionMainMenu/SearchBar.vue";
import Tags from "@/popup/components/SectionMainMenu/Tags/Tags.vue";
import NoData from "@/popup/components/SectionMainMenu/PluginList/NoData.vue";
import PluginCard from "./PluginCard.vue";

type Layout = "two" | "one";

const LAYOUT_KEY = "pluginListLayout";

export default defineComponent({
  name: "PagePlugins",
  components: { SearchBar, Tags, NoData, PluginCard },
  mixins: [mixin],
  data() {
    return {
      // Plain plugin objects, replaced as a whole and never mutated in place
      plugins: {} as PluginDict,
      categories: {} as CategoryViewDict,
      core: null as Plugin | null,
      search_query: "",
      activeTag: "All",
      unsubscribe: null as (() => void) | null,
      layout: (localStorage.getItem(LAYOUT_KEY) === "one"
        ? "one"
        : "two") as Layout,
    };
  },
  computed: {
    layoutOptions(): { layout: Layout; icon: string; title: string }[] {
      return [
        { layout: "two", icon: "grid_view", title: t("pluginListTwoColumns") },
        { layout: "one", icon: "view_agenda", title: t("pluginListOneColumn") },
      ];
    },
    showSections(): boolean {
      return this.activeTag === "All" && !this.search_query;
    },
    listedPlugins(): Plugin[] {
      if (this.search_query) {
        // Search writes a score into each plugin, so it gets the plain objects
        return searchPlugins(this.search_query, toRaw(this.plugins));
      }
      const plugins =
        this.activeTag === "All"
          ? this.plugins
          : Object.fromEntries(
              Object.entries(this.plugins).filter(
                ([, plugin]) => plugin.category === this.activeTag,
              ),
            );
      return Object.values(this.sortIITCObj(plugins));
    },
    enabledPlugins(): Plugin[] {
      const enabled = Object.fromEntries(
        Object.entries(this.plugins).filter(
          ([, plugin]) => plugin.status === "on",
        ),
      );
      const list = Object.values(this.sortIITCObj(enabled));
      return this.core ? [this.core, ...list] : list;
    },
  },
  methods: {
    t: t,
    setLayout(layout: Layout) {
      this.layout = layout;
      localStorage.setItem(LAYOUT_KEY, layout);
    },
    setActiveTag(tag: string) {
      this.activeTag = tag;
    },
    setPlugin(plugin: Plugin) {
      this.plugins = { ...toRaw(this.plugins), [plugin.uid]: toRaw(plugin) };
    },
    dropPlugin(plugin: Plugin) {
      if (plugin.override) {
        this.setPlugin({
          ...plugin,
          override: false,
          user: false,
          status: "off",
        });
      } else {
        const rest = { ...toRaw(this.plugins) };
        delete rest[plugin.uid];
        this.plugins = rest;
      }
    },
    async removePlugin(plugin: Plugin) {
      const question = plugin.override
        ? "pluginRemoveOverrideConfirm"
        : "pluginDeleteConfirm";
      if (!confirm(t(question, this.__("name", plugin)))) return;
      // Without the override the core reverts to the channel build, which the background sends
      if (plugin.uid !== this.core?.uid) this.dropPlugin(plugin);
      await browser.runtime.sendMessage({
        type: "managePlugin",
        uid: plugin.uid,
        action: "delete",
      });
    },
    async togglePlugin(plugin: Plugin) {
      if (!plugin.status) return;
      const previous = this.plugins[plugin.uid];
      const updated: Plugin = {
        ...plugin,
        status: plugin.status === "on" ? "off" : "on",
      };
      this.setPlugin(updated);

      const result = (await browser.runtime
        .sendMessage({
          type: "managePlugin",
          uid: plugin.uid,
          action: updated.status,
        })
        .catch(() => null)) as ManagePluginResult | null;
      if (result?.ok) return;

      // A failed enable changes nothing in the background, so the switch goes back -
      // unless another click or a view from the background has replaced it meanwhile
      if (previous && toRaw(this.plugins[plugin.uid]) === toRaw(updated)) {
        this.setPlugin(previous);
      }
      if (result) {
        alert(
          t("pluginEnableFailed", [
            this.__("name", plugin),
            managerErrorText(result.error),
          ]),
        );
      }
    },
  },
  mounted() {
    emitter.on("tag:active", this.setActiveTag);
    this.unsubscribe = subscribePluginsView((view) => {
      this.plugins = view.plugins ?? {};
      this.categories = view.categories ?? {};
      this.core = view.core ?? null;
    });
  },
  beforeUnmount() {
    emitter.off("tag:active", this.setActiveTag);
    this.unsubscribe?.();
  },
});
</script>

<style scoped>
.filters {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.filters__tags {
  padding: 0;
}
.plugins-page {
  container: plugins-page / inline-size;
}
.grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
}
.layout {
  display: none;
  gap: 0;
}
/* 2 × 320px cards + 12px gap + 2 × 36px padding of .page-inner */
@container plugins-page (min-width: 724px) {
  .layout {
    display: flex;
  }
  .layout-two .grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
.layout__btn {
  display: grid;
  place-items: center;
  width: 44px;
  height: 34px;
  padding: 0;
  border: 1px solid var(--accent);
  background: transparent;
  color: var(--accent);
  cursor: pointer;
}
.layout__btn:first-child {
  border-radius: 10px 0 0 10px;
}
.layout__btn:last-child {
  border-left: 0;
  border-radius: 0 10px 10px 0;
}
.layout__btn:hover {
  background: var(--state-hover);
}
.layout__btn.active {
  background: var(--accent);
  /* White in both themes - it sits on the teal accent fill. */
  color: #ffffff;
}
.layout__btn .material-icons {
  font-size: 20px;
}
</style>
