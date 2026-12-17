import type { PayerClient } from './payerClient'

export async function check(memberId: string, payer: PayerClient): Promise<string> {
    if(memberId==''){
        throw new Error('Empty Id')
    }
    if(!/^M\d+$/.test(memberId)){
        throw new Error('Invalid Id')
    }
    // Rejects after 2 seconds; whichever of the payer and the timeout finishes first wins
    const timeout = new Promise<never>((_, reject)=>{
        setTimeout(()=>reject(new Error('Payer timed out')), 2000)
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
    })
}

export async function checkAll(requests: { memberId: string, payer: PayerClient }[]) {
    const result: Record<string, { covered: string[], notCovered: string[], errors: { memberId: string, reason: string }[] }> = {}
    // Start every check at once and wait until all have finished, failed ones included
    const outcomes = await Promise.allSettled(requests.map(request => check(request.memberId, request.payer)))
    requests.forEach((request, i) => {
        const group = result[request.payer.name] ??= { covered: [], notCovered: [], errors: [] }
        const outcome = outcomes[i]
        if(outcome.status == 'rejected'){
            group.errors.push({ memberId: request.memberId, reason: (outcome.reason as Error).message })
        }else if(outcome.value == 'covered'){
            group.covered.push(request.memberId)
        }else{
            group.notCovered.push(request.memberId)
        }
    })
    return result
}
