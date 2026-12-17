import { Link, useLocation, useSearchParams } from 'react-router-dom';

/**
 * Shared inventory tab bar.
 * - path mode: [{ id, label, path, visible? }]
 * - query mode: basePath + [{ id, label, visible? }] with ?tab=
 * - controlled: activeId + onChange
 * - variant: "primary" (hub) | "secondary" (nested sub-tabs)
 */
export default function InventoryTabs({
  tabs = [],
  basePath = null,
  activeId = null,
  onChange = null,
  className = '',
  variant = 'primary',
  preserveParams = [],
}) {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const visible = tabs.filter((t) => t.visible !== false);
  if (!visible.length) return null;

  const currentQueryTab = searchParams.get('tab');
  const isSecondary = variant === 'secondary';

  return (
    <div
      className={`${
        isSecondary
          ? 'mb-4 inline-flex flex-wrap gap-1 rounded-lg bg-slate-100/90 p-1'
          : 'mb-0 flex flex-wrap gap-0 border-b border-slate-200'
      } ${className}`}
      role="tablist"
    >
      {visible.map((tab) => {
        let active = false;
        if (onChange && activeId != null) {
          active = activeId === tab.id;
        } else if (basePath) {
          active = (currentQueryTab || visible[0]?.id) === tab.id;
        } else if (tab.path) {
          active =
            location.pathname === tab.path ||
            location.pathname.startsWith(`${tab.path}/`);
        }

        const primaryClass = `relative -mb-px px-4 py-2.5 text-sm font-medium transition ${
          active
            ? 'text-[#0E2F4B]'
            : 'text-slate-500 hover:text-[#0E2F4B]'
        }`;

        const secondaryClass = `rounded-md px-3 py-1.5 text-sm font-medium transition ${
          active
            ? 'bg-white text-[#0E2F4B] shadow-sm ring-1 ring-slate-200/80'
            : 'text-slate-600 hover:text-[#0E2F4B]'
        }`;

        const classNames = isSecondary ? secondaryClass : primaryClass;

        const indicator = !isSecondary && active ? (
          <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-[#FFC107]" />
        ) : null;

        if (onChange) {
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={classNames}
              onClick={() => onChange(tab.id)}
            >
              {tab.label}
              {indicator}
            </button>
          );
        }

        if (basePath) {
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={classNames}
              onClick={() => {
                const next = new URLSearchParams(searchParams);
                next.set('tab', tab.id);
                for (const key of preserveParams) {
                  if (!next.has(key) && searchParams.has(key)) {
                    next.set(key, searchParams.get(key));
                  }
                }
                // Drop nested sub when leaving categories
                if (tab.id !== 'categories') next.delete('sub');
                setSearchParams(next, { replace: true });
              }}
            >
              {tab.label}
              {indicator}
            </button>
          );
        }

        return (
          <Link key={tab.id || tab.path} to={tab.path} role="tab" className={classNames}>
            {tab.label}
            {indicator}
          </Link>
        );
      })}
    </div>
  );
}
