import 'dotenv/config'
import express, { Application } from "express";
import cors from 'cors';
import { PrismaClient } from "../../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

import { AuthController } from "./AuthController";
import { AccountController } from "./AccountController";
import { TransactionController } from "./TransactionController";
import { authMiddleware } from "../middleware/authMiddleware";
import { errorHandler, notFoundHandler } from "../middleware/errorHandler";

import { RegisterUserUseCase } from "../../use-cases/RegisterUserUseCase";
import { LoginUseCase } from "../../use-cases/LoginUseCase";
import { CreateAccountUseCase } from "../../use-cases/CreateAccountUseCase";
import { GetBalanceUseCase } from "../../use-cases/GetBalanceUseCase";
import { ListUserAccountsUseCase } from "../../use-cases/ListUserAccountsUseCase";
import { ListAccountTransactionsUseCase } from "../../use-cases/ListAccountTransactionsUseCase";
import { FreezeAccountUseCase } from "../../use-cases/FreezeAccountUseCase";
import { UnfreezeAccountUseCase } from "../../use-cases/UnfreezeAccountUseCase";
import { DepositUseCase } from "../../use-cases/DepositUseCase";
import { WithdrawalUseCase } from "../../use-cases/WithdrawalUseCase";
import { TransferMoneyUseCase } from "../../use-cases/TransferMoneyUseCase";

import { PrismaUserRepository } from "../../infrastructure/repositories/PrismaUserRepository";
import { PrismaAccountRepository } from "../../infrastructure/repositories/PrismaAccountRepository";
import { PrismaTransactionRepository } from "../../infrastructure/repositories/prismaTransactionRepository";
import { BcryptPasswordHasher } from "../../infrastructure/security/BcryptPasswordHasher";
import { JwtTokenService } from "../../infrastructure/security/JwtTokenService";

export const createApp = (): Application => {
  const app = express();

  // CORS_ORIGIN: lista separada por comas (ej. https://mi-front.vercel.app). Vacío = cualquier origen.
  const origins = (process.env.CORS_ORIGIN ?? "").split(",").map((o) => o.trim()).filter(Boolean);
  app.use(cors(origins.length ? { origin: origins } : undefined));
  app.use(express.json());

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error("Falta la variable de entorno JWT_SECRET.");
  }

  // Database
  const prisma = new PrismaClient({
    adapter: new PrismaPg({
      connectionString: process.env.DATABASE_URL
    })
  });

  // Servicios de seguridad
  const passwordHasher = new BcryptPasswordHasher();
  const tokenService = new JwtTokenService(jwtSecret, (process.env.JWT_EXPIRES_IN ?? "8h") as any);

  // Repositorios
  const userRepository = new PrismaUserRepository(prisma);
  const accountRepository = new PrismaAccountRepository(prisma);
  const transactionRepository = new PrismaTransactionRepository(prisma);

  // Casos de uso
  const registerUserUseCase = new RegisterUserUseCase(userRepository, passwordHasher);
  const loginUseCase = new LoginUseCase(userRepository, passwordHasher, tokenService);
  const createAccountUseCase = new CreateAccountUseCase(accountRepository);
  const getBalanceUseCase = new GetBalanceUseCase(accountRepository);
  const listUserAccountsUseCase = new ListUserAccountsUseCase(accountRepository);
  const listAccountTransactionsUseCase = new ListAccountTransactionsUseCase(transactionRepository);
  const freezeAccountUseCase = new FreezeAccountUseCase(accountRepository);
  const unfreezeAccountUseCase = new UnfreezeAccountUseCase(accountRepository);
  const depositUseCase = new DepositUseCase(accountRepository, transactionRepository);
  const withdrawalUseCase = new WithdrawalUseCase(accountRepository, transactionRepository);
  const transferMoneyUseCase = new TransferMoneyUseCase(accountRepository);

  // Controladores
  const authController = new AuthController(registerUserUseCase, loginUseCase);
  const accountController = new AccountController(
    accountRepository,
    createAccountUseCase,
    getBalanceUseCase,
    listUserAccountsUseCase,
    listAccountTransactionsUseCase,
    freezeAccountUseCase,
    unfreezeAccountUseCase
  );
  const transactionController = new TransactionController(
    accountRepository,
    depositUseCase,
    withdrawalUseCase,
    transferMoneyUseCase
  );

  // Health check (usado por Docker, Render, Railway, etc.)
  const health = async (_req: express.Request, res: express.Response) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.status(200).json({ status: "ok", database: "up", uptime: process.uptime() });
    } catch {
      res.status(503).json({ status: "error", database: "down" });
    }
  };
  app.get('/health', health);
  app.get('/api/health', health);

  // Rutas públicas
  app.post('/api/auth/register', authController.register);
  app.post('/api/auth/login', authController.login);

  // Rutas protegidas (JWT)
  const auth = authMiddleware(tokenService);
  app.post('/api/accounts', auth, accountController.create);
  app.get('/api/accounts', auth, accountController.list);
  app.get('/api/accounts/:id', auth, accountController.balance);
  app.get('/api/accounts/:id/transactions', auth, accountController.transactions);
  app.post('/api/accounts/:id/freeze', auth, accountController.freeze);
  app.post('/api/accounts/:id/unfreeze', auth, accountController.unfreeze);

  app.post('/api/transactions/deposit', auth, transactionController.deposit);
  app.post('/api/transactions/withdraw', auth, transactionController.withdraw);
  app.post('/api/transactions/transfer', auth, transactionController.transfer);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
