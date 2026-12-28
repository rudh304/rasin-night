// مراجعة ليلة الفاينل (public/final): البنك مطابق للمصدر، والأسئلة والفرز والمقالي سليمة البنية.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
// @ts-expect-error وحدة mjs بلا أنواع
import { build, OUT } from '../final-bank.mjs'

const load = (f: string) => import(new URL(`../../public/final/${f}`, import.meta.url).href)

test('bank.js مولّد من content/questions.json الحالي', () => {
  assert.equal(readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n'), build())
})

test('أسئلة الفصول السبعة: أربعة خيارات مختلفة وسبب لكل سؤال', async () => {
  const { S } = await load('data-b.js')
  assert.deepEqual(Object.keys(S), ['1', '2', '3', '4', '5', '6', '7'])
  for (const c of Object.values(S) as { mc: [string, string, string[], string][]; tf: [string, boolean, string][] }[]) {
    for (const [q, a, w, e] of c.mc) assert.ok(new Set([a, ...w]).size === 4 && e, q)
    for (const [q, a, e] of c.tf) assert.ok(typeof a === 'boolean' && e, q)
  }
})

test('المقالي من الفصول 5 و6 و7 فقط، ولكل سؤال إجابة ونقاط تصحيح', async () => {
  const { ESS, SORT } = await load('data-c.js')
  for (const e of ESS) assert.ok([5, 6, 7].includes(e.c) && e.a.length && e.p.length >= 4 && e.hook, e.q)
  assert.equal(new Set(ESS.map((e: { id: string }) => e.id)).size, ESS.length)
  for (const [t, , who, rows] of SORT) for (const [d, i] of rows) assert.ok(i >= 0 && i < who.length, `${t}: ${d}`)
})
