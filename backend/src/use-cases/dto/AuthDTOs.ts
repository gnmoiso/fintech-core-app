export interface RegisterUserInputDTO {
  email: string;
  password: string;
  name: string;
}

export interface RegisterUserOutputDTO {
  id: string;
  email: string;
  name: string;
  createdAt: Date;
}

export interface LoginInputDTO {
  email: string;
  password: string;
}

export interface LoginOutputDTO {
  token: string;
  user: { id: string; email: string; name: string };
}
