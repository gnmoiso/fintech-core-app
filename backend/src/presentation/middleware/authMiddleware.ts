import { NextFunction, Request, Response } from "express";
import { TokenService } from "../../domain/services/Security";
import { UnauthorizedError } from "../../domain/exceptions/AuthErrors";

declare global {
  namespace Express {
    interface Request {
      user?: { userId: string; email: string };
    }
  }
}

export const authMiddleware =
  (tokenService: TokenService) => (req: Request, _res: Response, next: NextFunction): void => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      return next(new UnauthorizedError());
    }
    try {
      req.user = tokenService.verify(header.slice(7));
      next();
    } catch (error) {
      next(error);
    }
  };
