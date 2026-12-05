import jwt from "jsonwebtoken";
import { TokenPayload, TokenService } from "../../domain/services/Security";
import { UnauthorizedError } from "../../domain/exceptions/AuthErrors";

export class JwtTokenService implements TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: jwt.SignOptions["expiresIn"] = "8h"
  ) {}

  sign(payload: TokenPayload): string {
    return jwt.sign(payload, this.secret, { expiresIn: this.expiresIn });
  }

  verify(token: string): TokenPayload {
    try {
      const decoded = jwt.verify(token, this.secret) as jwt.JwtPayload;
      return { userId: decoded.userId, email: decoded.email };
    } catch {
      throw new UnauthorizedError();
    }
  }
}
