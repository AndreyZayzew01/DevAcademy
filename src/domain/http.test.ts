import { describe, expect, it } from 'vitest'
import { buildHttpRequest, getHeaderValues, inspectStatus, parseHttpUrl, validateJsonBody } from './http'

describe('HTTP message helper', () => {
  it('разбирает URL без передачи fragment в request target', () => {
    const parsed = parseHttpUrl('https://api.demo.test:8443/v1/items?tag=a&tag=b#history')!
    expect(parsed.port).toBe('8443')
    expect(parsed.requestTarget).toBe('/v1/items?tag=a&tag=b')
    expect(parsed.fragment).toBe('#history')
    expect(parseHttpUrl('file:///tmp/data')).toBeNull()
  })
  it('сохраняет повторяющиеся header values и сравнивает имена без регистра', () => {
    const headers = [{ name: 'Set-Cookie', value: 'a=1' }, { name: 'set-cookie', value: 'b=2' }]
    expect(getHeaderValues(headers, 'SET-cookie')).toEqual(['a=1', 'b=2'])
  })
  it('валидирует JSON синтаксис/пустой body и ограничивает размер', () => {
    expect(validateJsonBody('')).toMatchObject({ valid: false })
    expect(validateJsonBody('{oops')).toMatchObject({ valid: false })
    expect(validateJsonBody('{"n":null}')).toMatchObject({ valid: true })
    expect(validateJsonBody('x'.repeat(1_000_001))).toMatchObject({ valid: false })
  })
  it('builds only a preview and masks secrets while preserving repeated headers', () => {
    const built = buildHttpRequest({ method: 'post', url: 'https://api.demo.test/transfers#fragment', headers: [{ name: 'Authorization', value: 'Bearer private' }, { name: 'Set-Cookie', value: 'sid=private' }, { name: 'Set-Cookie', value: 'pref=1' }], body: '{"amount":100}' })
    expect(built.valid).toBe(true)
    if (built.valid) {
      expect(built.preview).toContain('[СКРЫТО]')
      expect(built.preview).not.toContain('Bearer private')
      expect(built.preview).not.toContain('#fragment')
      expect(built.preview.match(/Set-Cookie/g)).toHaveLength(2)
    }
    expect(buildHttpRequest({ method: 'GET', url: 'javascript:alert(1)', headers: [], body: '' })).toMatchObject({ valid: false })
  })
  it('classifies status codes and preserves unknown numeric codes', () => {
    expect(inspectStatus(418)).toMatchObject({ category: '4xx', known: true })
    expect(inspectStatus(299)).toMatchObject({ category: '2xx', known: false })
    expect(inspectStatus(700).valid).toBe(false)
  })
})
