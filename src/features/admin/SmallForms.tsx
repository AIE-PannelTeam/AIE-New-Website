"use client";

import { useActionState, useId, useState } from "react";
import { changePassword, importResults, importSyllabus, signIn, type FormState } from "./actions";
import { Icon } from "./icons";
import { dropHandlers } from "./UploadField";
import styles from "./Admin.module.css";

function Alerts({ state }: { state: FormState }) {
  return (
    <>
      {state.error && (
        <p className={styles.alertError} role="alert">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p className={styles.alertOk} role="status">
          <Icon name="check" size={18} /> {state.ok}
        </p>
      )}
    </>
  );
}

/** Password box with an eye button to show what was typed. */
function PasswordInput({ id, name, autoComplete }: { id: string; name: string; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className={styles.inputIcon}>
      <Icon name="lock" size={18} />
      <input id={id} name={name} type={show ? "text" : "password"} autoComplete={autoComplete} required minLength={autoComplete === "new-password" ? 10 : undefined} />
      <button type="button" className={styles.reveal} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show} onClick={() => setShow((s) => !s)}>
        <Icon name={show ? "eyeOff" : "eye"} size={18} />
      </button>
    </div>
  );
}

export function LoginForm({ next }: { next: string }) {
  const [state, action, busy] = useActionState<FormState, FormData>(signIn, {});
  // kept in state: a wrong password must not wipe the email (React resets the form after an action)
  const [email, setEmail] = useState("");
  return (
    <form action={action} className={styles.loginForm}>
      <Alerts state={state} />
      <input type="hidden" name="next" value={next} />
      <div className={styles.field}>
        <label htmlFor="email" className={styles.label}>
          Email
        </label>
        <div className={styles.inputIcon}>
          <Icon name="inbox" size={18} />
          <input id="email" name="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
      </div>
      <div className={styles.field}>
        <label htmlFor="password" className={styles.label}>
          Password
        </label>
        <PasswordInput id="password" name="password" autoComplete="current-password" />
      </div>
      <button type="submit" className={styles.primary} disabled={busy} aria-busy={busy || undefined}>
        {busy ? "Signing in…" : "Sign in"} {!busy && <Icon name="arrow" size={18} />}
      </button>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, busy] = useActionState<FormState, FormData>(changePassword, {});
  return (
    <form action={action} className={styles.loginForm}>
      <Alerts state={state} />
      <div className={styles.field}>
        <label htmlFor="password" className={styles.label}>
          New password
        </label>
        <PasswordInput id="password" name="password" autoComplete="new-password" />
      </div>
      <div className={styles.field}>
        <label htmlFor="again" className={styles.label}>
          New password again
        </label>
        <PasswordInput id="again" name="again" autoComplete="new-password" />
      </div>
      <button type="submit" className={styles.primary} disabled={busy}>
        <Icon name="key" size={18} /> {busy ? "Saving…" : "Change password"}
      </button>
    </form>
  );
}

/** A CSV file read in the browser and sent as text (small files, a few thousand lines). Drop it or choose it. */
export function CsvImport({ kind, label, example }: { kind: "students" | "scores" | "syllabus"; label: string; example: string }) {
  const [state, action, busy] = useActionState<FormState, FormData>(kind === "syllabus" ? importSyllabus : importResults, {});
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const [over, setOver] = useState(false);
  const id = useId();
  const take = async (file: File | undefined) => {
    if (!file) return;
    setFileName(file.name);
    setText(await file.text());
  };
  return (
    <form action={action} className={styles.csvForm}>
      <input type="hidden" name="kind" value={kind} />
      <textarea name="csv" value={text} readOnly hidden />
      <input id={id} type="file" accept=".csv,text/csv" className={`visually-hidden ${styles.fileInput}`} onChange={(e) => void take(e.target.files?.[0])} />
      <label htmlFor={id} className={styles.drop} data-over={over || undefined} {...dropHandlers(setOver, (files) => void take(files[0]))}>
        <span className={styles.dropIcon}>
          <Icon name={fileName ? "file" : "upload"} size={20} />
        </span>
        <strong>{fileName || label}</strong>
        <span>{fileName ? `${text.split(/\r?\n/).filter(Boolean).length - 1} lines of data · click to choose another file` : "CSV file from Excel or Google Sheets"}</span>
      </label>
      <div className={styles.uploadRow}>
        <button type="submit" className={styles.primary} disabled={busy || !text}>
          <Icon name="upload" size={18} /> {busy ? "Uploading…" : "Upload"}
        </button>
        <details className={styles.example}>
          <summary>How the file must look</summary>
          <pre>{example}</pre>
        </details>
      </div>
      <Alerts state={state} />
    </form>
  );
}
