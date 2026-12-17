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
    for(const request of requests){
        const group = result[request.payer.name] ??= { covered: [], notCovered: [], errors: [] }
        try{
            const status = await check(request.memberId, request.payer)
            if(status == 'covered'){
                group.covered.push(request.memberId)
            }else{
                group.notCovered.push(request.memberId)
            }
        }catch(error){
            group.errors.push({ memberId: request.memberId, reason: (error as Error).message })
        }
    }
    return result
}
