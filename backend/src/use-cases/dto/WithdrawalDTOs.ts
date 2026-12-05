export interface WithdrawalRequest {
  sourceAccountId: string;
  amount: number;
}

export interface WithdrawalResponse {
  transactionId: string;
  sourceAccountId: string;
  amount: number;
  executeAction: string;
}
