import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import path from "node:path"
import { before, describe, it } from "node:test"

// opencode does not transform JSX/TS for plugins installed under node_modules,
// so the published entry must be plain, already-compiled JS.
const root = path.resolve(import.meta.dirname, "..")
const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"))

describe("build", () => {
  before(() => {
    execFileSync(process.execPath, [path.join(root, "scripts/build.mjs")], { cwd: root, stdio: "ignore" })
  })

  it("package ./tui export points at compiled JS", () => {
    assert.equal(pkg.exports["./tui"].import, "./dist/tui.js")
    assert.ok(pkg.files.includes("dist"))
  })

  it("uses the V2 plugin API and rewrites .ts imports", () => {
    const out = readFileSync(path.join(root, "dist/tui.js"), "utf8")
    assert.doesNotMatch(out, /<(Show|text|b)\b/)
    assert.match(out, /from "@opencode\/plugin\/tui"/)
    assert.match(out, /from "\.\/toggle\.js"/)
    assert.doesNotMatch(out, /permission\.mode|import\.meta\.url/)
  })

  it("compiled module exports the plugin object", async () => {
    // The host supplies the TUI runtime; filesystem helpers load standalone.
    const toggle = await import(path.join(root, "dist/toggle.js"))
    assert.equal(typeof toggle.togglePermissions, "function")
    assert.equal(typeof toggle.createToggleCommand, "function")
    assert.equal(toggle.cliConfigPath({}, "/home/test"), "/home/test/.config/opencode/cli.json")
  })
})
