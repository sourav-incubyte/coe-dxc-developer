import type { PayerClient } from './payerClient'

export async function check(memberId: string, payer: PayerClient): Promise<string> {
    if(memberId==''||memberId==null){
        throw new Error('Empty Id')
    }
    return payer.isCovered(memberId).then((v)=>{
        if(v==false){
            return 'not covered'
        }else{
            return 'covered'
        }
    })
}
