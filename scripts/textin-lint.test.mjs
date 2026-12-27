import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lintRepo, lintText } from './textin-lint.mjs'

const rules = (file, text) => lintText(file, text).map((x) => `${x.rule}:${x.line}`)

test('ime-check: an isComposing check in the web outside typing.ts', () => {
  const tsx = [
    'onKeyDown={(e) => {',
    '  if (e.nativeEvent.isComposing) return;',
    '  // isComposing is handled by typing.ts',
    '  if (e.isComposing) return; // textin-lint: allow a keyup handler',
    '}}',
  ].join('\n')
  assert.deepEqual(rules('web/Thing.tsx', tsx), ['ime-check:2'])
  assert.deepEqual(rules('web/typing.ts', 'if (e.isComposing) stop()'), [])
  assert.deepEqual(rules('web/typing.test.ts', 'isComposing: true'), [])
  assert.deepEqual(rules('server/x.ts', 'e.isComposing'), [])
})

test('the repository has no findings', () => {
  assert.deepEqual(lintRepo(), [])
})
