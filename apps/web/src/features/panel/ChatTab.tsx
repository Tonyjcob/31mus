// Chat de la mesa (Penpot: `Mesa — … chat`): mensajes de jugadores y espectadores y el campo para
// escribir. El servidor limpia y limita los mensajes (CLAUDE.md §7); aquí solo se corta a 200.
import { CHAT_MAX_LENGTH, type ChatMessage } from '@31mus/shared';
import type { Seat } from '@31mus/engine';
import { useEffect, useRef, useState } from 'react';

import { useGameSession } from '../../app/session-context';
import { es } from '../../i18n/es';
import { useTable } from '../../store/table-store';
import { Button } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { cx } from '../../ui/cx';
import { sideOf } from '../table/seating';
import styles from './ChatTab.module.css';

function Message({ message, anchor }: { readonly message: ChatMessage; readonly anchor: Seat }) {
  const { from, text } = message;
  const side = from.role === 'player' && from.seat !== null ? sideOf(from.seat, anchor) : null;
  return (
    <li className={styles.message}>
      <p className={styles.author}>
        <span className={cx(styles.name, side !== null && styles[side])}>{from.nickname}</span>
        {from.role === 'spectator' && <Chip>{es.chat.spectator}</Chip>}
      </p>
      <p className={styles.text}>{text}</p>
    </li>
  );
}

export function ChatTab({ anchor }: { readonly anchor: Seat }) {
  const session = useGameSession();
  const chat = useTable((s) => s.chat);
  const [draft, setDraft] = useState('');
  const [failed, setFailed] = useState(false);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const node = list.current;
    if (node !== null) node.scrollTop = node.scrollHeight;
  }, [chat.length]);

  const send = (event: { preventDefault(): void }) => {
    event.preventDefault();
    const sent = session.sendChat(draft.trim());
    setFailed(!sent);
    if (sent) setDraft('');
  };

  return (
    <div className={styles.chat}>
      {chat.length === 0 ? (
        <p className={styles.empty}>{es.chat.empty}</p>
      ) : (
        <ol ref={list} role="log" aria-label={es.chat.title} className={styles.messages}>
          {chat.map((message) => (
            <Message key={message.id} message={message} anchor={anchor} />
          ))}
        </ol>
      )}
      <form className={styles.form} onSubmit={send}>
        <input
          className={styles.input}
          aria-label={es.chat.label}
          placeholder={es.chat.placeholder}
          maxLength={CHAT_MAX_LENGTH}
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            setFailed(false);
          }}
        />
        <Button type="submit" size="M" disabled={draft.trim() === ''}>
          {es.chat.send}
        </Button>
      </form>
      {failed && (
        <p role="alert" className={styles.error}>
          {es.chat.failed}
        </p>
      )}
    </div>
  );
}
