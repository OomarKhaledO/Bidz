"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { account } from "@/api";
import BidzLogo from "@/components/BidzLogo";
import { useApp } from "@/state/AppContext";
import type { User } from "@/types";

const fieldStyle = "w-full px-3 py-2 bg-ivory border border-line focus:outline-none focus:border-ink";
const labelStyle = "block text-xs uppercase tracking-[0.1em] text-muted mb-1";

type Mode = "login" | "register";

export default function AuthPage() {
  const router = useRouter();
  const { currentUser, login, register, logout, switchPersona, showToast } = useApp();

  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [location, setLocation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Demo accounts exist only with mock data. The real Account service has none.
  let personas: User[] = [];
  if (account.personas) {
    personas = account.personas();
  }

  function changeMode(newMode: Mode) {
    setMode(newMode);
    setError("");
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");

    if (mode === "register" && password.length < 8) {
      setError("Use a password of at least 8 characters.");
      return;
    }

    setBusy(true);
    try {
      let user = null;
      if (mode === "login") {
        user = await login({ email: email.trim(), password: password });
      } else {
        let area = location.trim();
        if (area === "") {
          area = "Cairo";
        }
        user = await register({ name: name, email: email.trim(), password: password, location: area });
      }
      if (user) {
        showToast("Welcome, " + user.name.split(" ")[0] + ".");
      }
      router.push("/");
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Something went wrong.");
      }
      setBusy(false);
    }
  }

  async function pickPersona(id: string) {
    const user = await switchPersona(id);
    if (user) {
      showToast("Now using Bidz as " + user.name + ".");
    }
    router.push("/");
  }

  async function signOut() {
    await logout();
    showToast("Signed out.");
  }

  let submitText = "Sign in";
  if (busy) {
    submitText = "Please wait…";
  } else if (mode === "register") {
    submitText = "Sign up";
  }

  return (
    <div className="max-w-md mx-auto space-y-6">
      <div className="text-center space-y-2">
        <BidzLogo size={40} className="justify-center" />
        <h1 className="font-display text-3xl">{currentUser ? "Account" : "Sign in / Sign up"}</h1>
      </div>

      {currentUser && (
        <div className="border border-line bg-paper p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-muted">Signed in as</p>
            <p className="font-medium">{currentUser.name}</p>
          </div>
          <button onClick={signOut} className="px-3 py-1.5 text-xs border border-ink hover:bg-ink hover:text-ivory transition-colors">
            Sign out
          </button>
        </div>
      )}

      {!currentUser && (
        <form onSubmit={handleSubmit} className="border border-line bg-paper p-6 space-y-4 text-sm">
          <div className="grid grid-cols-2 border border-line text-xs">
            <button
              type="button"
              onClick={() => changeMode("login")}
              className={"py-2 " + (mode === "login" ? "bg-ink text-ivory" : "bg-ivory hover:bg-sand")}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => changeMode("register")}
              className={"py-2 " + (mode === "register" ? "bg-ink text-ivory" : "bg-ivory hover:bg-sand")}
            >
              Sign up
            </button>
          </div>

          {mode === "register" && (
            <>
              <div>
                <label htmlFor="auth-name" className={labelStyle}>Full name</label>
                <input id="auth-name" required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={fieldStyle} />
              </div>
              <div>
                <label htmlFor="auth-area" className={labelStyle}>Area</label>
                <input id="auth-area" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Zamalek, Cairo" className={fieldStyle} />
              </div>
            </>
          )}

          <div>
            <label htmlFor="auth-email" className={labelStyle}>Email</label>
            <input id="auth-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={fieldStyle} />
          </div>
          <div>
            <label htmlFor="auth-password" className={labelStyle}>Password</label>
            <input
              id="auth-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              className={fieldStyle}
            />
          </div>

          {error !== "" && (
            <p role="alert" className="text-xs text-clay border border-clay bg-clay/10 p-2.5">{error}</p>
          )}

          <button type="submit" disabled={busy} className="w-full py-2.5 bg-clay text-ivory text-sm font-medium hover:bg-ink disabled:opacity-60 transition-colors">
            {submitText}
          </button>
        </form>
      )}

      {personas.length > 0 && (
        <section className="border border-dashed border-line p-5 space-y-3">
          <div>
            <h2 className="text-xs uppercase tracking-[0.12em] text-muted">Demo accounts</h2>
            <p className="text-[11px] text-muted mt-0.5">Only available with mock data. Switch between members to test buying, selling and admin.</p>
          </div>
          <ul className="space-y-1.5">
            {personas.map((user) => (
              <li key={user.id}>
                <button
                  onClick={() => pickPersona(user.id)}
                  disabled={currentUser !== null && currentUser.id === user.id}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2 text-xs border border-line bg-paper hover:border-ink disabled:opacity-50 disabled:hover:border-line transition-colors"
                >
                  <span className="font-medium">{user.name}</span>
                  <span className="text-muted">{user.role === "admin" ? "admin" : user.handle}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
