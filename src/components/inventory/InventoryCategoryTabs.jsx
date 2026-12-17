import InventoryTabs from './InventoryTabs';

/**
 * Category / Sub Category nested tabs.
 * Prefer controlled mode (active + onChange) so Catalog hub stays mounted.
 */
export default function InventoryCategoryTabs({
  active = 'category',
  onChange = null,
}) {
  const tabs = [
    { id: 'category', label: 'Category' },
    { id: 'subcategory', label: 'Sub Category' },
  ];

  if (typeof onChange === 'function') {
    return (
      <InventoryTabs
        variant="secondary"
        tabs={tabs}
        activeId={active}
        onChange={onChange}
        className="mb-4"
      />
    );
  }

  // Fallback links (legacy standalone routes)
  return (
    <InventoryTabs
      variant="secondary"
      tabs={[
        { id: 'category', label: 'Category', path: '/inventory/catalog?tab=categories&sub=category' },
        {
          id: 'subcategory',
          label: 'Sub Category',
          path: '/inventory/catalog?tab=categories&sub=subcategory',
        },
      ]}
      className="mb-4"
    />
  );
}
