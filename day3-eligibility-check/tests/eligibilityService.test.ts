import { expect,test } from 'vitest'
import { check } from '../src/eligibilityService'
import { FakePayerClient } from './fakePayerClient'

test('returns covered for a member the payer covers',async ()=>{
    const payer = new FakePayerClient(['M123'])
    expect(await check('M123', payer)).toBe('covered')
})
