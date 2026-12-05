import { Request, Response, NextFunction} from "express";
import { z } from "zod";
import { RegisterUserUseCase } from "../../use-cases/RegisterUserUseCase";
import { LoginUseCase } from "../../use-cases/LoginUseCase";

const registerSchema = z.object({
  name: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres."),
  email: z.string().trim().email("Correo electrónico inválido."),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres."),
});

const loginSchema = z.object({
  email: z.string().trim().email("Correo electrónico inválido."),
  password: z.string().min(1, "La contraseña es obligatoria."),
});

export class AuthController {
  
  constructor(
    private readonly registerUserUseCase: RegisterUserUseCase,
    private readonly loginUseCase: LoginUseCase
  ) {}

  register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {
      const input = registerSchema.parse(req.body);
      const result = await this.registerUserUseCase.execute(input);
      res.status(201).json({
        status: 'success',
        data: result
      });
    }catch (error) {
      next(error);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = loginSchema.parse(req.body);
      const result = await this.loginUseCase.execute(input);
      res.status(200).json({
        status: 'success',
        data: result
      });
    } catch (error) {
      next(error);
    }
  };

}
