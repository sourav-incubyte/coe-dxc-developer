import type { PayerClient } from './payerClient'

export async function check(memberId: string, payer: PayerClient): Promise<string> {
    return await payer.isCovered(memberId).then((v)=>{
        if(v==false){
            return 'not covered'
        }else{
            return 'covered'
        }
    })
}
