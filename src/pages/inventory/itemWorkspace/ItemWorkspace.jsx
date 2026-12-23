import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import API from '../../../lib/axios';
import { useNavigation } from '../../../hooks/useNavigation';
import InventoryPage, {
  InventoryPanel,
  InventorySecondaryButton,
} from '../../../components/inventory/InventoryPage';
import InventoryTabs from '../../../components/inventory/InventoryTabs';
import ItemsMasterForm from '../../masterData/ItemsMasterForm';
import ItemClassificationTab from './ItemClassificationTab';
import ItemAttributesTab from './ItemAttributesTab';
import ItemSuppliersTab from './ItemSuppliersTab';

const LIST_PATH = '/inventory/items';

export default function ItemWorkspace() {
  const { itemId } = useParams();
  const isNew = !itemId;
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { hasAccess } = useNavigation();

  const [itemName, setItemName] = useState(isNew ? 'New item' : 'Item');

  useEffect(() => {
    if (!itemId) {
      setItemName('New item');
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await API.get(`/items-master/${encodeURIComponent(itemId)}`);
        if (!cancelled) {
          setItemName(res.data?.data?.item_name || itemId);
        }
      } catch {
        if (!cancelled) setItemName(itemId);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [itemId]);

  const tabs = useMemo(() => {
    const list = [
      { id: 'basics', label: 'Basics', visible: true },
      {
        id: 'classification',
        label: 'Classification',
        visible: !isNew && hasAccess('ITEMCATMAP'),
      },
      {
        id: 'attributes',
        label: 'Attributes',
        visible: !isNew && hasAccess('ITEMATTRIBUTES'),
      },
      {
        id: 'suppliers',
        label: 'Suppliers',
        visible: !isNew && hasAccess('SUPPLIERS'),
      },
    ];
    return list.filter((t) => t.visible !== false);
  }, [hasAccess, isNew]);

  const activeTab = (() => {
    const q = searchParams.get('tab');
    if (q && tabs.some((t) => t.id === q)) return q;
    return tabs[0]?.id || 'basics';
  })();

  useEffect(() => {
    const q = searchParams.get('tab');
    if (!q || !tabs.some((t) => t.id === q)) {
      const next = new URLSearchParams(searchParams);
      next.set('tab', tabs[0]?.id || 'basics');
      setSearchParams(next, { replace: true });
    }
  }, [tabs, searchParams, setSearchParams]);

  const handleCreated = (createdId) => {
    navigate(`${LIST_PATH}/${encodeURIComponent(createdId)}?tab=classification`, {
      replace: true,
    });
  };

  return (
    <InventoryPage
      title={itemName}
      subtitle={
        isNew
          ? 'Capture master data first, then classify and link suppliers.'
          : 'Edit master data, classification, attributes, and supplier links in one place.'
      }
      breadcrumbs={[
        { label: 'Items', to: LIST_PATH },
        { label: isNew ? 'Add' : itemName },
      ]}
      actions={
        <InventorySecondaryButton onClick={() => navigate(LIST_PATH)}>
          <ArrowLeft size={16} />
          Back to list
        </InventorySecondaryButton>
      }
    >
      <InventoryPanel flush>
        <div className="border-b border-slate-100 bg-slate-50/60 px-4 pt-3 md:px-5">
          <InventoryTabs
            tabs={tabs}
            activeId={activeTab}
            onChange={(id) => {
              const next = new URLSearchParams(searchParams);
              next.set('tab', id);
              setSearchParams(next, { replace: true });
            }}
          />
        </div>
        <div className="p-4 md:p-6">
          {activeTab === 'basics' && (
            <ItemsMasterForm
              embedded
              listPath={LIST_PATH}
              onCreated={handleCreated}
            />
          )}
          {activeTab === 'classification' && itemId && (
            <ItemClassificationTab itemsId={itemId} />
          )}
          {activeTab === 'attributes' && itemId && (
            <ItemAttributesTab itemsId={itemId} />
          )}
          {activeTab === 'suppliers' && itemId && (
            <ItemSuppliersTab itemsId={itemId} />
          )}
          {isNew && activeTab !== 'basics' && (
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-12 text-center text-sm text-slate-500">
              Save Basics first to unlock Classification, Attributes, and Suppliers.
            </div>
          )}
        </div>
      </InventoryPanel>
    </InventoryPage>
  );
}
