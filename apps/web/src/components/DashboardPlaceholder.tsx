import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

export function Card({ children }: { children: ReactNode }) {
  return <section className="card">{children}</section>;
}

export function DashboardPlaceholder({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <Card>
      <div className="intro">
        <span className="eyebrow">Vangipuram</span>
        <h1>{title}</h1>
        {children ?? <Link to="/">Return to Public Visitor</Link>}
      </div>
    </Card>
  );
}
