<!-- @license Copyright (C) IITC-CE - GPL-3.0 with Store Exception - see LICENSE and COPYING.STORE -->
<template>
  <div id="message" class="message" v-bind:class="{ opened: message.opened }">
    {{ message.text }}
  </div>
</template>

<script lang="ts">
import { emitter } from "@/popup/eventBus";

let message_timeout_id: number | undefined;

export default defineComponent({
  name: "Message",
  data() {
    return {
      message: { opened: false, text: "" },
    };
  },
  mounted() {
    emitter.on("message", (msg) => {
      this.$data.message.text = msg;
      this.$data.message.opened = true;

      window.clearTimeout(message_timeout_id);
      message_timeout_id = window.setTimeout(() => {
        this.$data.message.opened = false;
      }, 3000);
    });
  },
});
</script>

<style scoped>
.message {
  box-sizing: border-box;
  background: oklch(from var(--sidebar-surface-container) calc(l + 0.1) c h);
  position: absolute;
  bottom: 0;
  width: 100%;
  line-height: 19px;
  padding: 8px 10px;
  color: var(--sidebar-on-surface);
  font-weight: 400;
  overflow-wrap: anywhere;
  transform: translateY(100%);
  transition: transform 0.3s ease-in-out;
  z-index: 10;
}
.message.opened {
  transform: translateY(0);
}

#app.is_safari .message {
  display: none;
}

#app.is_safari .message.opened {
  display: block;
}
</style>
