// URL base del backend. Se define en tiempo de build con VITE_API_URL.
export const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:3000").replace(/\/$/, "");

const TOKEN_KEY = "fintech_token";
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t: string | null) =>
  t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY);

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: options.method ?? "GET",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError("No se pudo conectar con el servidor.", 0);
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const issues = json?.issues?.map((i: { message: string }) => i.message).join(" ");
    throw new ApiError(issues || json?.message || `Error ${res.status}`, res.status);
  }
  return json?.data as T;
}

export interface User { id: string; email: string; name: string }
export interface Account { id: string; accountNumber: string; balance: string; status: "ACTIVE" | "FROZEN"; createdAt: string }
export interface Tx {
  id: string; type: "DEPOSIT" | "WITHDRAWAL" | "TRANSFER"; amount: number; status: string;
  description: string; sourceAccountId: string | null; destinationAccountId: string | null; createdAt: string;
}

export const api = {
  register: (body: { name: string; email: string; password: string }) =>
    request<User>("/api/auth/register", { method: "POST", body }),
  login: (body: { email: string; password: string }) =>
    request<{ token: string; user: User }>("/api/auth/login", { method: "POST", body }),
  accounts: () => request<Account[]>("/api/accounts"),
  createAccount: (initialBalance: number) =>
    request<Account>("/api/accounts", { method: "POST", body: { initialBalance } }),
  transactions: (accountId: string) => request<Tx[]>(`/api/accounts/${accountId}/transactions`),
  deposit: (accountId: string, amount: number) =>
    request("/api/transactions/deposit", { method: "POST", body: { accountId, amount } }),
  withdraw: (accountId: string, amount: number) =>
    request("/api/transactions/withdraw", { method: "POST", body: { accountId, amount } }),
  transfer: (sourceAccountId: string, destinationAccountNumber: string, amount: number) =>
    request("/api/transactions/transfer", { method: "POST", body: { sourceAccountId, destinationAccountNumber, amount } }),
  freeze: (accountId: string) =>
    request<Account>(`/api/accounts/${accountId}/freeze`, { method: "POST" }),
  unfreeze: (accountId: string) =>
    request<Account>(`/api/accounts/${accountId}/unfreeze`, { method: "POST" }),
};
