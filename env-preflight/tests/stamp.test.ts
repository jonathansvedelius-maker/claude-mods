import { expect, test } from 'claude-code/testing'

import { localStamp } from '../hooks/register'

// tzOffsetMin is 0 until session.start reads `date +%z`, so these read as UTC.
test('deploy stamps are 24-hour with the day spelled out', async () => {
  const now = Date.parse('2026-10-08T14:13:00Z')
  expect(localStamp('2026-10-08T01:58:17Z', now)).toBe('today 01:58')
  expect(localStamp('2026-10-08T13:05:00Z', now)).toBe('today 13:05')
  expect(localStamp('2026-10-07T23:41:00Z', now)).toBe('yesterday 23:41')
  expect(localStamp('2026-10-05T09:58:20Z', now)).toBe('5 Oct 09:58')
})
