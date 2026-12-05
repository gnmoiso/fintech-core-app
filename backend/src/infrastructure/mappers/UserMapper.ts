import { User } from "../../domain/entities/User";
import { User as PrismaUser, Prisma } from "../../generated/prisma/client";

export class UserMapper {
  public static toDomain(prismaUser: PrismaUser): User {
      return User.create({
      id: prismaUser.id,
      email: prismaUser.email,
      passwordHash: prismaUser.passwordHash,
      fullName: prismaUser.fullName,
      createdAt: prismaUser.createdAt
  });
  }

  public static toPersistence(domainUser: User): Prisma.UserUncheckedCreateInput {
    return {
      id: domainUser.id,
      email: domainUser.email,
      passwordHash: domainUser.passwordHash,
      fullName: domainUser.fullName,
      createdAt: domainUser.createdAt
    };
  }
}
