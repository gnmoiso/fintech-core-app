import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { api, type Account, type Tx } from "../api";
import { useAuth } from "../auth";
import Logo from "../components/Logo";

const money = (v: string | number) =>
  Number(v).toLocaleString("es-CO", { style: "currency", currency: "USD", minimumFractionDigits: 2 });

const maskAccount = (num: string) => {
  const digits = num.replace(/^ACC-/, "");
  if (digits.length <= 4) return num;
  return `ACC-••••${digits.slice(-4)}`;
};

const greeting = (name: string) => {
  const hour = new Date().getHours();
  const hello = hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches";
  const first = name.trim().split(/\s+/)[0] || name;
  return `${hello}, ${first}`;
};

const statusLabel = (status: Account["status"]) =>
  status === "ACTIVE" ? "Habilitada" : "Deshabilitada";

const txTypeLabel = (type: Tx["type"]) =>
  type === "DEPOSIT" ? "Depósito" : type === "WITHDRAWAL" ? "Retiro" : "Transferencia";

type Tab = "deposit" | "withdraw" | "transfer";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [txs, setTxs] = useState<Tx[]>([]);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [loadingTxs, setLoadingTxs] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<Tab>("deposit");
  const [copied, setCopied] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [createError, setCreateError] = useState("");

  const [initial, setInitial] = useState("0");
  const [depositAmount, setDepositAmount] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferTo, setTransferTo] = useState("");

  const selected = accounts.find((a) => a.id === selectedId);
  const frozen = selected?.status === "FROZEN";
  const total = useMemo(
    () => accounts.reduce((sum, a) => sum + Number(a.balance), 0),
    [accounts]
  );

  const loadAccounts = useCallback(async () => {
    const list = await api.accounts();
    setAccounts(list);
    setSelectedId((cur) => (list.some((a) => a.id === cur) ? cur : list[0]?.id ?? ""));
  }, []);

  const loadTxs = useCallback(async (id: string) => {
    if (!id) {
      setTxs([]);
      return;
    }
    setLoadingTxs(true);
    try {
      setTxs(await api.transactions(id));
    } finally {
      setLoadingTxs(false);
    }
  }, []);

  useEffect(() => {
    setLoadingAccounts(true);
    loadAccounts()
      .catch((e) => setMessage({ type: "error", text: e.message }))
      .finally(() => setLoadingAccounts(false));
  }, [loadAccounts]);

  useEffect(() => {
    loadTxs(selectedId).catch((e) => setMessage({ type: "error", text: e.message }));
  }, [selectedId, loadTxs]);

  const run = async (action: () => Promise<unknown>, okText: string, reset?: () => void) => {
    setMessage(null);
    setBusy(true);
    try {
      await action();
      reset?.();
      setMessage({ type: "ok", text: okText });
      await loadAccounts();
      await loadTxs(selectedId);
    } catch (e) {
      setMessage({ type: "error", text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const openCreate = () => {
    setInitial("0");
    setCreateError("");
    setShowCreate(true);
  };

  const closeCreate = () => {
    if (busy) return;
    setShowCreate(false);
    setInitial("0");
    setCreateError("");
  };

  const createAccount = (e: FormEvent) => {
    e.preventDefault();
    const amount = Number(initial === "" ? 0 : initial);
    if (!Number.isFinite(amount) || amount < 0) {
      setCreateError("El saldo inicial no puede ser negativo.");
      return;
    }
    setCreateError("");
    run(async () => {
      const acc = await api.createAccount(amount);
      setSelectedId(acc.id);
    }, "Cuenta creada.", () => {
      setInitial("0");
      setShowCreate(false);
      setCreateError("");
    });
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

  const copyNumber = async () => {
    if (!selected) return;
    try {
      await navigator.clipboard.writeText(selected.accountNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setMessage({ type: "error", text: "No se pudo copiar el número de cuenta." });
    }
  };

  useEffect(() => {
    if (!showCreate) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCreate();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showCreate, busy]);

  return (
    <div className="app-shell">
      <header className="topbar">
        <Logo variant="light" compact />
        <div className="topbar-user">
          <div className="user-meta">
            <strong>{user?.name}</strong>
            <span>{user?.email}</span>
          </div>
          <button className="btn-ghost" onClick={logout}>Cerrar sesión</button>
        </div>
      </header>

      <main className="dashboard">
        <div className="dashboard-head">
          <div>
            <h1>{user ? greeting(user.name) : "Mis cuentas"}</h1>
            <p className="muted">Resumen de tus productos y movimientos.</p>
          </div>
          <article className="summary-card">
            <span className="summary-label">Saldo total</span>
            <strong className="summary-amount">{money(total)}</strong>
            <span className="muted">{accounts.length === 1 ? "1 cuenta" : `${accounts.length} cuentas`}</span>
          </article>
        </div>

        {message && (
          <p className={`alert ${message.type === "ok" ? "success" : "error"}`} role="status">
            {message.text}
            <button type="button" className="alert-close" onClick={() => setMessage(null)} aria-label="Cerrar">×</button>
          </p>
        )}

        <section className="panel">
          <div className="panel-head">
            <h2>Mis cuentas</h2>
          </div>

          {loadingAccounts ? (
            <div className="skeleton-row" aria-busy="true">
              <div className="skeleton card-skel" />
              <div className="skeleton card-skel" />
            </div>
          ) : accounts.length === 0 ? (
            <div className="empty-state">
              <p>Aún no tienes cuentas. Crea la primera para comenzar a operar.</p>
            </div>
          ) : (
            <div className="accounts">
              {accounts.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  className={`account-card ${a.id === selectedId ? "active" : ""} ${a.status === "FROZEN" ? "frozen" : ""}`}
                  onClick={() => setSelectedId(a.id)}
                >
                  <div className="account-card-top">
                    <span className="account-kind">Cuenta de ahorros</span>
                    <span className={`badge ${a.status === "ACTIVE" ? "badge-ok" : "badge-off"}`}>
                      {statusLabel(a.status)}
                    </span>
                  </div>
                  <span className="account-mask">{maskAccount(a.accountNumber)}</span>
                  <span className="account-label">Saldo disponible</span>
                  <span className="balance">{money(a.balance)}</span>
                </button>
              ))}
            </div>
          )}

          <div className="create-account">
            <button
              type="button"
              className={accounts.length === 0 ? "btn-primary" : "btn-secondary"}
              onClick={openCreate}
              disabled={busy && !showCreate}
            >
              {accounts.length === 0 ? "Crear cuenta" : "Nueva cuenta"}
            </button>
          </div>
        </section>

        {selected && (
          <>
            <section className="panel account-detail">
              <div className="account-detail-main">
                <div>
                  <h2>Cuenta seleccionada</h2>
                  <p className="account-full">
                    <span className="account-mask-lg">{maskAccount(selected.accountNumber)}</span>
                    <span className="account-complete">N.º {selected.accountNumber}</span>
                    <button type="button" className="btn-link" onClick={copyNumber}>
                      {copied ? "Número copiado" : "Copiar número"}
                    </button>
                  </p>
                  <p className="detail-balance">{money(selected.balance)}</p>
                </div>
                <div className="account-detail-actions">
                  <span className={`badge ${selected.status === "ACTIVE" ? "badge-ok" : "badge-off"}`}>
                    {statusLabel(selected.status)}
                  </span>
                  <button
                    type="button"
                    className={selected.status === "ACTIVE" ? "btn-danger" : "btn-primary"}
                    onClick={toggleAccountStatus}
                    disabled={busy}
                  >
                    {selected.status === "FROZEN" ? "Habilitar cuenta" : "Deshabilitar cuenta"}
                  </button>
                </div>
              </div>
            </section>

            {frozen && (
              <p className="alert warning" role="status">
                Esta cuenta está deshabilitada. Habilítala para depositar, retirar o transferir.
              </p>
            )}

            <section className="panel">
              <div className="panel-head">
                <h2>Operaciones</h2>
              </div>
              <div className="tabs" role="tablist" aria-label="Operaciones">
                <button type="button" role="tab" aria-selected={tab === "deposit"} className={tab === "deposit" ? "active" : ""} onClick={() => setTab("deposit")}>Depositar</button>
                <button type="button" role="tab" aria-selected={tab === "withdraw"} className={tab === "withdraw" ? "active" : ""} onClick={() => setTab("withdraw")}>Retirar</button>
                <button type="button" role="tab" aria-selected={tab === "transfer"} className={tab === "transfer" ? "active" : ""} onClick={() => setTab("transfer")}>Transferir</button>
              </div>

              {tab === "deposit" && (
                <form className="op-form" onSubmit={deposit}>
                  <label>Monto a depositar
                    <input type="number" min="0.01" step="0.01" placeholder="0,00" value={depositAmount}
                      onChange={(e) => setDepositAmount(e.target.value)} required disabled={frozen || busy} />
                  </label>
                  <button className="btn-primary" disabled={frozen || busy}>{busy ? "Procesando..." : "Depositar"}</button>
                </form>
              )}
              {tab === "withdraw" && (
                <form className="op-form" onSubmit={withdraw}>
                  <label>Monto a retirar
                    <input type="number" min="0.01" step="0.01" placeholder="0,00" value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(e.target.value)} required disabled={frozen || busy} />
                  </label>
                  <button className="btn-primary" disabled={frozen || busy}>{busy ? "Procesando..." : "Retirar"}</button>
                </form>
              )}
              {tab === "transfer" && (
                <form className="op-form" onSubmit={transfer}>
                  <label>Número de cuenta destino
                    <input placeholder="ACC-…" value={transferTo}
                      onChange={(e) => setTransferTo(e.target.value)} required disabled={frozen || busy} />
                  </label>
                  <label>Monto a transferir
                    <input type="number" min="0.01" step="0.01" placeholder="0,00" value={transferAmount}
                      onChange={(e) => setTransferAmount(e.target.value)} required disabled={frozen || busy} />
                  </label>
                  <button className="btn-primary" disabled={frozen || busy}>{busy ? "Procesando..." : "Transferir"}</button>
                </form>
              )}
            </section>

            <section className="panel">
              <div className="panel-head">
                <h2>Movimientos</h2>
                <span className="muted">Extracto de {maskAccount(selected.accountNumber)}</span>
              </div>
              {loadingTxs ? (
                <p className="muted">Cargando movimientos...</p>
              ) : txs.length === 0 ? (
                <div className="empty-state">
                  <p>Sin movimientos todavía.</p>
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="statement">
                    <thead>
                      <tr>
                        <th>Fecha</th>
                        <th>Tipo</th>
                        <th>Monto</th>
                        <th>Estado</th>
                        <th>Detalle</th>
                      </tr>
                    </thead>
                    <tbody>
                      {txs.map((t) => {
                        const incoming = t.destinationAccountId === selected.id;
                        return (
                          <tr key={t.id}>
                            <td>{new Date(t.createdAt).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" })}</td>
                            <td>
                              <span className={`tx-type ${t.type.toLowerCase()}`}>
                                <TxIcon type={t.type} incoming={incoming} />
                                {txTypeLabel(t.type)}
                              </span>
                            </td>
                            <td className={incoming ? "pos" : "neg"}>{incoming ? "+" : "−"}{money(t.amount)}</td>
                            <td>
                              <span className={`chip ${t.status === "COMPLETED" ? "chip-ok" : "chip-muted"}`}>
                                {t.status === "COMPLETED" ? "Completada" : t.status}
                              </span>
                            </td>
                            <td className="detail">{t.description}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {showCreate && (
        <div className="modal-backdrop" onClick={closeCreate} role="presentation">
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-account-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="create-account-title">Nueva cuenta</h2>
            <p className="muted lead">Indica el saldo inicial con el que quieres abrir la cuenta. Puede ser 0.</p>
            {createError && <p className="alert error" role="alert">{createError}</p>}
            <form className="modal-form" onSubmit={createAccount}>
              <label>Saldo inicial
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  max="1000000000"
                  value={initial}
                  onChange={(e) => { setInitial(e.target.value); setCreateError(""); }}
                  autoFocus
                />
              </label>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={closeCreate} disabled={busy}>Cancelar</button>
                <button type="submit" className="btn-primary" disabled={busy}>{busy ? "Creando..." : "Crear cuenta"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function TxIcon({ type, incoming }: { type: Tx["type"]; incoming: boolean }) {
  if (type === "DEPOSIT" || (type === "TRANSFER" && incoming)) {
    return (
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
        <path d="M8 3v10M4 11l4 3 4-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path d="M8 13V3M4 5l4-3 4 3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
