// Bocadillo de canto sobre la placa de quien habla (componente `Canto` de Penpot): «Envido 5».
// El punto lleva el color de su pareja. Los lectores de pantalla oyen el canto por el Announcer.
import styles from './Canto.module.css';
import { cx } from './cx';
import type { Side } from './side';

export function Canto({ side, text }: { readonly side: Side; readonly text: string }) {
  return (
    <p className={styles.canto}>
      <span className={cx(styles.dot, styles[side])} aria-hidden="true" />
      {text}
    </p>
  );
}
