import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, type Account, type Tx } from "../api";
import { useAuth } from "../auth";

const money = (v: string | number) =>
  Number(v).toLocaleString("es-CO", { style: "currency", currency: "USD" });

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [txs, setTxs] = useState<Tx[]>([]);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  const [initial, setInitial] = useState("0");
  const [depositAmount, setDepositAmount] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferTo, setTransferTo] = useState("");

  const selected = accounts.find((a) => a.id === selectedId);

  const loadAccounts = useCallback(async () => {
    const list = await api.accounts();
    setAccounts(list);
    setSelectedId((cur) => (list.some((a) => a.id === cur) ? cur : list[0]?.id ?? ""));
  }, []);

  const loadTxs = useCallback(async (id: string) => {
    setTxs(id ? await api.transactions(id) : []);
  }, []);

  useEffect(() => {
    loadAccounts().catch((e) => setMessage({ type: "error", text: e.message }));
  }, [loadAccounts]);

  useEffect(() => {
    loadTxs(selectedId).catch((e) => setMessage({ type: "error", text: e.message }));
  }, [selectedId, loadTxs]);

  const run = async (action: () => Promise<unknown>, okText: string, reset?: () => void) => {
    setMessage(null);
    try {
      await action();
      reset?.();
      setMessage({ type: "ok", text: okText });
      await loadAccounts();
      await loadTxs(selectedId);
    } catch (e) {
      setMessage({ type: "error", text: (e as Error).message });
    }
  };

  const createAccount = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      const acc = await api.createAccount(Number(initial || 0));
      setSelectedId(acc.id);
    }, "Cuenta creada.", () => setInitial("0"));
  };

  const deposit = (e: FormEvent) => {
    e.preventDefault();
    run(() => api.deposit(selectedId, Number(depositAmount)), "Depósito realizado.", () => setDepositAmount(""));
  };

  const withdraw = (e: FormEvent) => {
    e.preventDefault();
    run(() => api.withdraw(selectedId, Number(withdrawAmount)), "Retiro realizado.", () => setWithdrawAmount(""));
  };

  const transfer = (e: FormEvent) => {
    e.preventDefault();
    run(
      () => api.transfer(selectedId, transferTo.trim(), Number(transferAmount)),
      "Transferencia realizada.",
      () => { setTransferAmount(""); setTransferTo(""); }
    );
  };

  const toggleAccountStatus = () => {
    if (!selected) return;
    if (selected.status === "FROZEN") {
      run(() => api.unfreeze(selected.id), "Cuenta habilitada.");
    } else {
      run(() => api.freeze(selected.id), "Cuenta deshabilitada.");
    }
  };

  const statusLabel = (status: Account["status"]) =>
    status === "ACTIVE" ? "Habilitada" : "Deshabilitada";

  const frozen = selected?.status === "FROZEN";

  return (
    <div className="dashboard">
      <header>
        <h1>Fintech Core</h1>
        <div>
          <span className="muted">{user?.name} ({user?.email})</span>
          <button className="secondary" onClick={logout}>Cerrar sesión</button>
        </div>
      </header>

      {message && <p className={message.type === "ok" ? "success" : "error"} role="status">{message.text}</p>}

      <section className="card">
        <h2>Mis cuentas</h2>
        {accounts.length === 0 && <p className="muted">Aún no tienes cuentas. Crea la primera abajo.</p>}
        <div className="accounts">
          {accounts.map((a) => (
            <button
              key={a.id}
              className={`account ${a.id === selectedId ? "active" : ""}`}
              onClick={() => setSelectedId(a.id)}
            >
              <strong>{a.accountNumber}</strong>
              <span className="balance">{money(a.balance)}</span>
              <span className={`badge ${a.status === "ACTIVE" ? "badge-ok" : "badge-off"}`}>
                {statusLabel(a.status)}
              </span>
            </button>
          ))}
        </div>
        <form className="inline" onSubmit={createAccount}>
          {accounts.length === 0 && (
            <label>Saldo inicial
              <input type="number" min="0" step="0.01" value={initial} onChange={(e) => setInitial(e.target.value)} />
            </label>
          )}
          <button>Crear cuenta</button>
        </form>
      </section>

      {selected && (
        <>
          <section className="card account-status">
            <div>
              <h2>Cuenta {selected.accountNumber}</h2>
              <span className={`badge ${selected.status === "ACTIVE" ? "badge-ok" : "badge-off"}`}>
                {statusLabel(selected.status)}
              </span>
            </div>
            <button
              type="button"
              className={selected.status === "ACTIVE" ? "danger" : undefined}
              onClick={toggleAccountStatus}
            >
              {selected.status === "FROZEN" ? "Habilitar cuenta" : "Deshabilitar cuenta"}
            </button>
          </section>

          {frozen && (
            <p className="muted notice" role="status">
              Esta cuenta está deshabilitada. Habilítala para depositar, retirar o transferir.
            </p>
          )}

          <section className="grid">
            <form className="card" onSubmit={deposit}>
              <h3>Depositar</h3>
              <input type="number" min="0.01" step="0.01" placeholder="Monto" value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)} required disabled={frozen} />
              <button disabled={frozen}>Depositar</button>
            </form>
            <form className="card" onSubmit={withdraw}>
              <h3>Retirar</h3>
              <input type="number" min="0.01" step="0.01" placeholder="Monto" value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)} required disabled={frozen} />
              <button disabled={frozen}>Retirar</button>
            </form>
            <form className="card" onSubmit={transfer}>
              <h3>Transferir</h3>
              <input placeholder="Número de cuenta destino (ACC-...)" value={transferTo}
                onChange={(e) => setTransferTo(e.target.value)} required disabled={frozen} />
              <input type="number" min="0.01" step="0.01" placeholder="Monto" value={transferAmount}
                onChange={(e) => setTransferAmount(e.target.value)} required disabled={frozen} />
              <button disabled={frozen}>Transferir</button>
            </form>
          </section>

          <section className="card">
            <h2>Movimientos de {selected.accountNumber}</h2>
            {txs.length === 0 ? <p className="muted">Sin movimientos todavía.</p> : (
              <table>
                <thead><tr><th>Fecha</th><th>Tipo</th><th>Monto</th><th>Estado</th><th>Detalle</th></tr></thead>
                <tbody>
                  {txs.map((t) => {
                    const incoming = t.destinationAccountId === selected.id;
                    return (
                      <tr key={t.id}>
                        <td>{new Date(t.createdAt).toLocaleString()}</td>
                        <td>{t.type === "DEPOSIT" ? "Depósito" : t.type === "WITHDRAWAL" ? "Retiro" : "Transferencia"}</td>
                        <td className={incoming ? "pos" : "neg"}>{incoming ? "+" : "-"}{money(t.amount)}</td>
                        <td>{t.status === "COMPLETED" ? "Completada" : t.status}</td>
                        <td>{t.description}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </section>
        </>
      )}
    </div>
  );
}
