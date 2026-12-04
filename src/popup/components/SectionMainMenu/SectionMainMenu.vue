<!-- @license Copyright (C) IITC-CE - GPL-3.0 with Store Exception - see LICENSE and COPYING.STORE -->
<template>
  <div class="menu">
    <Title></Title>
    <div class="toolbar">
      <ChannelStrip :collapsed="!!search_query"></ChannelStrip>
      <SearchBar v-model="search_query"></SearchBar>
    </div>
    <ChannelBanner v-show="!search_query"></ChannelBanner>
    <!-- v-show keeps Tags mounted so the selected tag survives a search -->
    <Tags
      v-show="!search_query"
      :categories="categories"
      :all_plugins="plugins_flat"
    ></Tags>
    <PluginList
      :plugins="pluginsToDisplay"
      :iitc_core="iitc_core"
      :search_query="search_query"
      :active_tag="activeTag"
      @update-plugin="updatePlugin"
      @delete-plugin="deletePlugin"
    ></PluginList>
    <PluginSheet
      :plugin="infoPlugin"
      @close="infoPlugin = null"
      @remove="removePlugin"
    ></PluginSheet>
  </div>
</template>

<script lang="ts">
import Title from "./Title.vue";
import ChannelStrip from "./ChannelStrip.vue";
import ChannelBanner from "./ChannelBanner.vue";
import PluginSheet from "./PluginSheet.vue";
import SearchBar from "./SearchBar.vue";
import { type PropType, toRaw } from "vue";
import { mixin } from "../mixins";
import { searchPlugins } from "@/popup/search";
import PluginList from "./PluginList/PluginList.vue";
import Tags from "./Tags/Tags.vue";
import browser from "webextension-polyfill";
import { emitter } from "@/popup/eventBus";
import type { ManagePluginResult, Plugin, PluginDict } from "lib-iitc-manager";
import { managerErrorText } from "@/manager-errors";

export default defineComponent({
  name: "SectionMainMenu",
  props: {
    categories: Object,
    plugins_flat: {
      type: Object as PropType<PluginDict>,
      required: true as const,
    },
    iitc_core: Object as PropType<Plugin>,
  },
  emits: ["update-plugin", "delete-plugin"],
  data() {
    return {
      search_query: "",
      search_results: {},
      activeTag: "All",
      infoPlugin: null as Plugin | null,
    };
  },
  mixins: [mixin],
  computed: {
    pluginsToDisplay() {
      if (this.search_query) {
        return this.search_results;
      }
      return this.filteredPlugins({ ...this.plugins_flat });
    },
  },
  watch: {
    search_query: function (val) {
      this.search_results = searchPlugins(val, this.plugins_flat);
    },
  },
  methods: {
    filteredPlugins(plugins: PluginDict) {
      if (this.activeTag === "All") {
        return plugins;
      }
      if (typeof plugins !== "object" || plugins === null) {
        return {};
      }
      return Object.fromEntries(
        Object.entries(plugins).filter(
          ([, plugin]) => (plugin as Plugin).category === this.activeTag,
        ),
      );
    },
    showPlugin(plugin: Plugin) {
      this.$emit("update-plugin", plugin);

      if (this.search_query) {
        this.search_results = searchPlugins(
          this.search_query,
          this.plugins_flat,
        );
      }
    },
    async updatePlugin(updatedPlugin: Plugin) {
      const previous = this.plugins_flat[updatedPlugin.uid];
      this.showPlugin(updatedPlugin);

      const result = (await browser.runtime
        .sendMessage({
          type: "managePlugin",
          uid: updatedPlugin.uid,
          action: updatedPlugin.status,
        })
        .catch(() => null)) as ManagePluginResult | null;
      if (result?.ok) return;

      // A failed enable changes nothing in the background, so the switch goes back -
      // unless another click or a view from the background has replaced it meanwhile
      const current = toRaw(this.plugins_flat[updatedPlugin.uid]);
      if (previous && current === toRaw(updatedPlugin)) {
        this.showPlugin(previous);
      }
      if (result) {
        this.showMessage(
          this.t("pluginEnableFailed", [
            this.__("name", updatedPlugin),
            managerErrorText(result.error),
          ]),
        );
      }
    },
    deletePlugin(pluginUID: string) {
      this.$emit("delete-plugin", pluginUID);

      if (this.search_query) {
        this.search_results = searchPlugins(
          this.search_query,
          this.plugins_flat,
        );
      }
    },
    async removePlugin(plugin: Plugin) {
      const uid = plugin.uid;
      // Without the override the core reverts to the channel build, which the background sends
      if (uid !== this.iitc_core?.uid) {
        if (plugin.override === true) {
          this.$emit("update-plugin", {
            ...plugin,
            override: false,
            user: false,
            status: "off",
          });
        } else {
          this.$emit("delete-plugin", uid);
        }
      }
      if (this.search_query) {
        this.search_results = searchPlugins(
          this.search_query,
          this.plugins_flat,
        );
      }
      this.infoPlugin = null;
      await browser.runtime.sendMessage({
        type: "managePlugin",
        uid,
        action: "delete",
      });
    },
  },
  mounted() {
    emitter.on("tag:active", (activeTag) => {
      this.activeTag = activeTag;
    });
    emitter.on("plugin:info", (plugin) => {
      this.infoPlugin = plugin;
    });
  },
  components: {
    Tags,
    PluginList,
    Title,
    ChannelStrip,
    ChannelBanner,
    PluginSheet,
    SearchBar,
  },
});
</script>

<style scoped>
.menu {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.toolbar {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  padding: 10px 12px;
}
</style>
