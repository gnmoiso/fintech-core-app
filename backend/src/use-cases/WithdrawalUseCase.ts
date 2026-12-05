import Decimal from "decimal.js";
import { Withdrawal } from "../domain/entities/Transaction";
import { AccountFrozenError, AccountNotFoundError, InsufficientBalanceError, InvalidAmountError } from "../domain/exceptions/FinancialErrors";
import { AccountRepository, TransactionRepository } from "../domain/repositories/Repositories";
import { WithdrawalRequest, WithdrawalResponse } from "./dto/WithdrawalDTOs";

export class WithdrawalUseCase {

  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly transactionRepository: TransactionRepository
  ) {}

  async execute(input: WithdrawalRequest): Promise<WithdrawalResponse> {
    if (input.amount < 0) {
      throw new InvalidAmountError("El monto de la operación debe ser mayor a cero.");
    }

    const sourceAccount = await this.accountRepository.findById(input.sourceAccountId);
    if (!sourceAccount) {
      throw new AccountNotFoundError(input.sourceAccountId);
    }

    if (sourceAccount.status === "FROZEN") {
      throw new AccountFrozenError(input.sourceAccountId);
    }

    if (sourceAccount.balance.lessThan(input.amount)) {
      throw new InsufficientBalanceError(input.sourceAccountId);
    }

    sourceAccount.withdraw(new Decimal(input.amount));
    await this.accountRepository.save(sourceAccount);

    const transaction = Withdrawal.create({
      amount: new Decimal(input.amount),
      status: "COMPLETED",
      description: `Retiro de ${input.amount} desde la cuenta ${input.sourceAccountId}`,
      sourceAccountId: input.sourceAccountId,
      createdAt: new Date()
    });

    const savedTransaction = await this.transactionRepository.save(transaction);

    return {
      transactionId: savedTransaction.id!,
      sourceAccountId: input.sourceAccountId,
      amount: savedTransaction.amount.toNumber(),
      executeAction: savedTransaction.createdAt.toISOString()
    };
  }
}
