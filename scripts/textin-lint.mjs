#!/usr/bin/env node
// textin-lint: keeps the rules for Chinese, Japanese and Korean keyboards in one place (.claude/rules/cjk-input.md).
//
//   ime-check   an `isComposing` check in the web outside web/typing.ts: the one global guard (guardComposing,
//               started first in web/main.tsx) already gives every key of a composition to the input method, so a
//               handler needs no check of its own
//
// A line with `textin-lint: allow <reason>` (on it or the line above) is skipped.
//
//   node scripts/textin-lint.mjs          print the findings, exit 1 when there are any
//
// scans: web/**
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ALLOW = /textin-lint:\s*allow\s+\S/i

/** The files a rule reads, and the ones it leaves out (the place the rule lives, tests). */
export const RULES = {
  'ime-check': { files: /^web\/.*\.tsx?$/, skip: /^web\/typing\.ts$|\.test\.tsx?$/ },
}

/** A line without its `//` comment (strings with `//` in them, like URLs, are kept). */
const code = (line) => line.replace(/(^|[^:"'`\\])\/\/.*$/, '$1')

/** The findings in one file's text: [{ rule, line }] (1-based lines). */
export function lintText(file, text) {
  const out = []
  const lines = text.split('\n')
  const allowed = (i) => ALLOW.test(lines[i]) || (i > 0 && ALLOW.test(lines[i - 1]))
  const on = (rule) => RULES[rule].files.test(file) && !RULES[rule].skip.test(file)
  lines.forEach((l, i) => {
    if (allowed(i) || /^\s*\*/.test(l)) return
    if (on('ime-check') && /\bisComposing\b/.test(code(l))) out.push({ rule: 'ime-check', line: i + 1 })
  })
  return out
}

/** Every finding in the repository's tracked files: [{ file, rule, line }]. */
export function lintRepo(root = ROOT) {
  const files = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' }).split('\n').filter((f) => Object.values(RULES).some((r) => r.files.test(f)))
  return files.flatMap((file) => {
    let text
    try { text = fs.readFileSync(path.join(root, file), 'utf8') } catch { return [] }
    return lintText(file, text).map((x) => ({ file, ...x }))
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const found = lintRepo()
  for (const f of found) console.log(`${f.file}:${f.line}  ${f.rule}`)
  if (found.length) {
    console.error(`textin-lint: ${found.length} finding(s); see .claude/rules/cjk-input.md`)
    process.exit(1)
  }
}
