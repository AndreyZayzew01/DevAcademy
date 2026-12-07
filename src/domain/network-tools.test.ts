import { describe, expect, it } from 'vitest'
import { diagnosticCases, inspectNetworkCapture, scoreDiagnostic } from './network-tools'

describe('diagnostics trainer and safe network inspector', () => {
  it('scores nine evidence-based diagnostic cases and rejects unknown IDs', () => {
    expect(diagnosticCases).toHaveLength(9)
    expect(scoreDiagnostic('dns', 'dns')).toMatchObject({ valid: true, correct: true })
    expect(scoreDiagnostic('dns', 'backend')).toMatchObject({ valid: true, correct: false })
    expect(scoreDiagnostic('missing', 'x').valid).toBe(false)
  })
  it('redacts sensitive headers, URL credentials and query parameters before display', () => {
    const input = JSON.stringify({ requests: [{ method: 'get', url: 'https://user:pass@api.test/items?access_token=abc&q=ok', status: 200, durationMs: 12, requestHeaders: [{ name: 'Authorization', value: 'Bearer abc' }, { name: 'Accept', value: 'application/json' }], responseHeaders: [{ name: 'Set-Cookie', value: 'sid=secret' }] }] })
    const result = inspectNetworkCapture(input)
    expect(result.valid).toBe(true)
    if (result.valid) {
      expect(result.requests[0].url).toContain('access_token=%5BREDACTED%5D')
      expect(result.requests[0].url).not.toContain('user:pass')
      expect(result.requests[0].requestHeaders[0].value).toBe('[REDACTED]')
      expect(result.requests[0].responseHeaders[0].value).toBe('[REDACTED]')
      expect(result.requests[0].requestHeaders[1].value).toBe('application/json')
    }
  })
  it('bounds invalid and oversized captures', () => {
    expect(inspectNetworkCapture('{')).toMatchObject({ valid: false })
    expect(inspectNetworkCapture('x'.repeat(500_001))).toMatchObject({ valid: false })
    expect(inspectNetworkCapture(JSON.stringify({ requests: Array(101).fill({ method: 'GET', url: 'https://x.test' }) }))).toMatchObject({ valid: false })
  })
})
