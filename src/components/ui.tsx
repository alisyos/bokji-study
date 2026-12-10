import Link from 'next/link';
import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

export function Heading({ title, text }: { title: string; text: string }) {
  return (
    <div className="intro">
      <h1>{title}</h1>
      <p>{text}</p>
    </div>
  );
}

export function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <p>{children}</p>
      {action}
    </div>
  );
}

export function Bar({ pct }: { pct: number }) {
  return (
    <span className="bar" aria-hidden="true">
      <i style={{ width: pct + '%' }} />
    </span>
  );
}

export function Badge({ children, tone = '' }: { children: ReactNode; tone?: string }) {
  return <span className={'badge ' + tone}>{children}</span>;
}

type Style = 'outline' | 'solid' | 'soft';

export function LinkBtn({ href, children, style = 'outline', icon }: { href: string; children: ReactNode; style?: Style; icon?: IconName }) {
  return (
    <Link className={'btn ' + style} href={href}>
      {icon && <Icon name={icon} />}
      {children}
    </Link>
  );
}

export function Btn({
  onClick,
  children,
  style = 'outline',
  icon,
  disabled,
  type = 'button',
  expanded,
}: {
  onClick?: () => void;
  children: ReactNode;
  style?: Style;
  icon?: IconName;
  disabled?: boolean;
  type?: 'button' | 'submit';
  expanded?: boolean;
}) {
  return (
    <button className={'btn ' + style} type={type} onClick={onClick} disabled={disabled} aria-expanded={expanded}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

export function Metrics({ items }: { items: [string, ReactNode, string, IconName][] }) {
  return (
    <>
      {items.map(([name, val, detail, glyph]) => (
        <article className="metric" key={name}>
          <span className="metric-icon">
            <Icon name={glyph} />
          </span>
          <span className="metric-label">{name}</span>
          <strong>
            {val}
            {detail && <small>{detail}</small>}
          </strong>
        </article>
      ))}
    </>
  );
}
