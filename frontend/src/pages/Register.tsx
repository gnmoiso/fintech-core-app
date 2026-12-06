import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import AuthShell from "../components/AuthShell";

export default function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.register({ name, email, password });
      await login(email, password); // inicia sesión automáticamente
      navigate("/dashboard");
    } catch (err) {
      setError((err as Error).message);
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
        <label>Nombre completo
          <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} autoComplete="name" />
        </label>
        <label>Correo
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <label>Contraseña (mín. 6 caracteres)
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} autoComplete="new-password" />
        </label>
        <button className="btn-primary" disabled={loading}>{loading ? "Creando..." : "Registrarme"}</button>
      </form>
    </AuthShell>
  );
}
