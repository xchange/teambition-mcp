import assert from 'node:assert/strict'
import { readFile, readdir, stat } from 'node:fs/promises'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

async function json(relativePath) {
  return JSON.parse(await readFile(path.join(root, relativePath), 'utf8'))
}

test('manifest exposes Host code, locales, and artwork with a bundle patch', async () => {
  const pkg = await json('package.json')

  assert.equal(pkg.name, '@local/teambition-mcp')
  assert.equal(pkg.private, true)
  assert.equal(pkg.type, 'module')
  assert.equal(pkg.engines.dsh, '^0.3.0-rc.3')
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.exports['.'], './index.js')
  assert.equal(pkg.exports['./icon'], './icon.svg')
  assert.equal(pkg.exports['./locale/*.json'], './locale/*.json')

  for (const file of ['index.js', 'cordis.patch.yml', 'icon.svg', 'README.md', 'locale/en.json', 'locale/zh.json']) {
    await stat(path.join(root, file))
  }
  assert.equal((await readdir(path.join(root, 'locale'))).includes('zh.json'), true)
  assert.equal(pkg.scripts.test, 'node --test')
})

test('bundle patch inserts the unique Host row', async () => {
  const patch = await readFile(path.join(root, 'cordis.patch.yml'), 'utf8')

  assert.match(patch, /^- insert:\n {4}- id: teambition-mcp\n {6}name: '@local\/teambition-mcp'\n?$/m)
})

test('English and Chinese display metadata is present and localized', async () => {
  for (const locale of ['en', 'zh']) {
    const { meta } = await json(`locale/${locale}.json`)
    assert.equal(meta.title, 'Teambition MCP')
    assert.equal(typeof meta.description, 'string')
    assert.ok(meta.description.length > 40)
    assert.equal('detail' in meta, false, 'no preview document is declared without an image')
  }

  const en = await json('locale/en.json')
  const zh = await json('locale/zh.json')
  assert.notEqual(en.meta.description, zh.meta.description)
  assert.match(zh.meta.description, /动态客户端注册/)
})

test('README keeps installation and connection guidance concise and matches the add-plugin dialog', async () => {
  const readme = await readFile(path.join(root, 'README.md'), 'utf8')

  assert.match(readme, /包名或地址/)
  assert.match(readme, /本目录的绝对路径/)
  assert.match(readme, /连接 Teambition/)
  assert.ok(readme.includes('docs/authorization.md'))
  assert.ok(readme.includes('docs/development.md'))
  assert.equal(readme.includes('选择本目录'), false, 'the Add plugin dialog accepts a path, not a directory picker')
  assert.ok(readme.split('\n').length <= 50, 'the account section follows the README in plugin details')
})

test('icon is self-contained 36px SVG artwork without scripts or remote assets', async () => {
  const icon = await readFile(path.join(root, 'icon.svg'))
  assert.ok(icon.byteLength > 0 && icon.byteLength <= 256 * 1024)

  const text = icon.toString('utf8')
  assert.match(text, /<svg\b[^>]*\bwidth="36"[^>]*\bheight="36"[^>]*\bviewBox="0 0 36 36"/)
  for (const forbidden of ['<script', '<style', '<image', '<foreignObject', '<text', 'onload=', 'href="http', 'url(http']) {
    assert.equal(text.includes(forbidden), false, `icon must not include ${forbidden}`)
  }
})
