// Ship plain JavaScript with rewritten imports for npm-installed plugins.
import { transformAsync } from "@babel/core"
import ts from "@babel/preset-typescript"
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"

const root = path.resolve(import.meta.dirname, "..")
const srcDir = path.join(root, "src")
const outDir = path.join(root, "dist")

await rm(outDir, { recursive: true, force: true })
await mkdir(outDir, { recursive: true })

for (const name of await readdir(srcDir)) {
  if (!/\.tsx?$/.test(name)) continue
  const filename = path.join(srcDir, name)
  const presets = []
  presets.push([ts, { rewriteImportExtensions: true }])
  const result = await transformAsync(await readFile(filename, "utf8"), {
    filename,
    configFile: false,
    babelrc: false,
    presets,
  })
  if (!result?.code) throw new Error(`Babel produced no output for ${name}`)
  const out = path.join(outDir, name.replace(/\.tsx?$/, ".js"))
  await writeFile(out, result.code + "\n")
  console.log(`built ${path.relative(root, out)}`)
}
