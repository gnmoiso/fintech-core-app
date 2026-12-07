import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { api, type Account, type Tx } from "../api";
import { useAuth } from "../auth";
import Logo from "../components/Logo";
import AmountField from "../components/AmountField";
import { money, maskAccount, parseAmount } from "../format";

const statusLabel = (status: Account["status"]) =>
  status === "ACTIVE" ? "Habilitada" : "Deshabilitada";

const txTypeLabel = (type: Tx["type"]) =>
  type === "DEPOSIT" ? "Depósito" : type === "WITHDRAWAL" ? "Retiro" : "Transferencia";

const greeting = (name: string) => {
  const hour = new Date().getHours();
  const hello = hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches";
  const first = name.trim().split(/\s+/)[0] || name;
  return `${hello}, ${first}`;
};

const SELECTED_KEY = "fintech_selected_account";
type Tab = "deposit" | "withdraw" | "transfer";

function amountError(value: string, opts: { allowZero?: boolean; max?: number } = {}): string | null {
  if (value.trim() === "") return opts.allowZero ? null : "Ingresa un monto.";
  const n = parseAmount(value);
  if (n === null) return "Ingresa un monto válido.";
  if (n < 0) return "El monto no puede ser negativo.";
  if (!opts.allowZero && n <= 0) return "El monto debe ser mayor a cero.";
  if (opts.max !== undefined && n > opts.max) return `El monto supera el saldo disponible (${money(opts.max)}).`;
  return null;
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedId, setSelectedId] = useState<string>(() => localStorage.getItem(SELECTED_KEY) ?? "");
  const [txs, setTxs] = useState<Tx[]>([]);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [loadingTxs, setLoadingTxs] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<Tab>("deposit");
  const [copied, setCopied] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [createError, setCreateError] = useState("");
  const [confirmFreeze, setConfirmFreeze] = useState(false);
  const [confirmTransfer, setConfirmTransfer] = useState(false);
  const [triedOp, setTriedOp] = useState(false);

  const [initial, setInitial] = useState("");
  const [depositAmount, setDepositAmount] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferTo, setTransferTo] = useState("");

  const selected = accounts.find((a) => a.id === selectedId);
  const frozen = selected?.status === "FROZEN";
  const available = selected ? Number(selected.balance) : 0;
  const total = useMemo(
    () => accounts.reduce((sum, a) => sum + Number(a.balance), 0),
    [accounts]
  );

  const depositErr = amountError(depositAmount);
  const withdrawErr = amountError(withdrawAmount, { max: available });
  const transferAmtErr = amountError(transferAmount, { max: available });
  const transferToErr = transferTo.trim() === "" ? "Ingresa el número de cuenta destino." : null;
  const initialErr = amountError(initial, { allowZero: true });

  const loadAccounts = useCallback(async () => {
    const list = await api.accounts();
    setAccounts(list);
    setSelectedId((cur) => {
      if (list.some((a) => a.id === cur)) return cur;
      const saved = localStorage.getItem(SELECTED_KEY) ?? "";
      if (saved && list.some((a) => a.id === saved)) return saved;
      return list[0]?.id ?? "";
    });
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

  useEffect(() => {
    if (selectedId) localStorage.setItem(SELECTED_KEY, selectedId);
  }, [selectedId]);

  useEffect(() => {
    if (message?.type !== "ok") return;
    const t = setTimeout(() => setMessage(null), 4000);
    return () => clearTimeout(t);
  }, [message]);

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
      setMessage({ type: "error", text: (e as Error).message || "Ocurrió un error. Inténtalo de nuevo." });
    } finally {
      setBusy(false);
    }
  };

  const openCreate = () => {
    setInitial("");
    setCreateError("");
    setShowCreate(true);
  };

  const closeCreate = () => {
    if (busy) return;
    setShowCreate(false);
    setInitial("");
    setCreateError("");
  };

  const createAccount = (e: FormEvent) => {
    e.preventDefault();
    const amount = parseAmount(initial) ?? 0;
    const err = amountError(initial, { allowZero: true });
    if (err) {
      setCreateError(err);
      return;
    }
    setCreateError("");
    run(async () => {
      const acc = await api.createAccount(amount);
      setSelectedId(acc.id);
    }, "Cuenta creada.", () => {
      setInitial("");
      setShowCreate(false);
      setCreateError("");
    });
  };

  const deposit = (e: FormEvent) => {
    e.preventDefault();
    setTriedOp(true);
    if (frozen || depositErr) return;
    const amount = parseAmount(depositAmount);
    if (amount === null) return;
    run(() => api.deposit(selectedId, amount), "Depósito realizado.", () => {
      setDepositAmount("");
      setTriedOp(false);
    });
  };

  const withdraw = (e: FormEvent) => {
    e.preventDefault();
    setTriedOp(true);
    if (frozen || withdrawErr) return;
    const amount = parseAmount(withdrawAmount);
    if (amount === null) return;
    run(() => api.withdraw(selectedId, amount), "Retiro realizado.", () => {
      setWithdrawAmount("");
      setTriedOp(false);
    });
  };

  const requestTransfer = (e: FormEvent) => {
    e.preventDefault();
    setTriedOp(true);
    if (frozen || transferAmtErr || transferToErr) return;
    setConfirmTransfer(true);
  };

  const doTransfer = () => {
    const amount = parseAmount(transferAmount);
    if (amount === null) return;
    setConfirmTransfer(false);
    run(
      () => api.transfer(selectedId, transferTo.trim(), amount),
      "Transferencia realizada.",
      () => { setTransferAmount(""); setTransferTo(""); setTriedOp(false); }
    );
  };

  const askFreeze = () => {
    if (!selected) return;
    if (selected.status === "FROZEN") {
      run(() => api.unfreeze(selected.id), "Cuenta habilitada.");
    } else {
      setConfirmFreeze(true);
    }
  };

  const doFreeze = () => {
    if (!selected) return;
    setConfirmFreeze(false);
    run(() => api.freeze(selected.id), "Cuenta deshabilitada.");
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
    if (!showCreate && !confirmFreeze && !confirmTransfer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || busy) return;
      setShowCreate(false);
      setConfirmFreeze(false);
      setConfirmTransfer(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showCreate, confirmFreeze, confirmTransfer, busy]);

  useEffect(() => {
    setTriedOp(false);
  }, [tab, selectedId]);

  const closeModal = (setter: (v: boolean) => void) => {
    if (!busy) setter(false);
  };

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

      {message && (
        <div className={`toast ${message.type}`} role={message.type === "error" ? "alert" : "status"}>
          {message.text}
          <button type="button" className="alert-close" onClick={() => setMessage(null)} aria-label="Cerrar">×</button>
        </div>
      )}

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

        <div className="dashboard-grid">
          <section className="panel">
            <div className="panel-head">
              <h2>Mis cuentas</h2>
              <button
                type="button"
                className={accounts.length === 0 ? "btn-primary btn-sm" : "btn-secondary btn-sm"}
                onClick={openCreate}
                disabled={busy && !showCreate}
              >
                {accounts.length === 0 ? "Crear cuenta" : "Nueva cuenta"}
              </button>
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
          </section>

          {selected ? (
            <div className="ops-column">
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
                      className={selected.status === "ACTIVE" ? "btn-danger btn-sm" : "btn-primary btn-sm"}
                      onClick={askFreeze}
                      disabled={busy}
                    >
                      {busy && !confirmFreeze ? "Procesando..." : selected.status === "FROZEN" ? "Habilitar cuenta" : "Deshabilitar cuenta"}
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
                    <AmountField
                      id="deposit-amount"
                      label="Monto a depositar"
                      value={depositAmount}
                      onChange={setDepositAmount}
                      disabled={frozen || busy}
                      autoFocus
                      error={triedOp ? depositErr ?? undefined : undefined}
                    />
                    <button className="btn-primary" disabled={frozen || busy || Boolean(depositErr)}>
                      {busy ? "Procesando..." : "Depositar"}
                    </button>
                  </form>
                )}
                {tab === "withdraw" && (
                  <form className="op-form" onSubmit={withdraw}>
                    <AmountField
                      id="withdraw-amount"
                      label="Monto a retirar"
                      value={withdrawAmount}
                      onChange={setWithdrawAmount}
                      disabled={frozen || busy}
                      autoFocus
                      hint={`Saldo disponible: ${money(available)}`}
                      error={triedOp ? withdrawErr ?? undefined : withdrawAmount ? withdrawErr ?? undefined : undefined}
                    />
                    <button className="btn-primary" disabled={frozen || busy || Boolean(withdrawErr)}>
                      {busy ? "Procesando..." : "Retirar"}
                    </button>
                  </form>
                )}
                {tab === "transfer" && (
                  <form className="op-form" onSubmit={requestTransfer}>
                    <div className="field">
                      <label htmlFor="transfer-to">Número de cuenta destino</label>
                      <input
                        id="transfer-to"
                        placeholder="ACC-…"
                        value={transferTo}
                        onChange={(e) => setTransferTo(e.target.value)}
                        required
                        disabled={frozen || busy}
                        autoFocus
                        autoComplete="off"
                        spellCheck={false}
                        aria-invalid={triedOp && Boolean(transferToErr)}
                      />
                      {triedOp && transferToErr && <p className="field-error" role="alert">{transferToErr}</p>}
                    </div>
                    <AmountField
                      id="transfer-amount"
                      label="Monto a transferir"
                      value={transferAmount}
                      onChange={setTransferAmount}
                      disabled={frozen || busy}
                      hint={`Saldo disponible: ${money(available)}`}
                      error={triedOp ? transferAmtErr ?? undefined : transferAmount ? transferAmtErr ?? undefined : undefined}
                    />
                    <button className="btn-primary" disabled={frozen || busy || Boolean(transferAmtErr) || Boolean(transferToErr)}>
                      {busy ? "Procesando..." : "Transferir"}
                    </button>
                  </form>
                )}
              </section>
            </div>
          ) : (
            !loadingAccounts && accounts.length === 0 && (
              <section className="panel empty-ops">
                <p className="muted">Cuando crees una cuenta, aquí aparecerán las operaciones.</p>
              </section>
            )
          )}

          {selected && (
            <section className="panel movements-panel">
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
                            <td>{new Date(t.createdAt).toLocaleString("es-CO", { dateStyle: "short", timeStyle: "short" })}</td>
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
          )}
        </div>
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
            <form className="modal-form" onSubmit={createAccount}>
              <AmountField
                id="initial-balance"
                label="Saldo inicial"
                value={initial}
                onChange={(v) => { setInitial(v); setCreateError(""); }}
                allowZero
                autoFocus
                error={createError || undefined}
                disabled={busy}
              />
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={closeCreate} disabled={busy}>Cancelar</button>
                <button type="submit" className="btn-primary" disabled={busy || Boolean(initialErr && initial !== "")}>
                  {busy ? "Creando..." : "Crear cuenta"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmFreeze && selected && (
        <div className="modal-backdrop" onClick={() => closeModal(setConfirmFreeze)} role="presentation">
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="freeze-title" onClick={(e) => e.stopPropagation()}>
            <h2 id="freeze-title">Deshabilitar cuenta</h2>
            <p className="muted lead">
              ¿Seguro que quieres deshabilitar {maskAccount(selected.accountNumber)}? No podrás depositar, retirar ni transferir hasta que la habilites de nuevo.
            </p>
            <div className="modal-actions">
              <button type="button" className="btn-secondary" onClick={() => closeModal(setConfirmFreeze)} disabled={busy}>Cancelar</button>
              <button type="button" className="btn-danger" onClick={doFreeze} disabled={busy} autoFocus>
                {busy ? "Procesando..." : "Deshabilitar"}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmTransfer && selected && (
        <div className="modal-backdrop" onClick={() => closeModal(setConfirmTransfer)} role="presentation">
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="transfer-title" onClick={(e) => e.stopPropagation()}>
            <h2 id="transfer-title">Confirmar transferencia</h2>
            <p className="muted lead">
              Vas a transferir <strong>{money(parseAmount(transferAmount) ?? 0)}</strong> a la cuenta <strong>{transferTo.trim()}</strong> desde {maskAccount(selected.accountNumber)}.
            </p>
            <div className="modal-actions">
              <button type="button" className="btn-secondary" onClick={() => closeModal(setConfirmTransfer)} disabled={busy}>Cancelar</button>
              <button type="button" className="btn-primary" onClick={doTransfer} disabled={busy} autoFocus>
                {busy ? "Procesando..." : "Confirmar transferencia"}
              </button>
            </div>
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
