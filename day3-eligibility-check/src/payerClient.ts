export interface PayerClient {
  isCovered(memberId: string): Promise<boolean>
}
