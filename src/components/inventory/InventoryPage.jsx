import { Link } from 'react-router-dom';

/**
 * Shared page chrome for Inventory hubs — enterprise shell.
 */
export default function InventoryPage({
  title,
  subtitle = null,
  breadcrumbs = [],
  actions = null,
  children,
  className = '',
  dense = false,
}) {
  const hasTitle = Boolean(title);
  const showHeaderBody = hasTitle || subtitle || actions || breadcrumbs.length > 0;

  return (
    <div
      className={`min-h-screen ${className}`}
      style={{
        background:
          'linear-gradient(180deg, #F4F7FA 0%, #EEF2F6 48%, #E8EEF4 100%)',
      }}
    >
      <header className="relative border-b border-slate-200/80 bg-white/90 backdrop-blur-sm">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-1"
          style={{
            background: 'linear-gradient(90deg, #0E2F4B 0%, #0E2F4B 55%, #FFC107 100%)',
          }}
        />
        {showHeaderBody ? (
          <div className={`mx-auto max-w-7xl px-4 md:px-6 ${dense ? 'py-3.5' : 'py-5'}`}>
            {(hasTitle || breadcrumbs.length > 0) && (
              <nav
                className={`${hasTitle || subtitle || actions ? 'mb-2' : ''} flex flex-wrap items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-slate-400`}
              >
                <Link to="/inventory/catalog" className="hover:text-[#0E2F4B]">
                  Inventory
                </Link>
                {breadcrumbs.map((crumb) => (
                  <span key={crumb.label} className="inline-flex items-center gap-1.5">
                    <span className="text-slate-300">/</span>
                    {crumb.to ? (
                      <Link to={crumb.to} className="hover:text-[#0E2F4B]">
                        {crumb.label}
                      </Link>
                    ) : (
                      <span className="text-slate-600">{crumb.label}</span>
                    )}
                  </span>
                ))}
              </nav>
            )}
            {(hasTitle || subtitle || actions) && (
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  {hasTitle ? (
                    <h1 className="truncate text-[1.375rem] font-semibold tracking-tight text-[#0E2F4B] md:text-2xl">
                      {title}
                    </h1>
                  ) : null}
                  {subtitle ? (
                    <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-500">
                      {subtitle}
                    </p>
                  ) : null}
                </div>
                {actions ? (
                  <div className="flex flex-shrink-0 flex-wrap items-center gap-2">
                    {actions}
                  </div>
                ) : null}
              </div>
            )}
          </div>
        ) : (
          <div className="h-1" aria-hidden />
        )}
      </header>
      <div className="mx-auto max-w-7xl px-4 py-5 md:px-6 md:py-6">{children}</div>
    </div>
  );
}

export function InventoryPanel({ children, className = '', flush = false }) {
  return (
    <div
      className={`overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(14,47,75,0.04),0_8px_24px_rgba(14,47,75,0.06)] ${className}`}
    >
      <div className={flush ? '' : 'p-4 md:p-5'}>{children}</div>
    </div>
  );
}

export function StatusPill({ active = true, label }) {
  const on = active !== false;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold tracking-wide ${
        on
          ? 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200/80'
          : 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${on ? 'bg-emerald-500' : 'bg-slate-400'}`}
      />
      {label || (on ? 'Active' : 'Inactive')}
    </span>
  );
}

export function InventoryPrimaryButton({ children, className = '', ...props }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-1.5 rounded-md bg-[#0E2F4B] px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-[#143d65] disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function InventorySecondaryButton({ children, className = '', ...props }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:border-slate-400 hover:bg-slate-50 disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
