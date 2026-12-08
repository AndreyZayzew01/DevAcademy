import {it,expect} from 'vitest'
import {cleanPostmanEvidence} from './postman-evidence'
it('preserves numeric business observations while redacting credentials recursively',()=>{const result=cleanPostmanEvidence({Authorization:'Bearer abc',nested:{accessToken:'xyz',balance:10000},note:'known-secret'},['known-secret']);expect(result).not.toContain('abc');expect(result).not.toContain('xyz');expect(result).not.toContain('known-secret');expect(result).toContain('10000')})
