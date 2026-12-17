import { afterEach,describe,expect,test,vi } from 'vitest'
import { check, checkAll } from '../src/eligibilityService'
import { FakePayerClient } from './fakePayerClient'
import { SlowPayerClient } from './slowPayerClient'

afterEach(()=>{
    vi.useRealTimers()
})

describe('valid member IDs',()=>{
    test('returns covered for a member the payer covers',async ()=>{
        const payer = new FakePayerClient('Aetna', ['M123'])
        expect(await check('M123', payer)).toBe('covered')
    })

    test('returns not covered for a member the payer does not cover',async ()=>{
        const payer = new FakePayerClient('Aetna', ['M123'])
        expect(await check('M124', payer)).toBe('not covered')
    })

    test('calls the payer once with the member ID',async ()=>{
        // A mock payer: isCovered is a mock function that records its calls
        // and resolves to true (like Mockito's thenAnswer((_) async => true))
        const payer = { name: 'StubPayer', isCovered: vi.fn().mockResolvedValue(true) }

        await check('M123', payer)

        // Mock assertions check HOW the payer was used (like Mockito's verify)
        expect(payer.isCovered).toHaveBeenCalledWith('M123')
        expect(payer.isCovered).toHaveBeenCalledTimes(1)
    })
})

describe('invalid member IDs',()=>{
    test('throws an error for an empty ID',async ()=>{
        const payer = new FakePayerClient('Aetna', ['M123'])
        await expect(check('', payer)).rejects.toThrow('Empty Id')
    })

    test('throws an error for a badly formatted ID',async ()=>{
        const payer = new FakePayerClient('Aetna', ['M123'])
        await expect(check('abc', payer)).rejects.toThrow('Invalid Id')
    })

    test('does not call the payer for an invalid ID',async ()=>{
        const payer = new FakePayerClient('Aetna', ['M123'])
        const isCoveredSpy = vi.spyOn(payer, 'isCovered')
        await expect(check('abc', payer)).rejects.toThrow('Invalid Id')
        expect(isCoveredSpy).not.toHaveBeenCalled()
    })
})

describe('payer problems',()=>{
    test('throws an error when the payer takes longer than 2 seconds',async ()=>{
        vi.useFakeTimers()
        const payer = new SlowPayerClient('SlowPayer', 10_000)

        const result = check('M123', payer)
        const assertion = expect(result).rejects.toThrow('Payer timed out')
        await vi.advanceTimersByTimeAsync(2000)

        await assertion
    })

    test('returns covered when the payer answers just within 2 seconds',async ()=>{
        vi.useFakeTimers()
        const payer = new SlowPayerClient('SlowPayer', 1500)

        const result = check('M123', payer)
        await vi.advanceTimersByTimeAsync(1500)

        expect(await result).toBe('covered')
    })

    test('throws an error when the payer returns an error page',async ()=>{
        // A stub: isCovered resolves with an HTML error page instead of true/false
        const payer = { name: 'StubPayer', isCovered: vi.fn().mockResolvedValue('<html>500 Internal Server Error</html>') }

        await expect(check('M123', payer)).rejects.toThrow('Invalid payer response')
    })

    test('cancels the timeout timer once the payer answers',async ()=>{
        vi.useFakeTimers()
        const payer = new FakePayerClient('Aetna', ['M123'])

        await check('M123', payer)

        expect(vi.getTimerCount()).toBe(0)
    })
})

describe('checkAll',()=>{
    test('returns an empty result for an empty batch',async ()=>{
        expect(await checkAll([])).toEqual({})
    })

    test('puts a covered member in the covered list of its payer',async ()=>{
        const aetna = new FakePayerClient('Aetna', ['M1'])
        expect(await checkAll([{ memberId: 'M1', payer: aetna }])).toEqual({
            Aetna: { covered: ['M1'], notCovered: [], errors: [] }
        })
    })

    test('puts a member who is not covered in the notCovered list of its payer',async ()=>{
        const aetna = new FakePayerClient('Aetna', [])
        expect(await checkAll([{ memberId: 'M2', payer: aetna }])).toEqual({
            Aetna: { covered: [], notCovered: ['M2'], errors: [] }
        })
    })

    test('splits several members of one payer into covered and notCovered, in input order',async ()=>{
        const aetna = new FakePayerClient('Aetna', ['M1', 'M3'])
        const result = await checkAll([
            { memberId: 'M1', payer: aetna },
            { memberId: 'M2', payer: aetna },
            { memberId: 'M3', payer: aetna },
            { memberId: 'M4', payer: aetna },
        ])
        expect(result).toEqual({
            Aetna: { covered: ['M1', 'M3'], notCovered: ['M2', 'M4'], errors: [] }
        })
    })

    test('puts members of different payers in separate groups',async ()=>{
        const aetna = new FakePayerClient('Aetna', ['M1'])
        const cigna = new FakePayerClient('Cigna', ['M3'])
        const result = await checkAll([
            { memberId: 'M1', payer: aetna },
            { memberId: 'M2', payer: cigna },
            { memberId: 'M3', payer: cigna },
        ])
        expect(result).toEqual({
            Aetna: { covered: ['M1'], notCovered: [], errors: [] },
            Cigna: { covered: ['M3'], notCovered: ['M2'], errors: [] }
        })
    })

    test('merges two payer clients with the same name into one group',async ()=>{
        const aetnaEast = new FakePayerClient('Aetna', ['M1'])
        const aetnaWest = new FakePayerClient('Aetna', [])
        const result = await checkAll([
            { memberId: 'M1', payer: aetnaEast },
            { memberId: 'M2', payer: aetnaWest },
        ])
        expect(result).toEqual({
            Aetna: { covered: ['M1'], notCovered: ['M2'], errors: [] }
        })
    })

    test('puts an invalid ID in the errors list of its payer and still reports the others',async ()=>{
        const aetna = new FakePayerClient('Aetna', ['M1'])
        const result = await checkAll([
            { memberId: 'abc', payer: aetna },
            { memberId: 'M1', payer: aetna },
        ])
        expect(result).toEqual({
            Aetna: { covered: ['M1'], notCovered: [], errors: [{ memberId: 'abc', reason: 'Invalid Id' }] }
        })
    })

    test('puts a member whose payer returns an error page in the errors list',async ()=>{
        // A stub: the payer answers with an HTML error page instead of true/false
        const payer = { name: 'Aetna', isCovered: vi.fn().mockResolvedValue('<html>500 Internal Server Error</html>') }
        const result = await checkAll([{ memberId: 'M1', payer }])
        expect(result).toEqual({
            Aetna: { covered: [], notCovered: [], errors: [{ memberId: 'M1', reason: 'Invalid payer response' }] }
        })
    })

    test('uses the rejected value as the reason when the payer rejects with something that is not an Error',async ()=>{
        // A stub: the payer client rejects with a plain string, as some network libraries do
        const payer = { name: 'Aetna', isCovered: vi.fn().mockRejectedValue('network down') }
        expect(await checkAll([{ memberId: 'M1', payer }])).toEqual({
            Aetna: { covered: [], notCovered: [], errors: [{ memberId: 'M1', reason: 'network down' }] }
        })
    })

    test('checks all members in parallel, so the batch takes as long as the slowest payer',async ()=>{
        vi.useFakeTimers()
        const slowA = new SlowPayerClient('SlowA', 1500)
        const slowB = new SlowPayerClient('SlowB', 1500)

        let finished = false
        const result = checkAll([
            { memberId: 'M1', payer: slowA },
            { memberId: 'M2', payer: slowB },
        ]).then(r => { finished = true; return r })
        await vi.advanceTimersByTimeAsync(1500)

        // In parallel both answer at 1.5 s; one after another would need 3 s
        expect(finished).toBe(true)
        expect(await result).toEqual({
            SlowA: { covered: ['M1'], notCovered: [], errors: [] },
            SlowB: { covered: ['M2'], notCovered: [], errors: [] }
        })
    })
})
