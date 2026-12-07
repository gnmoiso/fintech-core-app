import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import AuthShell from "../components/AuthShell";
import PasswordField from "../components/PasswordField";

export default function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [tried, setTried] = useState(false);

  const nameError = tried && name.trim().length < 2 ? "El nombre debe tener al menos 2 caracteres." : "";
  const emailError = tried && !email.trim() ? "Ingresa un correo válido." : "";
  const passwordError = tried && password.length < 6 ? "La contraseña debe tener al menos 6 caracteres." : "";
  const canSubmit = name.trim().length >= 2 && Boolean(email.trim()) && password.length >= 6 && !loading;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!canSubmit && !loading) return;
    setError("");
    setLoading(true);
    try {
      await api.register({ name, email, password });
      await login(email, password);
      navigate("/dashboard");
    } catch (err) {
      setError((err as Error).message || "No se pudo crear la cuenta. Revisa los datos e inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Crear cuenta de usuario"
      subtitle="Regístrate para abrir tus cuentas y empezar a operar."
      footer={<p className="muted">¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link></p>}
    >
      <form className="auth-form" onSubmit={onSubmit}>
        {error && <p className="alert error" role="alert">{error}</p>}
        <div className="field">
          <label htmlFor="register-name">Nombre completo</label>
          <input
            id="register-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
            autoComplete="name"
            autoFocus
            aria-invalid={Boolean(nameError)}
          />
          {nameError && <p className="field-error" role="alert">{nameError}</p>}
        </div>
        <div className="field">
          <label htmlFor="register-email">Correo</label>
          <input
            id="register-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            aria-invalid={Boolean(emailError)}
          />
          {emailError && <p className="field-error" role="alert">{emailError}</p>}
        </div>
        <PasswordField
          id="register-password"
          label="Contraseña (mín. 6 caracteres)"
          value={password}
          onChange={setPassword}
          required
          minLength={6}
          autoComplete="new-password"
          error={passwordError}
        />
        <button className="btn-primary" disabled={!canSubmit}>{loading ? "Creando..." : "Registrarme"}</button>
      </form>
    </AuthShell>
  );
}
