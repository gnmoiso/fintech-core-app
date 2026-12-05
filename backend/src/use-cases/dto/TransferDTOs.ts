export interface TransferMoneyRequest {
  sourceAccountId: string;
  destinationAccountId: string;
  amount: number;
}

export interface TransferMoneyResponse {
  transactionId: string;
  sourceAccountId: string;
  destinationAccountId: string;
  amount: number;
  executeAction: string;
}