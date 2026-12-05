import { Transaction, Deposit, Withdrawal, Transfer } from "../../domain/entities/Transaction";
import { Transaction as PrismaTransaction, Prisma, TransactionType } from "../../generated/prisma/client";

export class TransactionMapper {

  public static toDomain(prismaTransaction : PrismaTransaction): Transaction {
    const props = {
      id: prismaTransaction.id,
          amount: prismaTransaction.amount,
          description: prismaTransaction.description ?? "",
          createdAt: prismaTransaction.createdAt,
          status: prismaTransaction.status,
    };
    switch(prismaTransaction.type) {
      case TransactionType.DEPOSIT:
        if (!prismaTransaction.destinationAccountId) {
          throw new Error("Inconsistencia en la DB: Deposito necesita destinationAccountId")
        }
        return Deposit.create({...props, destinationAccountId: prismaTransaction.destinationAccountId!});

      case TransactionType.WITHDRAWAL:
        if (!prismaTransaction.sourceAccountId) {
          throw new Error("Inconsistencia en la DB: Retiro necesita sourceAccountId")
        }
        return Withdrawal.create({...props, sourceAccountId: prismaTransaction.sourceAccountId! });

      case TransactionType.TRANSFER:
          if (!prismaTransaction.sourceAccountId || !prismaTransaction.destinationAccountId) {
          throw new Error("Inconsistencia en la DB: TYransferencia necesita sourceAccountId y destinationAccountId")
        }
        return Transfer.create({ 
          ...props, 
          sourceAccountId: prismaTransaction.sourceAccountId!,
          destinationAccountId: prismaTransaction.destinationAccountId!
        });
      default:
        throw new Error(`Tipo de transacción desconocido o corrupto en DB: ${prismaTransaction.type}`);
    }
  }

  public static toPersistence(transaction: Transaction): Prisma.TransactionUncheckedCreateInput {
    let type: TransactionType;
    let sourceAccountId: string | null = null;
    let destinationAccountId: string | null = null;

    if ( transaction instanceof Deposit) {
      type =  TransactionType.DEPOSIT;
      destinationAccountId = transaction.destinationAccount;
    } else if (transaction instanceof Withdrawal) {
      type = TransactionType.WITHDRAWAL;
      sourceAccountId = transaction.sourceAccount;
    } else if (transaction instanceof Transfer) {
      type = TransactionType.TRANSFER;
      sourceAccountId = transaction.sourceAccount;
      destinationAccountId = transaction.destinationAccount;
    } else {
      throw new Error("Instancia de transaccion inválida.");
    }

    return {
      id: transaction.id || undefined,
      amount: transaction.amount,
      description: transaction.description,
      type: type,
      status: transaction.status,
      createdAt: transaction.createdAt,
      sourceAccountId,
      destinationAccountId,
    };
  }
}