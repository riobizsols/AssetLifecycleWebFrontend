import { Link, useLocation } from 'react-router-dom';

const TABS = [
  { label: 'Category', path: '/inventory/category' },
  { label: 'Sub Category', path: '/inventory/sub-category' },
];

export default function InventoryCategoryTabs() {
  const location = useLocation();

  return (
    <div className="mb-3 flex gap-2 px-1">
      {TABS.map((tab) => {
        const active =
          location.pathname === tab.path ||
          location.pathname.startsWith(`${tab.path}/`);
        return (
          <Link
            key={tab.path}
            to={tab.path}
            className={`rounded border px-3 py-1.5 text-sm font-medium transition ${
              active
                ? 'border-[#0E2F4B] bg-white text-[#0E2F4B]'
                : 'border-transparent text-gray-500 hover:text-[#0E2F4B]'
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
