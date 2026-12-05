import { email } from "zod";
import { User } from "../../domain/entities/User";
import { UserRepository } from "../../domain/repositories/Repositories";
import { PrismaClient } from "../../generated/prisma/client";
import { UserMapper } from "../mappers/UserMapper";

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async save(user: User): Promise<User> {
    const data = UserMapper.toPersistence(user);

    const prismaUser = user.id
      ? await this.prisma.user.update({
          where: { id: user.id },
          data: {
            email: user.email,
            passwordHash: user.passwordHash,
            fullName: user.fullName,
          },
        })
      : await this.prisma.user.create({ data });

    return UserMapper.toDomain(prismaUser);
  }

  async findById(id: string): Promise<User | null> {
    const prismaUser = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!prismaUser) return null;

    return UserMapper.toDomain(prismaUser);
  }

  async findByEmail(email: string): Promise<User | null> {
    const prismaUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!prismaUser) return null;

    return UserMapper.toDomain(prismaUser);
  }
}
