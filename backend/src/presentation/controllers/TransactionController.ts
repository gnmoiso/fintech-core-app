import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { AccountRepository } from "../../domain/repositories/Repositories";
import { AccountNotFoundError } from "../../domain/exceptions/FinancialErrors";
import { DepositUseCase } from "../../use-cases/DepositUseCase";
import { WithdrawalUseCase } from "../../use-cases/WithdrawalUseCase";
import { TransferMoneyUseCase } from "../../use-cases/TransferMoneyUseCase";
import { assertOwnership } from "./AccountController";

const amount = z.number({ error: "El monto debe ser un número." })
  .positive("El monto debe ser mayor a cero.")
  .max(1_000_000_000, "Monto demasiado alto.");

const depositSchema = z.object({ accountId: z.string().uuid(), amount });
const withdrawSchema = z.object({ accountId: z.string().uuid(), amount });
const transferSchema = z.object({
  sourceAccountId: z.string().uuid(),
  // Se puede indicar la cuenta destino por su ID o por su número (ACC-XXXXXXXXXX)
  destinationAccountId: z.string().uuid().optional(),
  destinationAccountNumber: z.string().min(1).optional(),
  amount,
}).refine((v) => v.destinationAccountId || v.destinationAccountNumber, {
  message: "Debes indicar destinationAccountId o destinationAccountNumber.",
});

export class TransactionController {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly depositUseCase: DepositUseCase,
    private readonly withdrawalUseCase: WithdrawalUseCase,
    private readonly transferMoneyUseCase: TransferMoneyUseCase
  ) {}

  deposit = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = depositSchema.parse(req.body);
      await assertOwnership(this.accountRepository, input.accountId, req.user!.userId);
      const result = await this.depositUseCase.execute({
        destinationAccountId: input.accountId,
        amount: input.amount,
      });
      res.status(201).json({ status: "success", data: result });
    } catch (error) {
      next(error);
    }
  };

  withdraw = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = withdrawSchema.parse(req.body);
      await assertOwnership(this.accountRepository, input.accountId, req.user!.userId);
      const result = await this.withdrawalUseCase.execute({
        sourceAccountId: input.accountId,
        amount: input.amount,
      });
      res.status(201).json({ status: "success", data: result });
    } catch (error) {
      next(error);
    }
  };

  transfer = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = transferSchema.parse(req.body);
      await assertOwnership(this.accountRepository, input.sourceAccountId, req.user!.userId);

      let destinationAccountId = input.destinationAccountId;
      if (!destinationAccountId) {
        const destination = await this.accountRepository.findByAccountNumber(input.destinationAccountNumber!);
        if (!destination) throw new AccountNotFoundError(input.destinationAccountNumber!);
        destinationAccountId = destination.id!;
      }

      const result = await this.transferMoneyUseCase.execute({
        sourceAccountId: input.sourceAccountId,
        destinationAccountId,
        amount: input.amount,
      });
      res.status(201).json({ status: "success", data: result });
    } catch (error) {
      next(error);
    }
  };
}
