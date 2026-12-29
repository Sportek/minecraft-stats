import { channelIdFromPage, channelPageUrl, parseFeed } from '#utils/youtube'
import { test } from '@japa/runner'

test.group('YouTube addresses and feeds', () => {
  test('reads the channel behind {$i}')
    .with([
      ['https://youtube.com/@nova', 'https://www.youtube.com/@nova'],
      ['https://m.youtube.com/@nova/videos?si=abc', 'https://www.youtube.com/@nova'],
      ['https://www.youtube.com/c/Nova', 'https://www.youtube.com/c/Nova'],
      ['https://www.youtube.com/watch?v=abc', null],
      ['https://youtube.com.evil.example/@nova', null],
      ['http://youtube.com/@nova', null],
    ])
    .run(({ assert }, [raw, expected]) => {
      assert.equal(channelPageUrl(raw!), expected)
    })

  test('takes the channel id from the canonical address only', ({ assert }) => {
    const id = 'UC_x5XG1OV2P6uZZ5FSM9Ttw'
    const html = `{"channelId":"UCother"}<link rel="canonical" href="https://www.youtube.com/channel/${id}">`
    assert.equal(channelIdFromPage(html), id)
    assert.isNull(channelIdFromPage('<html>consent</html>'))
  })

  test('parses the latest videos of a feed', ({ assert }) => {
    const entry = (id: string) =>
      `<entry><yt:videoId>${id}</yt:videoId><title>Bed &amp; wars &#39;${id}&#39;</title><link rel="alternate" href="https://www.youtube.com/watch?v=${id}"/><published>2026-12-01T10:00:00+00:00</published><media:statistics views="42"/></entry>`
    const feed = parseFeed(`<feed><title>Nova</title>${entry('a')}${entry('b')}</feed>`, 1)

    assert.equal(feed.name, 'Nova')
    assert.deepEqual(feed.videos, [
      {
        id: 'a',
        title: "Bed & wars 'a'",
        url: 'https://www.youtube.com/watch?v=a',
        publishedAt: '2026-12-01T10:00:00+00:00',
        views: 42,
      },
    ])
  })
})
