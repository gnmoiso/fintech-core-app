import type { ReactNode } from "react";
import Logo from "./Logo";

export default function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <main className="auth-shell">
      <section className="auth-brand">
        <Logo variant="light" />
        <h1 className="auth-headline">Tu banca digital, clara y segura.</h1>
        <p className="auth-tagline">
          Administra tus cuentas, consulta tus saldos y realiza depósitos, retiros y transferencias desde un solo lugar.
        </p>
        <ul className="auth-points">
          <li>Saldos y movimientos al instante</li>
          <li>Transferencias entre cuentas</li>
          <li>Habilita o deshabilita tus cuentas cuando lo necesites</li>
        </ul>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <div className="auth-card-brand">
            <Logo compact />
          </div>
          <h2>{title}</h2>
          <p className="muted lead">{subtitle}</p>
          {children}
          {footer}
        </div>
      </section>
    </main>
  );
}
