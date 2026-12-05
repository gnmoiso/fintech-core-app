import { AccountNotFoundError } from "../domain/exceptions/FinancialErrors";
import { AccountRepository } from "../domain/repositories/Repositories";
import { AccountOutputDTO, GetBalanceInputDTO } from "./dto/AccountDTOs";

export class UnfreezeAccountUseCase {

  constructor(private readonly accountRepository: AccountRepository) {}

  async execute(input: GetBalanceInputDTO): Promise<AccountOutputDTO> {
    const account = await this.accountRepository.findById(input.accountId);

    if (!account) {
      throw new AccountNotFoundError(input.accountId)
    }

    account.unfreeze();
    const saved = await this.accountRepository.save(account);

    return {
      id: saved.id,
      accountNumber: saved.accountNumber,
      balance: saved.balance,
      userId: saved.userId,
      status: saved.status,
      createdAt: saved.createdAt
    }
  }
}
