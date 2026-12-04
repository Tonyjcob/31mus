// Crear sala y unirse con código (Penpot: panel de Jugar → Casual y de Partidas en curso, y la
// tarjeta «¿Te han pasado un código?» de Inicio). El código se escribe en un campo de verdad; las
// seis casillas solo lo dibujan.
import { useId, useState, type Ref, type SyntheticEvent } from 'react';

import { PRIVATE_CODE_LENGTH, type RoomVisibility } from '@31mus/shared';

import { es } from '../../i18n/es';
import { Button } from '../../ui/Button';
import { cx } from '../../ui/cx';
import styles from './RoomForms.module.css';
import type { RoomEntry } from './use-room-entry';

type JoinMode = 'duo_vs_bots' | '2v2';
const MODES: readonly JoinMode[] = ['2v2', 'duo_vs_bots'];
const VISIBILITIES: readonly RoomVisibility[] = ['public', 'private'];

export function CreateRoomForm({ entry }: { readonly entry: RoomEntry }) {
  const [mode, setMode] = useState<JoinMode>('2v2');
  const [visibility, setVisibility] = useState<RoomVisibility>('public');
  const name = useId();
  const submit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    entry.create({ mode, visibility });
  };
  const { status } = entry;
  const failed = status.kind === 'failed' && status.where === 'create' ? status.message : '';
  return (
    <form className={styles.form} onSubmit={submit} aria-labelledby={`${name}-title`}>
      <h2 id={`${name}-title`} className={styles.section}>
        {es.create.title}
      </h2>
      <fieldset className={styles.options}>
        <legend className="visually-hidden">{es.create.who}</legend>
        {MODES.map((value) => (
          <label key={value} className={cx(styles.option, mode === value && styles.chosen)}>
            <input
              type="radio"
              name={`${name}-mode`}
              value={value}
              checked={mode === value}
              onChange={() => {
                setMode(value);
              }}
              className={styles.radio}
            />
            <span className={styles.optionText}>
              <span className={styles.optionName}>{es.create.modes[value].name}</span>
              <span className={styles.optionLine}>{es.create.modes[value].line}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <fieldset className={styles.entry}>
        <legend className={styles.section}>{es.create.entry}</legend>
        <div className={styles.segmented}>
          {VISIBILITIES.map((value) => (
            <label key={value} className={cx(styles.segment, visibility === value && styles.on)}>
              <input
                type="radio"
                name={`${name}-visibility`}
                value={value}
                checked={visibility === value}
                onChange={() => {
                  setVisibility(value);
                }}
                className="visually-hidden"
              />
              {value === 'public' ? es.create.public : es.create.private}
            </label>
          ))}
        </div>
      </fieldset>
      <p className={styles.note}>
        {visibility === 'public' ? es.create.publicNote : es.create.privateNote}
      </p>
      <Button size="L" wide type="submit" disabled={entry.busy}>
        {es.create.submit}
      </Button>
      <p role="status" className={styles.status}>
        {status.kind === 'creating' ? es.create.creating : failed}
      </p>
    </form>
  );
}

function clean(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, PRIVATE_CODE_LENGTH);
}

/** Campo del código: un `<input>` encima de las seis casillas (`Código` en Penpot). */
function CodeInput({
  id,
  value,
  onChange,
  describedBy,
  inputRef,
}: {
  readonly id: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly describedBy: string;
  readonly inputRef: Ref<HTMLInputElement>;
}) {
  const [focused, setFocused] = useState(false);
  const current = Math.min(value.length, PRIVATE_CODE_LENGTH - 1);
  return (
    <div className={styles.code}>
      <input
        ref={inputRef}
        id={id}
        value={value}
        maxLength={PRIVATE_CODE_LENGTH}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        aria-describedby={describedBy}
        className={styles.codeInput}
        onFocus={() => {
          setFocused(true);
        }}
        onBlur={() => {
          setFocused(false);
        }}
        onChange={(event) => {
          onChange(clean(event.target.value));
        }}
      />
      <div className={styles.boxes} aria-hidden="true">
        {Array.from({ length: PRIVATE_CODE_LENGTH }, (_, index) => (
          <span
            // Seis casillas fijas: su posición es su identidad.
            key={index}
            className={cx(styles.box, focused && index === current && styles.current)}
          >
            {value[index] ?? ''}
          </span>
        ))}
      </div>
    </div>
  );
}

export function JoinByCodeForm({
  entry,
  title = es.join.title,
  titleClass,
  note = true,
}: {
  readonly entry: RoomEntry;
  /** Texto del título, que es también la etiqueta del campo. */
  readonly title?: string;
  readonly titleClass?: string | undefined;
  /** La nota «Seis letras y números…» (Inicio no la lleva). */
  readonly note?: boolean;
}) {
  const [code, setCode] = useState('');
  const [incomplete, setIncomplete] = useState(false);
  const id = useId();
  const submit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (code.length < PRIVATE_CODE_LENGTH) {
      setIncomplete(true);
      return;
    }
    setIncomplete(false);
    entry.byCode(code);
  };
  const { status } = entry;
  let message = '';
  if (incomplete) message = es.join.incomplete;
  else if (status.kind === 'joining') message = es.join.joining;
  else if (status.kind === 'failed' && status.where === 'join') message = status.message;
  else if (entry.needsCode) message = es.join.needCode;
  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <h2 className={titleClass ?? styles.section}>
        <label htmlFor={`${id}-code`}>{title}</label>
      </h2>
      <CodeInput
        id={`${id}-code`}
        value={code}
        onChange={(value) => {
          setCode(value);
          setIncomplete(false);
        }}
        describedBy={note ? `${id}-note ${id}-status` : `${id}-status`}
        inputRef={entry.codeRef}
      />
      {note && (
        <p id={`${id}-note`} className={styles.note}>
          {es.join.note}
        </p>
      )}
      <Button variant="secondary" size="L" wide type="submit" disabled={entry.busy}>
        {es.join.submit}
      </Button>
      <p id={`${id}-status`} role="status" className={styles.status}>
        {message}
      </p>
    </form>
  );
}
