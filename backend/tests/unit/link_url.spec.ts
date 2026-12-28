import { checkLinkUrl } from '#utils/link_url'
import { test } from '@japa/runner'

test.group('Link URL check', () => {
  test('accepts public https and mailto links', ({ assert }) => {
    assert.deepEqual(checkLinkUrl(' https://Example.com/shop '), {
      ok: true,
      url: 'https://example.com/shop',
    })
    assert.isTrue(checkLinkUrl('mailto:hello@example.com').ok)
  })

  test('refuses {$i}')
    .with([
      ['not a url', 'invalid'],
      ['mailto:nobody', 'invalid'],
      ['http://example.com', 'protocol'],
      ['javascript:alert(1)', 'protocol'],
      ['https://127.0.0.1', 'host'],
      ['https://0x7f000001', 'host'],
      ['https://[::1]/', 'host'],
      ['https://localhost', 'host'],
      ['https://printer.local', 'host'],
      ['https://user:pass@example.com', 'host'],
      ['https://bit.ly/abc', 'shortener'],
      ['https://www.bit.ly./abc', 'shortener'],
    ] as const)
    .run(({ assert }, [url, problem]) => {
      assert.deepEqual(checkLinkUrl(url), { ok: false, problem })
    })

  test('holds a platform link to its domains', ({ assert }) => {
    const domains = ['youtube.com', 'youtu.be']

    assert.isTrue(checkLinkUrl('https://www.youtube.com/@name', domains).ok)
    assert.isFalse(checkLinkUrl('https://youtube.com.evil.example/@name', domains).ok)
    assert.isFalse(checkLinkUrl('https://evilyoutube.com/@name', domains).ok)
    assert.isFalse(checkLinkUrl('mailto:hello@youtube.com', domains).ok)
  })
})
