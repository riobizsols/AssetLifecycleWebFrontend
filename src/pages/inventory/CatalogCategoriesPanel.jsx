import React from 'react';
import { useSearchParams } from 'react-router-dom';
import InventoryCategoryTabs from '../../components/inventory/InventoryCategoryTabs';
import InventoryCategory from './InventoryCategory';
import InventorySubCategory from './InventorySubCategory';

/**
 * Categories tab panel inside Catalog hub.
 * Category ↔ Sub Category switch stays in-panel (no full-page navigation).
 */
export default function CatalogCategoriesPanel() {
  const [searchParams, setSearchParams] = useSearchParams();
  const sub = searchParams.get('sub') === 'subcategory' ? 'subcategory' : 'category';

  const setSub = (next) => {
    const params = new URLSearchParams(searchParams);
    params.set('tab', 'categories');
    params.set('sub', next);
    setSearchParams(params, { replace: true });
  };

  return (
    <div>
      <InventoryCategoryTabs active={sub} onChange={setSub} />
      {sub === 'subcategory' ? (
        <InventorySubCategory embedded hideTabs />
      ) : (
        <InventoryCategory embedded hideTabs />
      )}
    </div>
  );
}
