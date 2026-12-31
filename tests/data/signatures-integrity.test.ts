import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { describe, it } from 'node:test'
import { ALL_COMMAND_SIGNATURES, ALL_RUNTIMES, COMMAND_SIGNATURES } from '../../src/data/command-signatures/index.js'
import { COMMAND_NOTES } from '../../research/command-notes.js'

describe('command signatures', () => {
  // The manual pages live in the ignored testbed tree, so a clean checkout (a
  // phone, a CI box) cannot see them. The shape of the citation is checked
  // everywhere; whether the page exists is only checked where it was unpacked.
  const manualTree = existsSync('testbed/out')

  it(
    'names a manual page that exists',
    { skip: manualTree ? false : 'the manual pages are not unpacked in testbed/out here' },
    () => {
      for (const signature of COMMAND_SIGNATURES.values()) {
        const manual = COMMAND_NOTES[signature.code]?.manual
        assert.ok(manual !== undefined, `${signature.code} has no manual path`)
        assert.match(manual, /:\d+(?:-\d+)?$/, `${signature.code} cites no line: ${manual}`)
        // Absolute research paths only exist on the machine that unpacked them.
        if (!manual.startsWith('testbed/')) continue
        const path = manual.replace(/:\d+(?:-\d+)?$/, '')
        assert.ok(existsSync(path), `${signature.code} cites a missing page: ${path}`)
      }
    },
  )

  it('only constrains the runtimes we model', () => {
    for (const signature of COMMAND_SIGNATURES.values()) {
      for (const param of signature.params) {
        for (const runtime of Object.keys(param.domains ?? {})) {
          assert.ok(
            (ALL_RUNTIMES as readonly string[]).includes(runtime),
            `${signature.code}.${param.name} has a domain for ${runtime}`,
          )
        }
      }
    }
  })

  it('uses closed, non-empty domains of integers', () => {
    for (const signature of COMMAND_SIGNATURES.values()) {
      for (const param of signature.params) {
        for (const values of Object.values(param.domains ?? {})) {
          assert.ok(values !== undefined && values.length > 0, `${signature.code}.${param.name} has an empty domain`)
          for (const value of values) {
            assert.ok(Number.isInteger(value), `${signature.code}.${param.name} has a non-integer value ${value}`)
          }
        }
      }
    }
  })

  it('uses editor ranges with integer bounds that are ordered', () => {
    for (const signature of COMMAND_SIGNATURES.values()) {
      for (const param of signature.params) {
        for (const [runtime, bounds] of Object.entries(param.ranges ?? {})) {
          assert.ok(
            (ALL_RUNTIMES as readonly string[]).includes(runtime),
            `${signature.code}.${param.name} has a range for ${runtime}`,
          )
          assert.ok(bounds !== undefined, `${signature.code}.${param.name} has an undefined range`)
          assert.ok(Number.isInteger(bounds.min) && Number.isInteger(bounds.max), `${signature.code}.${param.name} has a non-integer bound`)
          assert.ok(bounds.min <= bounds.max, `${signature.code}.${param.name} has min > max`)
        }
      }
    }
  })

  it('defines every command once', () => {
    const seen = new Set<number>()
    for (const signature of ALL_COMMAND_SIGNATURES) {
      assert.ok(!seen.has(signature.code), `${signature.code} is defined twice`)
      seen.add(signature.code)
      assert.ok(signature.name.length > 0, `${signature.code} has no name`)
      assert.equal(COMMAND_SIGNATURES.get(signature.code), signature)
    }
    assert.equal(COMMAND_SIGNATURES.size, ALL_COMMAND_SIGNATURES.length)
  })
})
