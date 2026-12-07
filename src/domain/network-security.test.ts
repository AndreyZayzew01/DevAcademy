import { describe, expect, it } from 'vitest'
import { accessDemoResource, cookieWouldBeSent, createAuthModel, diagnoseTls, evaluateCors, inspectJwtPayload, loginDemo, tickAuth } from './network-security'

describe('локальные модели browser security', () => {
  it('применяет cookie host/path/Secure/SameSite/expiry условия', () => {
    const cookie = { name: 'sid', value: 'synthetic', domain: 'example.test', path: '/api', secure: true, httpOnly: true, sameSite: 'Lax' as const, expiresAt: 100 }
    const request = { host: 'api.example.test', path: '/api/items', secure: true, topLevelNavigation: false, crossSite: false, method: 'GET', now: 10 }
    expect(cookieWouldBeSent(cookie, request)).toBe(true)
    expect(cookieWouldBeSent(cookie, { ...request, host: 'evil.test' })).toBe(false)
    expect(cookieWouldBeSent(cookie, { ...request, secure: false })).toBe(false)
    expect(cookieWouldBeSent(cookie, { ...request, crossSite: true, method: 'POST' })).toBe(false)
    expect(cookieWouldBeSent(cookie, { ...request, now: 101 })).toBe(false)
  })
  it('различает authentication, authorization и virtual expiry', () => {
    const bad = loginDemo(createAuthModel(), 'qa.viewer', 'wrong')
    expect(accessDemoResource(bad, 'viewer').status).toBe(401)
    const good = loginDemo(createAuthModel(), 'qa.viewer', 'demo-only')
    expect(accessDemoResource(good, 'operator').status).toBe(403)
    expect(accessDemoResource(tickAuth(good, 301), 'viewer').status).toBe(401)
  })
  it('проверяет CORS origin, method, requested headers и credentials', () => {
    const policy = { origins: ['https://app.demo.test'], methods: ['GET', 'POST'], headers: ['content-type', 'x-trace-id'], allowCredentials: true }
    expect(evaluateCors(policy, { origin: 'https://app.demo.test', method: 'POST', headers: ['Content-Type'], credentials: true, preflight: true }).allowed).toBe(true)
    expect(evaluateCors(policy, { origin: 'https://evil.test', method: 'POST', headers: ['Content-Type'], credentials: false, preflight: true }).allowed).toBe(false)
    expect(evaluateCors({ ...policy, origins: ['*'] }, { origin: 'https://app.demo.test', method: 'GET', headers: [], credentials: true, preflight: false }).allowed).toBe(false)
  })
  it('декодирует JWT payload без заявления о проверке подписи', () => {
    const encode = (value: unknown) => btoa(JSON.stringify(value)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_')
    const token = `${encode({ alg: 'none' })}.${encode({ sub: 'qa-user', exp: 200 })}.signature`
    expect(inspectJwtPayload(token)).toMatchObject({ valid: true, payload: { sub: 'qa-user', exp: 200 } })
    expect(inspectJwtPayload('not-a-jwt')).toMatchObject({ valid: false })
    expect(inspectJwtPayload(token.repeat(1000))).toMatchObject({ valid: false })
  })
  it('показывает TLS этапы и останавливает запрос при ошибке цепочки', () => {
    expect(diagnoseTls('ok').completed).toBe(true)
    expect(diagnoseTls('expired')).toMatchObject({ completed: false, label: expect.stringContaining('истёк') })
  })
})
