import React, { useEffect, useMemo } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import InventoryPage, { InventoryPanel } from '../../components/inventory/InventoryPage';
import InventoryTabs from '../../components/inventory/InventoryTabs';
import { useNavigation } from '../../hooks/useNavigation';
import CatalogCategoriesPanel from './CatalogCategoriesPanel';
import ItemBrand from '../masterData/ItemBrand';
import ItemManufacturers from './ItemManufacturers';
import ItemModels from './ItemModels';
import Attributes from './Attributes';

const CATALOG_TABS = [
  { id: 'categories', label: 'Categories', appId: 'INVENTORYCATEGORY' },
  { id: 'brands', label: 'Brands', appId: 'ITEMBRAND' },
  { id: 'manufacturers', label: 'Manufacturers', appId: 'ITEMMANUFACTURERS' },
  { id: 'models', label: 'Models', appId: 'ITEMMODELS' },
  { id: 'attributes', label: 'Attributes', appId: 'ATTRIBUTES' },
];

export default function CatalogHub() {
  const { hasAccess } = useNavigation();
  const [searchParams, setSearchParams] = useSearchParams();

  const visibleTabs = useMemo(
    () =>
      CATALOG_TABS.filter((t) => hasAccess(t.appId)).map((t) => ({
        id: t.id,
        label: t.label,
        visible: true,
      })),
    [hasAccess],
  );

  const activeTab = (() => {
    const q = searchParams.get('tab');
    if (q && visibleTabs.some((t) => t.id === q)) return q;
    return visibleTabs[0]?.id || null;
  })();

  useEffect(() => {
    if (!visibleTabs.length) return;
    const q = searchParams.get('tab');
    if (!q || !visibleTabs.some((t) => t.id === q)) {
      const next = new URLSearchParams(searchParams);
      next.set('tab', visibleTabs[0].id);
      setSearchParams(next, { replace: true });
    }
  }, [visibleTabs, searchParams, setSearchParams]);

  if (!visibleTabs.length) {
    return <Navigate to="/not-authorized" replace />;
  }

  return (
    <InventoryPage title="">
      <InventoryPanel flush>
        <div className="border-b border-slate-100 bg-slate-50/60 px-4 pt-3 md:px-5">
          <InventoryTabs basePath="/inventory/catalog" tabs={visibleTabs} />
        </div>
        <div className="p-4 md:p-5">
          {activeTab === 'categories' && <CatalogCategoriesPanel />}
          {activeTab === 'brands' && <ItemBrand embedded />}
          {activeTab === 'manufacturers' && <ItemManufacturers embedded />}
          {activeTab === 'models' && <ItemModels embedded />}
          {activeTab === 'attributes' && <Attributes embedded />}
        </div>
      </InventoryPanel>
    </InventoryPage>
  );
}
