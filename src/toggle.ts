import { readFile, rename, stat, unlink, writeFile } from "node:fs/promises"
import { randomUUID } from "node:crypto"
import { homedir } from "node:os"
import { join } from "node:path"

export function cliConfigPath(env: NodeJS.ProcessEnv = process.env, home = homedir()) {
  return join(env.XDG_CONFIG_HOME || join(home, ".config"), "opencode", "cli.json")
}

type Toast = {
  show(input: { message: string; variant: "info" | "error"; duration?: number }): unknown
}

// Use the same setting as /settings, keeping the built-in indicator authoritative.
export async function togglePermissions(file: string): Promise<"prompt" | "autoaccept"> {
  const config = JSON.parse(await readFile(file, "utf8"))
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    throw new Error("CLI configuration must be a JSON object")
  }
  if (config.session !== undefined && (
    !config.session || typeof config.session !== "object" || Array.isArray(config.session)
  )) {
    throw new Error("Session configuration must be a JSON object")
  }
  const current = config.session?.permissions === undefined ? "prompt" : config.session.permissions
  if (current !== "prompt" && current !== "autoaccept") {
    throw new Error(`Unknown permissions setting: ${current}`)
  }
  const next = current === "autoaccept" ? "prompt" : "autoaccept"
  config.session = { ...config.session, permissions: next }
  const temporary = `${file}.${randomUUID()}.tmp`
  let created = false
  try {
    const info = await stat(file)
    await writeFile(temporary, `${JSON.stringify(config, null, 2)}\n`, {
      flag: "wx",
      mode: info.mode & 0o777,
    })
    created = true
    await rename(temporary, file)
  } finally {
    if (created) await unlink(temporary).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== "ENOENT") throw error
    })
  }
  return next
}

export function createToggleCommand(file: string, toast: Toast) {
  let busy = false
  return {
    id: "s1lent1um.auto-mode.toggle",
    title: "Toggle auto-approve permissions",
    group: "Session",
    bind: "ctrl+y",
    palette: true as const,
    async run() {
      if (busy) return
      busy = true
      try {
        const next = await togglePermissions(file)
        toast.show({
          message: `Auto-approve ${next === "autoaccept" ? "ON" : "OFF"}`,
          variant: "info",
          duration: 2000,
        })
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        toast.show({ message: `Could not toggle auto-approve: ${message}`, variant: "error" })
      } finally {
        busy = false
      }
    },
  }
}
