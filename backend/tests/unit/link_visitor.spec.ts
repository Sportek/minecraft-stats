import { deviceOf, isRobot, normalizeSource } from '#utils/link_visitor'
import { test } from '@japa/runner'

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148'
const ANDROID_TABLET = 'Mozilla/5.0 (Linux; Android 15; SM-X710) Chrome/130.0 Safari/537.36'
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0 Safari/537.36'

test.group('Link visitors', () => {
  test('cleans the ?src= value', ({ assert }) => {
    assert.equal(normalizeSource('Video-Noël_2026 <x>'), 'video-noel_2026x')
    assert.equal(normalizeSource('a'.repeat(60)), 'a'.repeat(40))
    assert.equal(normalizeSource('***'), 'direct')
    assert.equal(normalizeSource(undefined), 'direct')
  })

  test('tells phones, tablets and computers apart', ({ assert }) => {
    assert.equal(deviceOf(IPHONE), 'mobile')
    assert.equal(deviceOf(ANDROID_TABLET), 'tablet')
    assert.equal(deviceOf(WINDOWS), 'desktop')
  })

  test('recognises robots', ({ assert }) => {
    assert.isTrue(isRobot('Mozilla/5.0 (compatible; Googlebot/2.1)'))
    assert.isTrue(isRobot(''))
    assert.isFalse(isRobot(IPHONE))
  })
})
