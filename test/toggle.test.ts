import assert from "node:assert/strict"
import { mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test, type TestContext } from "node:test"
import { cliConfigPath, createToggleCommand, togglePermissions } from "../src/toggle.ts"

async function fixture(t: TestContext, config: unknown) {
  const directory = await mkdtemp(join(tmpdir(), "opencode-auto-mode-"))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const file = join(directory, "cli.json")
  await writeFile(file, JSON.stringify(config), { mode: 0o600 })
  return { file, directory }
}

test("resolves the user's config independently of the plugin install directory", () => {
  assert.equal(cliConfigPath({}, "/users/test"), "/users/test/.config/opencode/cli.json")
  assert.equal(cliConfigPath({ XDG_CONFIG_HOME: "/custom" }, "/users/test"), "/custom/opencode/cli.json")
  assert.equal(cliConfigPath({ XDG_CONFIG_HOME: "" }, "/users/test"), "/users/test/.config/opencode/cli.json")
})

test("toggles both ways while preserving unrelated settings and file mode", async (t) => {
  const original = {
    keybinds: { "prompt.editor": "ctrl+e" },
    session: { permissions: "prompt", sidebar: "hide" },
    plugins: ["another-plugin"],
  }
  const { file, directory } = await fixture(t, original)
  assert.equal(await togglePermissions(file), "autoaccept")
  assert.deepEqual(JSON.parse(await readFile(file, "utf8")), {
    ...original,
    session: { ...original.session, permissions: "autoaccept" },
  })
  assert.equal(await togglePermissions(file), "prompt")
  assert.deepEqual(JSON.parse(await readFile(file, "utf8")), original)
  assert.equal((await stat(file)).mode & 0o777, 0o600)
  assert.deepEqual(await readdir(directory), ["cli.json"])
})

test("missing permissions default to prompt", async (t) => {
  const { file } = await fixture(t, { animations: false })
  assert.equal(await togglePermissions(file), "autoaccept")
})

test("rejects malformed or unsupported config without overwriting it", async (t) => {
  const { file } = await fixture(t, {})
  for (const text of [
    '{"broken":', 'null', '[]', '"text"',
    '{"session":{"permissions":"unknown"}}', '{"session":{"permissions":null}}',
    '{"session":[]}', '{"session":null}',
  ]) {
    await writeFile(file, text)
    await assert.rejects(togglePermissions(file))
    assert.equal(await readFile(file, "utf8"), text)
  }
})

test("Ctrl+Y reports both states and serializes repeated presses", async (t) => {
  const { file } = await fixture(t, {})
  const messages: string[] = []
  const command = createToggleCommand(file, { show: (toast) => messages.push(toast.message) })
  assert.equal(command.bind, "ctrl+y")
  assert.equal(command.palette, true)
  await Promise.all([command.run(), command.run()])
  await command.run()
  assert.deepEqual(messages, ["Auto-approve ON", "Auto-approve OFF"])
})

test("command reports errors and can recover after a failed toggle", async (t) => {
  const { file } = await fixture(t, [])
  const messages: { message: string; variant: string }[] = []
  const command = createToggleCommand(file, { show: (toast) => messages.push(toast) })
  await command.run()
  assert.equal(messages[0].variant, "error")
  assert.deepEqual(JSON.parse(await readFile(file, "utf8")), [])
  await writeFile(file, "{}")
  await command.run()
  assert.equal(messages[1].message, "Auto-approve ON")
})

test("missing config produces an error without creating a config file", async (t) => {
  const { file, directory } = await fixture(t, {})
  await rm(file)
  await assert.rejects(togglePermissions(file), { code: "ENOENT" })
  assert.deepEqual(await readdir(directory), [])
})
