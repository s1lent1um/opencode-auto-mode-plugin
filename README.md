# @s1lent1um/opencode-auto-mode-plugin

**Ctrl+Y** toggles auto-approve permissions in the OpenCode V2 terminal UI.
The plugin adds a command-palette entry and a brief ON/OFF toast, using
OpenCode's built-in `auto` indicator rather than a separate state indicator.

Requires **OpenCode >=2.6.6 <3**. OpenCode V1 users should stay on **0.1.2**.

## Install

Add the package to the `plugins` array in `~/.config/opencode/cli.json`:

```json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "plugins": ["@s1lent1um/opencode-auto-mode-plugin@0.2.0"]
}
```

Preserve your other settings and existing plugins. OpenCode installs npm
plugins automatically; a separate `npm install` is not needed.
TUI-only plugins belong in `cli.json`, not `opencode.json`.
If you already load a local permission-toggle plugin, replace that entry
instead of loading both plugins with the same shortcut.

Press **Ctrl+Y**, or select **Toggle auto-approve permissions** in the
command palette. Nothing is changed on plugin load.

To change the shortcut, use OpenCode's command keybind setting:

```json
{
  "keybinds": {
    "s1lent1um.auto-mode.toggle": "<leader>p"
  }
}
```

## Behaviour and limitations

- The toggle switches `session.permissions` between `prompt` and `autoaccept`
  in the global CLI config, matching `/settings`. Changes reload live.
- **This setting persists and affects other TUI instances using the same
  config. It is not a session-local override.** Auto-approve accepts permission
  requests without asking you; enable it only for work you trust.
- The config path respects `XDG_CONFIG_HOME`, falling back to
  `~/.config/opencode/cli.json`. It does not depend on the plugin's install path.
- Do not launch with `--auto`, or set an inline
  `OPENCODE_CLI_CONFIG_CONTENT` override for `session.permissions`, when using
  the toggle: these overrides take precedence over the saved setting.
- The existing config must be valid JSON. Malformed config, invalid session
  objects, and unsupported permission values are rejected without overwriting.
  A missing config is reported as an error rather than created by the plugin.
- Updates use an atomic rename and preserve unrelated JSON values and standard
  file permissions. JSON formatting is normalised. Simultaneous external
  edits (including toggles in different TUI instances) are not coordinated.

## Upgrading from 0.1.x

Version 0.2.0 targets the OpenCode V2 plugin API. Move your plugin entry from
the old `tui.json` to the global `cli.json` shown above. The default shortcut
changes from `<leader>p` to **Ctrl+Y**.

The old `keybind`, `labelOn`, `labelOff`, and `showOff` plugin options are no
longer used. Use `keybinds` for shortcut overrides. The extra dot indicator
has been removed; OpenCode's own `auto` indicator remains authoritative.
The obsolete V1 `permission.mode` command is not used.

## Development

Requires Node.js >=22.18 for native TypeScript tests.

```sh
npm ci
npm run typecheck
npm test
npm run build
npm pack --dry-run
```

For local development, set a `cli.json` plugin entry to the absolute path
of this repository. OpenCode watches config changes; `/reload` forces a reload.

- `src/tui.ts`: V2 plugin entry and keymap layer.
- `src/toggle.ts`: portable config path, atomic toggle, and command handler.
- `scripts/build.mjs`: compiles TypeScript to plain JavaScript in `dist/`.
- `test/`: configuration, shortcut, error-handling, and build-output tests.

## Publishing

```sh
npm login
npm publish --access public
```

`prepublishOnly` runs typechecking and tests; `prepack` builds `dist/`.
Before publishing, pack and test the package under a `node_modules` path
to check the installed artifact, not only the repository source.
Version 0.1.2 remains available explicitly for V1 users.

## License

MIT
