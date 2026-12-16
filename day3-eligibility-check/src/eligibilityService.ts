import type { PayerClient } from './payerClient'

export async function check(memberId: string, payer: PayerClient): Promise<string> {
    if(memberId==''||memberId==null){
        throw new Error('Empty Id')
    }
    if(!/^M\d+$/.test(memberId)){
        throw new Error('Invalid Id')
    }
    return payer.isCovered(memberId).then((v)=>{
        if(v==false){
            return 'not covered'
        }else{
            return 'covered'
        }
    })
}
