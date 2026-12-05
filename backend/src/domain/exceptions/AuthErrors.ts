import { DomainError } from './DomainError';

export class UserAlreadyExistsError extends DomainError {
  constructor(email: string) {
    super(`Ya existe un usuario con este correo electrónico: ${email}`);
  }
}

export class InvalidCredentialsError extends DomainError {
  constructor() {
    super('Correo o contraseña incorrectos.');
  }
}

export class UnauthorizedError extends DomainError {
  constructor(message = 'Token ausente o inválido.') {
    super(message);
  }
}

export class ForbiddenError extends DomainError {
  constructor(message = 'No tienes permiso para operar sobre este recurso.') {
    super(message);
  }
}
