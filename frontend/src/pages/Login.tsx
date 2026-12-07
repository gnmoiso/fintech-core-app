import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import AuthShell from "../components/AuthShell";
import PasswordField from "../components/PasswordField";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [tried, setTried] = useState(false);

  const emailError = tried && !email.trim() ? "Ingresa tu correo." : "";
  const passwordError = tried && !password ? "Ingresa tu contraseña." : "";
  const canSubmit = Boolean(email.trim() && password) && !loading;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!email.trim() || !password) return;
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      navigate("/dashboard");
    } catch (err) {
      setError((err as Error).message || "No se pudo iniciar sesión. Revisa tus datos e inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Iniciar sesión"
      subtitle="Ingresa con tu correo para continuar a tus cuentas."
      footer={<p className="muted">¿No tienes cuenta? <Link to="/register">Regístrate</Link></p>}
    >
      <form className="auth-form" onSubmit={onSubmit}>
        {error && <p className="alert error" role="alert">{error}</p>}
        <div className="field">
          <label htmlFor="login-email">Correo</label>
          <input
            id="login-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            autoFocus
            aria-invalid={Boolean(emailError)}
          />
          {emailError && <p className="field-error" role="alert">{emailError}</p>}
        </div>
        <PasswordField
          id="login-password"
          label="Contraseña"
          value={password}
          onChange={setPassword}
          required
          autoComplete="current-password"
          error={passwordError}
        />
        <button className="btn-primary" disabled={!canSubmit}>{loading ? "Entrando..." : "Entrar"}</button>
      </form>
    </AuthShell>
  );
}
