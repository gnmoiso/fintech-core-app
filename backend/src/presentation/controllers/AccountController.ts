import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { AccountRepository } from "../../domain/repositories/Repositories";
import { Account } from "../../domain/entities/Account";
import { AccountNotFoundError } from "../../domain/exceptions/FinancialErrors";
import { ForbiddenError } from "../../domain/exceptions/AuthErrors";
import { CreateAccountUseCase } from "../../use-cases/CreateAccountUseCase";
import { GetBalanceUseCase } from "../../use-cases/GetBalanceUseCase";
import { ListUserAccountsUseCase } from "../../use-cases/ListUserAccountsUseCase";
import { ListAccountTransactionsUseCase } from "../../use-cases/ListAccountTransactionsUseCase";
import { FreezeAccountUseCase } from "../../use-cases/FreezeAccountUseCase";
import { UnfreezeAccountUseCase } from "../../use-cases/UnfreezeAccountUseCase";

const createAccountSchema = z.object({
  initialBalance: z.number().min(0, "El saldo inicial no puede ser negativo.").max(1_000_000_000).optional(),
});

const idSchema = z.string().uuid("ID de cuenta inválido.");

export const assertOwnership = async (
  accountRepository: AccountRepository,
  accountId: string,
  userId: string
): Promise<Account> => {
  idSchema.parse(accountId);
  const account = await accountRepository.findById(accountId);
  if (!account) throw new AccountNotFoundError(accountId);
  if (account.userId !== userId) throw new ForbiddenError();
  return account;
};

export class AccountController {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly createAccountUseCase: CreateAccountUseCase,
    private readonly getBalanceUseCase: GetBalanceUseCase,
    private readonly listUserAccountsUseCase: ListUserAccountsUseCase,
    private readonly listAccountTransactionsUseCase: ListAccountTransactionsUseCase,
    private readonly freezeAccountUseCase: FreezeAccountUseCase,
    private readonly unfreezeAccountUseCase: UnfreezeAccountUseCase
  ) {}

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = createAccountSchema.parse(req.body ?? {});
      const result = await this.createAccountUseCase.execute({
        userId: req.user!.userId,
        initialBalance: input.initialBalance,
      });
      res.status(201).json({ status: "success", data: result });
    } catch (error) {
      next(error);
    }
  };

  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.listUserAccountsUseCase.execute(req.user!.userId);
      res.json({ status: "success", data: result });
    } catch (error) {
      next(error);
    }
  };

  balance = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const accountId = String(req.params.id);
      await assertOwnership(this.accountRepository, accountId, req.user!.userId);
      const result = await this.getBalanceUseCase.execute({ accountId });
      res.json({ status: "success", data: result });
    } catch (error) {
      next(error);
    }
  };

  transactions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const accountId = String(req.params.id);
      await assertOwnership(this.accountRepository, accountId, req.user!.userId);
      const result = await this.listAccountTransactionsUseCase.execute(accountId);
      res.json({ status: "success", data: result });
    } catch (error) {
      next(error);
    }
  };

  freeze = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const accountId = String(req.params.id);
      await assertOwnership(this.accountRepository, accountId, req.user!.userId);
      const result = await this.freezeAccountUseCase.execute({ accountId });
      res.json({ status: "success", data: result });
    } catch (error) {
      next(error);
    }
  };

  unfreeze = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const accountId = String(req.params.id);
      await assertOwnership(this.accountRepository, accountId, req.user!.userId);
      const result = await this.unfreezeAccountUseCase.execute({ accountId });
      res.json({ status: "success", data: result });
    } catch (error) {
      next(error);
    }
  };
}
