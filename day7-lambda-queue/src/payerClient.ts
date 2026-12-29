export interface PayerClient {
  name: string
  isCovered(memberId: string): Promise<boolean>
}
