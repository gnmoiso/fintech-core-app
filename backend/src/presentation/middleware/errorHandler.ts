import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { DomainError, InvalidPropValueError } from "../../domain/exceptions/DomainError";
import {
  AccountFrozenError,
  AccountNotFoundError,
  InsufficientBalanceError,
  InvalidAmountError,
} from "../../domain/exceptions/FinancialErrors";
import {
  ForbiddenError,
  InvalidCredentialsError,
  UnauthorizedError,
  UserAlreadyExistsError,
} from "../../domain/exceptions/AuthErrors";

const statusFor = (error: unknown): number => {
  if (error instanceof ZodError) return 400;
  if (error instanceof InvalidPropValueError || error instanceof InvalidAmountError) return 400;
  if (error instanceof UnauthorizedError || error instanceof InvalidCredentialsError) return 401;
  if (error instanceof ForbiddenError) return 403;
  if (error instanceof AccountNotFoundError) return 404;
  if (error instanceof UserAlreadyExistsError || error instanceof AccountFrozenError) return 409;
  if (error instanceof InsufficientBalanceError) return 422;
  if (error instanceof DomainError) return 400;
  return 500;
};

export const notFoundHandler = (_req: Request, res: Response): void => {
  res.status(404).json({ status: "error", message: "Ruta no encontrada." });
};

export const errorHandler = (error: any, _req: Request, res: Response, _next: NextFunction): void => {
  if (error?.type === "entity.parse.failed") {
    res.status(400).json({ status: "error", message: "JSON inválido en el cuerpo de la petición." });
    return;
  }

  const status = statusFor(error);

  if (status === 500) {
    console.error(error);
    res.status(500).json({ status: "error", message: "Error interno del servidor." });
    return;
  }

  if (error instanceof ZodError) {
    res.status(400).json({
      status: "error",
      message: "Datos inválidos.",
      issues: error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    });
    return;
  }

  res.status(status).json({ status: "error", message: error.message });
};
