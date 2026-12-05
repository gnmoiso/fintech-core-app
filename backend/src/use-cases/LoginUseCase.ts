import { UserRepository } from "../domain/repositories/Repositories";
import { PasswordHasher, TokenService } from "../domain/services/Security";
import { InvalidCredentialsError } from "../domain/exceptions/AuthErrors";
import { LoginInputDTO, LoginOutputDTO } from "./dto/AuthDTOs";

export class LoginUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService
  ) {}

  async execute(input: LoginInputDTO): Promise<LoginOutputDTO> {
    const user = await this.userRepository.findByEmail(input.email.trim().toLowerCase());
    if (!user) throw new InvalidCredentialsError();

    const ok = await this.passwordHasher.compare(input.password, user.passwordHash);
    if (!ok) throw new InvalidCredentialsError();

    const token = this.tokenService.sign({ userId: user.id!, email: user.email });

    return {
      token,
      user: { id: user.id!, email: user.email, name: user.fullName },
    };
  }
}
