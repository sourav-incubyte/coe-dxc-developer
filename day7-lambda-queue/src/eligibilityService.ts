import type { PayerClient } from './payerClient'

export async function check(memberId: string, payer: PayerClient): Promise<string> {
    if(memberId==''){
        throw new Error('Empty Id')
    }
    if(!/^M\d+$/.test(memberId)){
        throw new Error('Invalid Id')
    }
    // Rejects after 2 seconds; whichever of the payer and the timeout finishes first wins
    let timer: ReturnType<typeof setTimeout> | undefined
    const timeout = new Promise<never>((_, reject)=>{
        timer = setTimeout(()=>reject(new Error('Payer timed out')), 2000)
    })
    return Promise.race([payer.isCovered(memberId), timeout]).then((v)=>{
        // The network can send anything (e.g. an HTML error page), so check it is a real boolean
        if(typeof v !== 'boolean'){
            throw new Error('Invalid payer response')
        }
        if(v==false){
            return 'not covered'
        }else{
            return 'covered'
        }
    }).finally(()=>clearTimeout(timer))
}

export type CheckRequest = { memberId: string, payer: PayerClient }
export type PayerGroup = { covered: string[], notCovered: string[], errors: { memberId: string, reason: string }[] }

export async function checkAll(requests: CheckRequest[]): Promise<Record<string, PayerGroup>> {
    const result: Record<string, PayerGroup> = {}
    // Start every check at once and wait until all have finished, failed ones included
    const outcomes = await Promise.allSettled(requests.map(request => check(request.memberId, request.payer)))
    requests.forEach((request, i) => {
        const group = result[request.payer.name] ??= { covered: [], notCovered: [], errors: [] }
        const outcome = outcomes[i]
        if(outcome.status == 'rejected'){
            // A payer can reject with anything, not only an Error, so don't trust a cast
            const reason = outcome.reason instanceof Error ? outcome.reason.message : String(outcome.reason)
            group.errors.push({ memberId: request.memberId, reason })
        }else if(outcome.value == 'covered'){
            group.covered.push(request.memberId)
        }else{
            group.notCovered.push(request.memberId)
        }
    })
    return result
}
