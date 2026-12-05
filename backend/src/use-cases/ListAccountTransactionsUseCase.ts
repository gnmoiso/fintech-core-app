import { Deposit, Transfer, Withdrawal } from "../domain/entities/Transaction";
import { TransactionRepository } from "../domain/repositories/Repositories";

export interface TransactionOutputDTO {
  id?: string;
  type: "DEPOSIT" | "WITHDRAWAL" | "TRANSFER";
  amount: number;
  status: string;
  description: string;
  sourceAccountId: string | null;
  destinationAccountId: string | null;
  createdAt: string;
}

export class ListAccountTransactionsUseCase {
  constructor(private readonly transactionRepository: TransactionRepository) {}

  async execute(accountId: string): Promise<TransactionOutputDTO[]> {
    const transactions = await this.transactionRepository.findByAccountId(accountId);

    return transactions
      .map((t): TransactionOutputDTO => {
        let type: TransactionOutputDTO["type"] = "TRANSFER";
        let sourceAccountId: string | null = null;
        let destinationAccountId: string | null = null;

        if (t instanceof Deposit) {
          type = "DEPOSIT";
          destinationAccountId = t.destinationAccount;
        } else if (t instanceof Withdrawal) {
          type = "WITHDRAWAL";
          sourceAccountId = t.sourceAccount;
        } else if (t instanceof Transfer) {
          sourceAccountId = t.sourceAccount;
          destinationAccountId = t.destinationAccount;
        }

        return {
          id: t.id,
          type,
          amount: t.amount.toNumber(),
          status: t.status,
          description: t.description,
          sourceAccountId,
          destinationAccountId,
          createdAt: t.createdAt.toISOString(),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}
