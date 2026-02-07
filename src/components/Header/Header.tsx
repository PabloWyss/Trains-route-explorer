import styles from './Header.module.scss';

export function Header() {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <div className={styles.logoMark} aria-hidden="true" />
          <div>
            <h1 className={styles.title}>SBB Route Explorer</h1>
            <p className={styles.subtitle}>Swiss public transport connections</p>
          </div>
        </div>
      </div>
    </header>
  );
}
