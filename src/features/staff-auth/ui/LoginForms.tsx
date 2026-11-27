"use client";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Icon } from "@/shared/ui/admin/icons";
import { useActionState, useId, useState } from "react";
import { signIn } from "@/server/admin/actions";
import { requestReset, setPassword } from "@/server/admin/auth";

function PasswordField({ label, name, autoComplete, minLength }: {
  label: string;
  name: "password" | "password2";
  autoComplete: "current-password" | "new-password";
  minLength?: number;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const toggleLabel = `${visible ? "Ocultar" : "Mostrar"} ${name === "password2" ? "confirmação da senha" : "senha"}`;

  return (
    <div className="f">
      <label htmlFor={id}>{label}</label>
      <div className="grid">
        <Input
          id={id}
          className="in col-start-1 row-start-1 pe-12 [&::-ms-reveal]:hidden"
          type={visible ? "text" : "password"}
          name={name}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          minLength={minLength}
          required
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="z-10 col-start-1 row-start-1 me-0.5 self-center justify-self-end"
          style={{ height: 28, minHeight: 28 }}
          aria-controls={id}
          aria-label={toggleLabel}
          title={toggleLabel}
          onClick={() => setVisible((current) => !current)}
        >
          <Icon name={visible ? "eyeOff" : "eye"} />
        </Button>
      </div>
    </div>
  );
}

export function LoginForm({ next, linkError }: { next: string; linkError: boolean }) {
  const [mode, setMode] = useState<"login" | "reset">("login");
  const [state, action, pending] = useActionState(signIn, {});
  const [rs, resetAction, resetting] = useActionState(requestReset, {});
  return mode === "login" ? (
    <form action={action}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="mlg" src="/img/logo-cor.svg" alt="Brasília Iluminação" />
      <h1>Painel</h1>
      <p>Entre para editar o site e responder os contatos.</p>
      {linkError && <p className="err">O link expirou ou já foi usado. Peça um novo em “Esqueci a senha”.</p>}
      <input type="hidden" name="next" value={next} />
      <label className="f">
        E-mail
        <Input className="in" type="email" name="email" autoComplete="username" required />
      </label>
      <PasswordField label="Senha" name="password" autoComplete="current-password" />
      {state.error && <p className="err" role="alert">{state.error}</p>}
      <Button type="submit" style={{ justifyContent: "center", padding: 13 }} disabled={pending}>
        {pending ? "Entrando…" : "Entrar"}
      </Button>
      <Button type="button" variant="ghost" size="sm" className="self-start" onClick={() => setMode("reset")}>
        Esqueci a senha
      </Button>
    </form>
  ) : (
    <form action={resetAction}>
      <h1>Nova senha</h1>
      <p>Enviamos um link para o seu e-mail.</p>
      <label className="f">
        E-mail
        <Input className="in" type="email" name="email" autoComplete="username" required />
      </label>
      {rs.msg && <p className="muted" role="status">{rs.msg}</p>}
      <Button type="submit" style={{ justifyContent: "center", padding: 13 }} disabled={resetting}>
        Enviar link
      </Button>
      <Button type="button" variant="ghost" size="sm" className="self-start" onClick={() => setMode("login")}>
        Voltar para o login
      </Button>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(setPassword, {});
  return (
    <form action={action}>
      <h1>Crie sua senha</h1>
      <p>Use pelo menos 10 caracteres.</p>
      <PasswordField label="Nova senha" name="password" autoComplete="new-password" minLength={10} />
      <PasswordField label="Repita a senha" name="password2" autoComplete="new-password" minLength={10} />
      {state.error && <p className="err" role="alert">{state.error}</p>}
      <Button type="submit" style={{ justifyContent: "center", padding: 13 }} disabled={pending}>
        Salvar e entrar
      </Button>
    </form>
  );
}

export function LoginArt() {
  return (
    <div className="art">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="bg" src="/img/vip-lounge.jpg" alt="" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="lg" src="/img/logo-claro.svg" alt="Brasília Iluminação" />
      <p className="q">
        Onde a luz vira <em>emoção</em> na sua vida.
      </p>
    </div>
  );
}
