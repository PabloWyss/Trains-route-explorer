import type { ReactNode } from 'react';
import styles from './Layout.module.scss';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <main className={styles.layout}>
      <div className={styles.container}>
        {children}
      </div>
    </main>
  );
}
