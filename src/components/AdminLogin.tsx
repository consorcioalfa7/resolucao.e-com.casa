"use client";

import { useState } from "react";

export function AdminLogin() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) window.location.reload();
    else setError("Password incorreta.");
  }

  return (
    <form onSubmit={login}>
      <label htmlFor="password">Password de admin</label>
      <input
        id="password"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
      />
      {error && <p className="warn">{error}</p>}
      <p style={{ marginTop: 16 }}>
        <button className="btn" type="submit">
          Entrar
        </button>
      </p>
    </form>
  );
}
