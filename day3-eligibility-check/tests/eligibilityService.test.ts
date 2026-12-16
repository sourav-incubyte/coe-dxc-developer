import { expect,test,vi } from 'vitest'
import { check } from '../src/eligibilityService'
import { FakePayerClient } from './fakePayerClient'

test('returns covered for a member the payer covers',async ()=>{
    const payer = new FakePayerClient(['M123'])
    expect(await check('M123', payer)).toBe('covered')
})

test('returns not covered for a member the payer doesn\'t covers',async ()=>{
    const payer = new FakePayerClient(['M123'])
    expect(await check('M124', payer)).toBe('not covered')
})

test('Throws an error for an empty ID',async ()=>{
    const payer = new FakePayerClient(['M123'])
    await expect(check('', payer)).rejects.toThrow('Empty Id')
})
test('throws an error for a badly formatted ID',async ()=>{
    const payer = new FakePayerClient(['M123'])
    await expect(check('abc', payer)).rejects.toThrow('Invalid Id')
})

test('does not call the payer for an invalid ID',async ()=>{
    const payer = new FakePayerClient(['M123'])
    const isCoveredSpy = vi.spyOn(payer, 'isCovered')
    await expect(check('abc', payer)).rejects.toThrow('Invalid Id')
    expect(isCoveredSpy).not.toHaveBeenCalled()
})
