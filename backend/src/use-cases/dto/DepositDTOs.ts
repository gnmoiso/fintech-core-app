export interface DepositRequest {
  destinationAccountId: string;
  amount: number;
}

export interface DepositResponse {
  transactionId: string;
  destinationAccountId: string;
  amount: number;
  executeAction: string;
}
