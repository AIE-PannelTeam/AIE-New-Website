"use client";

import { useActionState, useEffect, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { deleteRow, saveRow, type FormState } from "./actions";
import { keyValueOf, toFormValue } from "./coerce";
import { Icon } from "./icons";
import type { Field, Option } from "./resources";
import { UploadField } from "./UploadField";
import styles from "./Admin.module.css";

interface Props {
  resourceKey: string;
  /** null = adding a new row (or the single settings row) */
  id: string | null;
  creating: boolean;
  fields: Field[];
  values: Record<string, unknown>;
  options: Record<string, Option[]>;
  canDelete: boolean;
  singular: string;
}

/**
 * The add / change form for any table in resources.ts. Main fields on the
 * left; on the right the on / off switches (show on the website, consent ...)
 * and the Save button, which stays in view. Errors keep what was typed.
 */
export function ResourceForm({ resourceKey, id, creating, fields, values, options, canDelete, singular }: Props) {
  const [state, dispatch, saving] = useActionState<FormState, FormData>(saveRow.bind(null, resourceKey, id), {});
  const [, startTransition] = useTransition();
  const [dirty, setDirty] = useState(false);

  const switches = fields.filter((f) => f.type === "boolean" && !f.readOnly);
  const main = fields.filter((f) => !switches.includes(f));
  const label = saving ? "Saving…" : creating ? `Add ${singular}` : "Save changes";

  // submit without React's automatic form reset, so a refused save keeps every box as typed
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => dispatch(data));
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a successful save clears the "unsaved" note
    if (state.ok) setDirty(false);
  }, [state]);

  // closing the tab with unsaved changes asks first
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const saveButton = (
    <button type="submit" className={styles.primary} disabled={saving} aria-busy={saving || undefined}>
      <Icon name={creating ? "plus" : "check"} size={18} /> {label}
    </button>
  );

  return (
    <form className={styles.form} onSubmit={submit} onInput={() => setDirty(true)} onChange={() => setDirty(true)} noValidate>
      {(state.error || state.ok) && (
        <div className={styles.formMessages}>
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
        </div>
      )}
      <div className={styles.formLayout}>
        <div className={styles.formMain}>
          <div className={styles.grid}>
            {main.map((f) => (
              <FieldBox key={f.name} f={f} value={values[f.name]} options={options[f.name] ?? []} error={state.fields?.[f.name]} locked={f.readOnly || (f.lockOnEdit === true && !creating)} />
            ))}
          </div>
        </div>

        <aside className={styles.formSide}>
          {switches.length > 0 && (
            <div className={styles.sideCard}>
              <p className={styles.sideTitle}>On the website</p>
              {switches.map((f) => (
                <FieldBox key={f.name} f={f} value={values[f.name]} options={[]} error={state.fields?.[f.name]} locked={false} />
              ))}
            </div>
          )}
          <div className={`${styles.sideCard} ${styles.sideSave}`}>
            {saveButton}
            <p className={styles.help} aria-live="polite">
              {dirty ? "You have changes that are not saved yet." : creating ? "Fill in the boxes, then add." : "Saved changes show on the website at once."}
            </p>
          </div>
          {!creating && canDelete && id && (
            <div className={styles.sideCard}>
              <p className={styles.sideTitle}>Remove</p>
              <DeleteButton resourceKey={resourceKey} id={id} singular={singular} />
              <p className={styles.help}>To hide it for a while, switch off &quot;Show on the website&quot; instead.</p>
            </div>
          )}
        </aside>
      </div>
      <div className={styles.mobileSave}>
        {saveButton}
      </div>
    </form>
  );
}

function DeleteButton({ resourceKey, id, singular }: { resourceKey: string; id: string; singular: string }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  return (
    <>
      <button
        type="button"
        className={styles.danger}
        disabled={busy}
        onClick={() => {
          if (!window.confirm(`Delete this ${singular}? This cannot be undone.`)) return;
          start(async () => {
            const r = await deleteRow(resourceKey, id);
            if (r?.error) setError(r.error);
          });
        }}
      >
        <Icon name="trash" size={18} /> {busy ? "Deleting…" : `Delete ${singular}`}
      </button>
      {error && (
        <p className={styles.alertError} role="alert">
          {error}
        </p>
      )}
    </>
  );
}

function Help({ id, text }: { id?: string; text?: string }) {
  return text ? (
    <p id={id} className={styles.help}>
      {text}
    </p>
  ) : null;
}

function FieldError({ id, text }: { id?: string; text?: string }) {
  return text ? (
    <p id={id} className={styles.fieldError}>
      {text}
    </p>
  ) : null;
}

function FieldBox({ f, value, options, error, locked }: { f: Field; value: unknown; options: Option[]; error?: string; locked: boolean }) {
  const id = `f-${f.name}`;
  const helpId = f.help ? `${id}-help` : undefined;
  const errId = error ? `${id}-err` : undefined;
  const described = [helpId, errId].filter(Boolean).join(" ") || undefined;
  const v = toFormValue(f, value);
  const common = { id, name: f.name, "aria-describedby": described, "aria-invalid": error ? true : undefined, disabled: locked };
  const wide = f.wide ? styles.wide : "";

  let input: ReactNode;
  switch (f.type) {
    case "boolean":
      // switches in the side card; read-only ones (enquiries) inside the form
      return (
        <div className={`${styles.toggleField} ${f.readOnly ? `${styles.check} ${wide}` : ""}`}>
          <label className={styles.toggle} htmlFor={id}>
            <span>{f.label}</span>
            <input type="checkbox" role="switch" {...common} defaultChecked={v === true} />
          </label>
          <Help id={helpId} text={f.help} />
          <FieldError id={errId} text={error} />
        </div>
      );
    case "textarea":
      input = <textarea {...common} rows={f.rows ?? 3} defaultValue={String(v)} maxLength={f.max} />;
      break;
    case "lines":
    case "paras":
    case "weeks":
    case "semesters":
    case "json":
      input = <textarea {...common} rows={f.type === "paras" ? 8 : 5} defaultValue={String(v)} placeholder={"placeholder" in f ? f.placeholder : undefined} className={f.type === "json" ? styles.mono : undefined} />;
      break;
    case "number":
      input = <input type="number" inputMode="decimal" {...common} defaultValue={String(v)} min={f.min} max={f.max} step={f.step ?? "any"} />;
      break;
    case "date":
      input = <input type="date" {...common} defaultValue={String(v).slice(0, 10)} />;
      break;
    case "datetime":
      input = <input type="datetime-local" {...common} defaultValue={String(v)} />;
      break;
    case "select":
    case "relation": {
      const list = f.type === "select" ? f.options : options;
      const current = String(v);
      const known = current === "" || list.some(([o]) => o === current);
      input = (
        <select {...common} defaultValue={current}>
          <option value="">{f.required ? "Choose…" : "— none —"}</option>
          {!known && <option value={current}>{current}</option>}
          {list.map(([o, text]) => (
            <option key={o} value={o}>
              {text}
            </option>
          ))}
        </select>
      );
      break;
    }
    case "multi":
      return (
        <fieldset className={`${styles.field} ${wide}`} aria-describedby={described}>
          <legend className={styles.label}>{f.label}</legend>
          <div className={styles.multi}>
            {f.options.map(([o, text]) => (
              <label key={o}>
                <input type="checkbox" name={f.name} value={o} defaultChecked={(v as string[]).includes(o)} disabled={locked} /> {text}
              </label>
            ))}
          </div>
          <Help id={helpId} text={f.help} />
          <FieldError id={errId} text={error} />
        </fieldset>
      );
    case "keyvalue":
      return (
        <fieldset className={`${styles.field} ${styles.wide}`} aria-describedby={described}>
          <legend className={styles.label}>{f.label}</legend>
          <div className={styles.kv}>
            {f.keys.map(([k, text]) => (
              <label key={k}>
                <span>{text}</span>
                <input type="text" name={`${f.name}.${k}`} defaultValue={keyValueOf(value, k)} disabled={locked} />
              </label>
            ))}
          </div>
          <Help id={helpId} text={f.help} />
          <FieldError id={errId} text={error} />
        </fieldset>
      );
    case "upload":
      return (
        <div className={`${styles.field} ${wide}`}>
          <span className={styles.label} id={`${id}-label`}>
            {f.label}
            {f.required && <span className={styles.req}> *</span>}
          </span>
          <UploadField field={f} initial={String(v)} labelledBy={`${id}-label`} />
          <Help id={helpId} text={f.help} />
          <FieldError id={errId} text={error} />
        </div>
      );
    default:
      input = (
        <input
          type={f.type === "text" && f.input ? f.input : "text"}
          {...common}
          defaultValue={String(v)}
          maxLength={f.type === "text" ? f.max : undefined}
          placeholder={f.type === "text" ? f.placeholder : undefined}
        />
      );
  }

  return (
    <div className={`${styles.field} ${wide}`}>
      <label htmlFor={id} className={styles.label}>
        {f.label}
        {f.required && !locked && <span className={styles.req}> *</span>}
        {locked && !f.readOnly && (
          <span className={styles.lockNote}>
            {" "}
            <Icon name="lock" size={13} /> cannot be changed
          </span>
        )}
      </label>
      {input}
      {(!locked || f.readOnly) && <Help id={helpId} text={f.help} />}
      <FieldError id={errId} text={error} />
    </div>
  );
}
