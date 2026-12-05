import Decimal from "decimal.js";
import { Deposit } from "../domain/entities/Transaction";
import { AccountFrozenError, AccountNotFoundError, InvalidAmountError } from "../domain/exceptions/FinancialErrors";
import { AccountRepository, TransactionRepository } from "../domain/repositories/Repositories";
import { DepositRequest, DepositResponse } from "./dto/DepositDTOs";

export class DepositUseCase {

  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly transactionRepository: TransactionRepository
  ) {}

  async execute(input: DepositRequest): Promise<DepositResponse> {
    if (input.amount < 0) {
      throw new InvalidAmountError("El monto de la operación debe ser mayor a cero.");
    }

    const destinationAccount = await this.accountRepository.findById(input.destinationAccountId);
    if (!destinationAccount) {
      throw new AccountNotFoundError(input.destinationAccountId);
    }

    if (destinationAccount.status === "FROZEN") {
      throw new AccountFrozenError(input.destinationAccountId);
    }

    destinationAccount.deposit(new Decimal(input.amount));
    await this.accountRepository.save(destinationAccount);

    const transaction = Deposit.create({
      amount: new Decimal(input.amount),
      status: "COMPLETED",
      description: `Depósito de ${input.amount} a la cuenta ${input.destinationAccountId}`,
      destinationAccountId: input.destinationAccountId,
      createdAt: new Date()
    });

    const savedTransaction = await this.transactionRepository.save(transaction);

    return {
      transactionId: savedTransaction.id!,
      destinationAccountId: input.destinationAccountId,
      amount: savedTransaction.amount.toNumber(),
      executeAction: savedTransaction.createdAt.toISOString()
    };
  }
}
