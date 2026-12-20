import { Plugin } from "@opencode/plugin/tui"
import { cliConfigPath, createToggleCommand } from "./toggle.ts"

export default Plugin.define({
  id: "s1lent1um.auto-mode",
  setup(context) {
    const command = createToggleCommand(cliConfigPath(), context.ui.toast)
    context.keymap.layer(() => ({
      priority: 10,
      commands: [command],
    }))
  },
})
