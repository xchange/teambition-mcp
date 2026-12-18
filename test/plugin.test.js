import assert from 'node:assert/strict'
import test from 'node:test'

import { apply, inject, name } from '../index.js'

const REQUIRED_COPY_PATHS = [
  'title',
  'connect',
  'activation.title',
  'activation.body',
  'detail.disconnected',
  'detail.waitingBrowser',
  'detail.authorizing',
  'detail.connecting',
  'detail.connected',
  'detail.rejected',
  'detail.scope',
  'signOut.title',
  'signOut.body',
  'notice.connected',
  'notice.signedOut',
]

function valueAt(object, path) {
  return path.split('.').reduce((value, key) => value[key], object)
}

function createFixture({ withAccounts = true } = {}) {
  const servers = []
  const accountRegistrations = []
  const requestedServices = []
  const accountCleanups = []

  const ctx = {
    mcpManager: {
      register(serverName, entry) {
        servers.push({ serverName, entry })
        return () => undefined
      },
    },
    inject(services, callback) {
      requestedServices.push(services)
      if (!withAccounts) return

      callback({
        effect(effect) {
          const cleanup = effect()
          accountCleanups.push(cleanup)
          return cleanup
        },
        mcpAccounts: {
          register(registration) {
            accountRegistrations.push(registration)
            return () => undefined
          },
        },
      })
    },
  }

  return { ctx, servers, accountRegistrations, requestedServices, accountCleanups }
}

test('declares the Host dependencies and stable plugin name', () => {
  assert.equal(name, 'teambition-mcp')
  assert.deepEqual(inject, ['mcpManager'])
})

test('registers the public Teambition Streamable HTTP endpoint without a static client ID', () => {
  const { ctx, servers } = createFixture()

  apply(ctx)

  assert.equal(servers.length, 1)
  assert.equal(servers[0].serverName, 'teambition')
  assert.deepEqual(servers[0].entry, {
    transport: 'streamable-http',
    url: 'https://open.teambition.com/api/mcp/v2',
    toolLoading: 'on-demand',
    oauth: { credentialKey: 'mcp-client/teambition' },
  })
  assert.equal('clientId' in servers[0].entry.oauth, false)
  assert.equal('headers' in servers[0].entry, false)
})

test('registers an account section owned by this bundle and keeps its effect cleanup', () => {
  const { ctx, accountRegistrations, requestedServices, accountCleanups } = createFixture()

  apply(ctx)

  assert.deepEqual(requestedServices, [['mcpAccounts']])
  assert.equal(accountRegistrations.length, 1)
  assert.equal(accountCleanups.length, 1)
  assert.equal(typeof accountCleanups[0], 'function')

  const registration = accountRegistrations[0]
  assert.equal(registration.server, 'teambition')
  assert.equal(registration.packageName, '@local/teambition-mcp')

  for (const path of REQUIRED_COPY_PATHS) {
    const text = valueAt(registration.copy, path)
    assert.equal(typeof text.en, 'string', `${path}.en`)
    assert.equal(typeof text.zh, 'string', `${path}.zh`)
    assert.ok(text.en.trim().length > 0, `${path}.en is not empty`)
    assert.ok(text.zh.trim().length > 0, `${path}.zh is not empty`)
  }
})

test('describes local-only sign-out accurately', () => {
  const { ctx, accountRegistrations } = createFixture()

  apply(ctx)

  const body = accountRegistrations[0].copy.signOut.body
  assert.match(body.en, /does not revoke/i)
  assert.match(body.zh, /不会在 Teambition 侧撤销/)
})

test('connected guidance points back to the conversation and explains on-demand tools', () => {
  const { ctx, accountRegistrations } = createFixture()

  apply(ctx)

  const connected = accountRegistrations[0].copy.detail.connected
  assert.match(connected.en, /Return to the conversation/)
  assert.match(connected.en, /loads the tools it needs/)
  assert.match(connected.zh, /回到对话/)
  assert.match(connected.zh, /按需加载/)
})

test('waiting copy adds automatic refresh instead of repeating the host browser hint', () => {
  const { ctx, accountRegistrations } = createFixture()

  apply(ctx)

  const waiting = accountRegistrations[0].copy.detail.waitingBrowser
  assert.match(waiting.en, /updates automatically/)
  assert.match(waiting.zh, /自动更新/)
  assert.doesNotMatch(waiting.zh, /请在浏览器中登录/)
})

test('still registers the server in profiles without the optional account service', () => {
  const { ctx, servers, accountRegistrations, requestedServices } = createFixture({ withAccounts: false })

  assert.doesNotThrow(() => apply(ctx))
  assert.equal(servers.length, 1)
  assert.deepEqual(requestedServices, [['mcpAccounts']])
  assert.deepEqual(accountRegistrations, [])
})
