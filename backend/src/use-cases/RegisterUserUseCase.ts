import { UserRepository } from "../domain/repositories/Repositories";
import { User } from "../domain/entities/User"
import { PasswordHasher } from "../domain/services/Security";
import { UserAlreadyExistsError } from "../domain/exceptions/AuthErrors";
import { RegisterUserInputDTO, RegisterUserOutputDTO } from "./dto/AuthDTOs";

export class RegisterUserUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher
  ) {}

  async execute(input: RegisterUserInputDTO): Promise<RegisterUserOutputDTO> {
    const email = input.email.trim().toLowerCase();
    const existingUser = await this.userRepository.findByEmail(email);

    if (existingUser) {
      throw new UserAlreadyExistsError(email);
    }

    // 1. Encriptar password (bcrypt)
    const passwordHash = await this.passwordHasher.hash(input.password);

    // 2. Guardar usuario
    const user = User.create({
      fullName: input.name,
      email,
      passwordHash,
      createdAt: new Date(),
    });
    const saved = await this.userRepository.save(user);

    // 3. Devolver el DTO con la información
    return {
      id: saved.id!,
      email: saved.email,
      name: saved.fullName,
      createdAt: saved.createdAt,
    };
  }
}
