import { AccountRepository } from "../domain/repositories/Repositories";
import { AccountOutputDTO } from "./dto/AccountDTOs";

export class ListUserAccountsUseCase {
  constructor(private readonly accountRepository: AccountRepository) {}

  async execute(userId: string): Promise<AccountOutputDTO[]> {
    const accounts = await this.accountRepository.findByUserId(userId);
    return accounts.map((account) => ({
      id: account.id,
      accountNumber: account.accountNumber,
      balance: account.balance,
      userId: account.userId,
      status: account.status,
      createdAt: account.createdAt,
    }));
  }
}
