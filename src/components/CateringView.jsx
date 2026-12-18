import { useState, useEffect, useMemo } from 'react';
import {
  ChefHat, Carrot, FileText, Receipt, BarChart3, Plus, Minus, Search, Trash2, Edit3,
  Check, X, ArrowRightCircle, Sparkles, Calendar, Users, MapPin, IndianRupee, TrendingUp,
  ShoppingBag, ChevronUp, ChevronDown, Lock,
} from 'lucide-react';
import {
  getAllProducts, saveProduct, deleteProduct, getAllBills, getAllPurchases,
  getAllExpenses, getProfile, getAllClients,
} from '../store';
import {
  formatCurrency, getAllUnits, belongsToProfile,
  isCancelledBill, countsAsSales, amountDue, INVOICE_TYPES, localToday,
} from '../utils';
import {
  CATERING_CATEGORIES, MEAL_TYPES, SAMPLE_CATERING_ITEMS,
  computeCateringAnalytics, buildCateringDraft, billPaidAmount,
} from '../utils/catering';
import { useLang, t, catLabel } from '../utils/i18n';
import { useOwnerLock } from '../utils/ownerLock';
import { OwnerPinGate } from './OwnerPinGate';
import { toast } from './Toast';
import { confirmAction } from './ConfirmModal';

const itemCategories = [...CATERING_CATEGORIES, 'Other'];
const productCategory = (product) => CATERING_CATEGORIES.includes(product.category) ? product.category : 'Other';

const emptyItemForm = {
  name: '',
  category: 'Vegetables',
  unit: 'Kg',
  purchasePrice: '',
  sellingPrice: '',
  taxPercent: '0',
  hsn: '',
  stock: '',
  kind: 'goods',
  description: '',
};

export default function CateringView({ onNewDocument, onEditBill, onConvertQuotation }) {
  const [lang] = useLang();
  const { hasPin, unlocked } = useOwnerLock();
  const [tab, setTab] = useState('items');
  const [products, setProducts] = useState([]);
  const [bills, setBills] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);

  // Items tab state
  const [catFilter, setCatFilter] = useState('All');
  const [itemSearch, setItemSearch] = useState('');
  const [showItemForm, setShowItemForm] = useState(false);
  const [editingItemId, setEditingItemId] = useState(null);
  const [itemForm, setItemForm] = useState({ ...emptyItemForm });
  const [quickEditId, setQuickEditId] = useState(null);
  const [quickRates, setQuickRates] = useState({ purchasePrice: '', sellingPrice: '' });
  const [seeding, setSeeding] = useState(false);

  // Event Estimator / Quotation Builder state
  const [eventForm, setEventForm] = useState({
    eventName: '',
    eventDate: localToday(),
    guestCount: 100,
    venue: '',
    mealType: 'Lunch',
    advancePaid: '',
  });
  const [selectedEstItems, setSelectedEstItems] = useState([]);
  const [estPickerSearch, setEstPickerSearch] = useState('');
  const [clients, setClients] = useState([]);
  const [selectedClientId, setSelectedClientId] = useState('');
  const [showCartDrawer, setShowCartDrawer] = useState(false);

  // Billing search
  const [billSearch, setBillSearch] = useState('');

  const units = useMemo(() => getAllUnits(), []);
  const currency = 'INR';

  const loadAll = async () => {
    setLoading(true);
    try {
      const [prof, prodList, billList, purchList, expList, clientList] = await Promise.all([
        getProfile().catch(() => null),
        getAllProducts().catch(() => []),
        getAllBills().catch(() => []),
        getAllPurchases().catch(() => []),
        getAllExpenses().catch(() => []),
        getAllClients().catch(() => []),
      ]);
      setProducts(prodList || []);
      setBills((billList || []).filter((b) => belongsToProfile(b, prof)));
      setPurchases((purchList || []).filter((p) => belongsToProfile(p, prof)));
      setExpenses((expList || []).filter((e) => belongsToProfile(e, prof)));
      setClients(clientList || []);
    } catch {
      toast('Failed to load catering data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const analytics = useMemo(
    () => computeCateringAnalytics(bills, purchases, expenses, products),
    [bills, purchases, expenses, products],
  );

  // Filtered vegetables & items
  const filteredItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== 'All' && productCategory(p) !== catFilter) return false;
      if (!q) return true;
      return (
        (p.name || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q)
      );
    });
  }, [products, catFilter, itemSearch]);

  const handleSeedSamples = async () => {
    setSeeding(true);
    try {
      const existingNames = new Set(products.map((p) => (p.name || '').trim().toLowerCase()));
      let added = 0;
      for (const sample of SAMPLE_CATERING_ITEMS) {
        if (existingNames.has(sample.name.toLowerCase())) continue;
        await saveProduct({
          ...sample,
          rate: sample.sellingPrice,
          gstTreatment: sample.taxPercent === 0 ? 'exempt' : 'taxable',
        });
        added += 1;
      }
      await loadAll();
      toast(added > 0 ? `Added ${added} vegetables & catering items` : 'All sample items are already in your list', 'success');
    } catch {
      toast('Failed to load sample items', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const openAddItem = (category) => {
    setCatFilter(category);
    setItemSearch('');
    setEditingItemId(null);
    setItemForm({
      ...emptyItemForm,
      category: category === 'All' ? emptyItemForm.category : category,
      unit: category === 'Menu / Dishes' ? 'Plate' : category === 'Labour & Equipment' ? 'Day' : 'Kg',
    });
    setShowItemForm(true);
  };

  const openEditItem = (p) => {
    setEditingItemId(p.id);
    setItemForm({
      name: p.name || '',
      category: p.category || 'Vegetables',
      unit: p.unit || 'Kg',
      purchasePrice: p.purchasePrice ?? '',
      sellingPrice: p.sellingPrice ?? p.rate ?? '',
      taxPercent: String(p.taxPercent ?? 0),
      hsn: p.hsn || '',
      stock: p.stock ?? '',
      kind: p.kind || 'goods',
      description: p.description || '',
    });
    setShowItemForm(true);
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    if (!itemForm.name.trim()) {
      toast('Please enter item / vegetable name', 'error');
      return;
    }
    const selling = Number(itemForm.sellingPrice) || 0;
    const purchase = Number(itemForm.purchasePrice) || 0;
    const tax = Number(itemForm.taxPercent) || 0;
    try {
      await saveProduct({
        ...(editingItemId ? { id: editingItemId } : {}),
        name: itemForm.name.trim(),
        category: itemForm.category,
        unit: itemForm.unit,
        purchasePrice: purchase,
        sellingPrice: selling,
        rate: selling,
        taxPercent: tax,
        gstTreatment: tax === 0 ? 'exempt' : 'taxable',
        hsn: itemForm.hsn.trim(),
        stock: itemForm.kind === 'service' ? 0 : (Number(itemForm.stock) || 0),
        kind: itemForm.kind,
        description: itemForm.description.trim(),
      });
      if (!editingItemId && catFilter !== 'All') setCatFilter(productCategory(itemForm));
      setShowItemForm(false);
      await loadAll();
      toast(editingItemId ? 'Item updated' : 'Item added to list', 'success');
    } catch {
      toast('Failed to save item', 'error');
    }
  };

  const handleDeleteItem = async (p) => {
    const ok = await confirmAction(`Delete "${p.name}" from your items list?`);
    if (!ok) return;
    try {
      await deleteProduct(p.id);
      await loadAll();
      toast('Item deleted', 'info');
    } catch {
      toast('Failed to delete item', 'error');
    }
  };

  const startQuickRate = (p) => {
    setQuickEditId(p.id);
    setQuickRates({
      purchasePrice: String(p.purchasePrice ?? 0),
      sellingPrice: String(p.sellingPrice ?? p.rate ?? 0),
    });
  };

  const saveQuickRate = async (p) => {
    const purchasePrice = Number(quickRates.purchasePrice) || 0;
    const sellingPrice = Number(quickRates.sellingPrice) || 0;
    try {
      await saveProduct({
        ...p,
        purchasePrice,
        sellingPrice,
        rate: sellingPrice,
      });
      setQuickEditId(null);
      await loadAll();
      toast(`Updated rates for ${p.name}`, 'success');
    } catch {
      toast('Failed to update rate', 'error');
    }
  };

  // Estimator helpers
  const addProductToEstimate = (p) => {
    setSelectedEstItems((prev) => {
      const idx = prev.findIndex((x) => x.productId === p.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      const defaultQty = (p.unit === 'Plate' || p.unit === 'Thali' || p.unit === 'Pax')
        ? Math.max(1, Number(eventForm.guestCount) || 1)
        : 1;
      return [
        ...prev,
        {
          productId: p.id,
          name: p.name,
          category: p.category || '',
          unit: p.unit || 'Kg',
          quantity: defaultQty,
          costRate: Number(p.purchasePrice) || 0,
          rate: Number(p.sellingPrice ?? p.rate) || 0,
          taxPercent: Number(p.taxPercent) || 0,
          hsn: p.hsn || '',
          description: p.description || '',
        },
      ];
    });
  };

  const updateEstItem = (idx, field, val) => {
    setSelectedEstItems((prev) => prev.map((it, i) => (i === idx ? { ...it, [field]: val } : it)));
  };

  const removeEstItem = (idx) => {
    setSelectedEstItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const estimateTotals = useMemo(() => {
    let cost = 0;
    let subtotal = 0;
    for (const it of selectedEstItems) {
      const qty = Number(it.quantity) || 0;
      const rate = Number(it.rate) || 0;
      const costRate = Number(it.costRate) || 0;
      const lineSub = qty * rate;
      cost += qty * costRate;
      subtotal += lineSub;
    }
    const grandTotal = subtotal;
    const pax = Math.max(1, Number(eventForm.guestCount) || 1);
    return {
      cost,
      subtotal,
      tax: 0,
      grandTotal,
      profit: subtotal - cost,
      perPlate: grandTotal / pax,
    };
  }, [selectedEstItems, eventForm.guestCount]);

  const launchFromEstimate = (invoiceType) => {
    if (selectedEstItems.length === 0) {
      toast('Add at least one vegetable, dish, or item first', 'warning');
      return;
    }
    const chosenClient = clients.find((c) => c.id === selectedClientId) || null;
    const draft = buildCateringDraft({
      invoiceType,
      catering: eventForm,
      items: selectedEstItems,
      client: chosenClient,
    });
    onNewDocument?.(draft);
  };

  const adjustProductQty = (p, delta) => {
    setSelectedEstItems((prev) => {
      const idx = prev.findIndex((x) => x.productId === p.id);
      if (idx === -1) return prev;
      const nextQty = (Number(prev[idx].quantity) || 0) + delta;
      if (nextQty <= 0) return prev.filter((_, i) => i !== idx);
      const next = [...prev];
      next[idx] = { ...next[idx], quantity: nextQty };
      return next;
    });
  };

  const quotationBills = useMemo(
    () => bills.filter((b) => !isCancelledBill(b) && ['quotation', 'proforma'].includes(b.invoiceType)),
    [bills],
  );

  const salesAndChallanBills = useMemo(() => {
    const q = billSearch.trim().toLowerCase();
    return bills.filter((b) => {
      if (isCancelledBill(b)) return false;
      if (!countsAsSales(b) && b.invoiceType !== 'delivery-challan') return false;
      if (!q) return true;
      return (
        (b.invoiceNumber || '').toLowerCase().includes(q) ||
        (b.client?.name || '').toLowerCase().includes(q) ||
        (b.catering?.eventName || '').toLowerCase().includes(q) ||
        (b.catering?.venue || '').toLowerCase().includes(q)
      );
    });
  }, [bills, billSearch]);

  const estPickerItems = useMemo(() => {
    const q = estPickerSearch.trim().toLowerCase();
    return products.filter((p) =>
      !q ||
      (p.name || '').toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q)
    );
  }, [products, estPickerSearch]);

  return (
    <div className="page-container" style={{ maxWidth: '1280px', margin: '0 auto' }}>
      {/* Header */}
      <div className="card" style={{ marginBottom: '1rem', display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: 44, height: 44, borderRadius: '12px',
            background: 'linear-gradient(135deg, #16a34a, #059669)',
            color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <ChefHat size={24} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.35rem' }}>{t(lang, 'hubTitle')}</h1>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              {t(lang, 'hubSubtitle')}
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            className="btn btn-secondary"
            onClick={() => onNewDocument?.(buildCateringDraft({ invoiceType: 'quotation', catering: eventForm, items: [] }))}
          >
            <FileText size={16} /> {t(lang, 'newQuotation')}
          </button>
          <button
            className="btn btn-primary"
            onClick={() => onNewDocument?.(buildCateringDraft({ invoiceType: 'bill-of-supply', catering: eventForm, items: [] }))}
          >
            <Plus size={16} /> {t(lang, 'newBill')}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        {[
          { id: 'items', label: t(lang, 'tabItems'), icon: Carrot, count: products.length },
          { id: 'quotations', label: t(lang, 'tabQuotations'), icon: FileText, count: quotationBills.length },
          { id: 'billing', label: t(lang, 'tabBilling'), icon: Receipt, count: salesAndChallanBills.length },
          { id: 'analytics', label: t(lang, 'tabAnalytics'), icon: BarChart3 },
        ].map((tabItem) => {
          const Icon = tabItem.icon;
          const active = tab === tabItem.id;
          return (
            <button
              key={tabItem.id}
              onClick={() => setTab(tabItem.id)}
              className={`btn ${active ? 'btn-primary' : 'btn-secondary'}`}
              style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}
            >
              <Icon size={16} />
              <span>{tabItem.label}</span>
              {tabItem.id === 'analytics' && hasPin && !unlocked && <Lock size={13} />}
              {typeof tabItem.count === 'number' && (
                <span style={{
                  fontSize: '0.75rem', padding: '0.05rem 0.45rem', borderRadius: '999px',
                  background: active ? 'rgba(255,255,255,0.22)' : 'var(--bg-subtle, rgba(128,128,128,0.14))',
                }}>
                  {tabItem.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {loading && <div className="card">{t(lang, 'loading')}</div>}

      {/* TAB 1: VEGETABLES & ITEMS LIST */}
      {!loading && tab === 'items' && (
        <div className="card">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center', flex: '1 1 320px' }}>
              <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 320 }}>
                <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  className="form-input"
                  style={{ paddingLeft: '2rem', width: '100%' }}
                  placeholder={t(lang, 'searchItemsPlaceholder')}
                  value={itemSearch}
                  onChange={(e) => setItemSearch(e.target.value)}
                />
              </div>
              <button className="btn btn-secondary" onClick={handleSeedSamples} disabled={seeding}>
                <Sparkles size={15} /> {seeding ? t(lang, 'loading') : t(lang, 'loadSampleItems')}
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            {['All', ...itemCategories].map((category) => {
              const label = catLabel(lang, category);
              const addLabel = category === 'All' ? t(lang, 'addItemBtn') : `${t(lang, 'addItemBtn')} (${label})`;
              return (
                <div key={category} style={{ display: 'inline-flex' }}>
                  <button
                    type="button"
                    onClick={() => setCatFilter(category)}
                    aria-pressed={catFilter === category}
                    className={`btn btn-sm ${catFilter === category ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ borderTopRightRadius: 0, borderBottomRightRadius: 0 }}
                  >
                    {label}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    style={{ borderTopLeftRadius: 0, borderBottomLeftRadius: 0 }}
                    aria-label={addLabel}
                    title={addLabel}
                    onClick={() => openAddItem(category)}
                  >
                    <Plus size={15} aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Add / Edit Item Form */}
          {showItemForm && (
            <form onSubmit={handleSaveItem} style={{
              padding: '1rem', marginBottom: '1rem', borderRadius: '10px',
              border: '1px solid var(--border)', background: 'var(--bg-subtle, rgba(128,128,128,0.06))',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <strong>{editingItemId ? 'Edit Item' : 'Add Vegetable / Catering Item'}</strong>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowItemForm(false)}>
                  <X size={14} />
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.75rem' }}>
                <div>
                  <label className="form-label">Item / Vegetable Name *</label>
                  <input className="form-input" value={itemForm.name} onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} placeholder="e.g. Onion (Pyaz)" required />
                </div>
                <div>
                  <label className="form-label">Category</label>
                  <select className="form-select" value={itemForm.category} onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}>
                    {!itemCategories.includes(itemForm.category) && <option value={itemForm.category}>{itemForm.category}</option>}
                    {itemCategories.map((c) => <option key={c} value={c}>{catLabel(lang, c)}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Unit</label>
                  <select className="form-select" value={itemForm.unit} onChange={(e) => setItemForm({ ...itemForm, unit: e.target.value })}>
                    {units.map((u) => <option key={u.label} value={u.label}>{u.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Type</label>
                  <select className="form-select" value={itemForm.kind} onChange={(e) => setItemForm({ ...itemForm, kind: e.target.value })}>
                    <option value="goods">Ingredient / Vegetable (Stock)</option>
                    <option value="service">Dish / Labour (No Stock)</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">{t(lang, 'purchaseRateLabel')}</label>
                  <input type="number" step="0.01" className="form-input" value={itemForm.purchasePrice} onChange={(e) => setItemForm({ ...itemForm, purchasePrice: e.target.value })} placeholder="0" />
                </div>
                <div>
                  <label className="form-label">{t(lang, 'billingRateLabel')}</label>
                  <input type="number" step="0.01" className="form-input" value={itemForm.sellingPrice} onChange={(e) => setItemForm({ ...itemForm, sellingPrice: e.target.value })} placeholder="0" />
                </div>
                {itemForm.kind === 'goods' && (
                  <div>
                    <label className="form-label">{t(lang, 'stockLabel')}</label>
                    <input type="number" step="0.01" className="form-input" value={itemForm.stock} onChange={(e) => setItemForm({ ...itemForm, stock: e.target.value })} placeholder="0" />
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.75rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowItemForm(false)}>{t(lang, 'cancel')}</button>
                <button type="submit" className="btn btn-primary">{editingItemId ? t(lang, 'saveChanges') : t(lang, 'addItemSave')}</button>
              </div>
            </form>
          )}

          {/* Items Table */}
          {filteredItems.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
              {t(lang, 'noItemsMsg')}
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="table" style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th>{t(lang, 'colItem')}</th>
                    <th>{t(lang, 'colCategory')}</th>
                    <th>{t(lang, 'colUnit')}</th>
                    {unlocked && <th style={{ textAlign: 'right' }}>{t(lang, 'colPurchaseRate')}</th>}
                    <th style={{ textAlign: 'right' }}>{t(lang, 'colBillingRate')}</th>
                    <th style={{ textAlign: 'right' }}>{t(lang, 'colStock')}</th>
                    <th style={{ textAlign: 'center' }}>{t(lang, 'colSelect')}</th>
                    <th style={{ textAlign: 'right' }}>{t(lang, 'colActions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((p) => {
                    const isQuick = quickEditId === p.id;
                    const pickedItem = selectedEstItems.find((x) => x.productId === p.id);
                    return (
                      <tr key={p.id}>
                        <td>
                          <strong>{p.name}</strong>
                          {p.description && <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{p.description}</div>}
                        </td>
                        <td>
                          <span style={{
                            fontSize: '0.75rem', padding: '0.15rem 0.5rem', borderRadius: '999px',
                            background: 'rgba(16, 185, 129, 0.12)', color: '#059669',
                          }}>
                            {catLabel(lang, p.category || 'General')}
                          </span>
                        </td>
                        <td>{p.unit || 'Kg'}</td>
                        {unlocked && (
                          <td style={{ textAlign: 'right' }}>
                            {isQuick ? (
                              <input
                                type="number"
                                step="0.01"
                                className="form-input"
                                style={{ width: 90, textAlign: 'right', padding: '0.2rem 0.4rem' }}
                                value={quickRates.purchasePrice}
                                onChange={(e) => setQuickRates({ ...quickRates, purchasePrice: e.target.value })}
                              />
                            ) : (
                              formatCurrency(p.purchasePrice || 0, currency)
                            )}
                          </td>
                        )}
                        <td style={{ textAlign: 'right' }}>
                          {isQuick ? (
                            <input
                              type="number"
                              step="0.01"
                              className="form-input"
                              style={{ width: 90, textAlign: 'right', padding: '0.2rem 0.4rem' }}
                              value={quickRates.sellingPrice}
                              onChange={(e) => setQuickRates({ ...quickRates, sellingPrice: e.target.value })}
                            />
                          ) : (
                            <strong>{formatCurrency(p.sellingPrice ?? p.rate ?? 0, currency)}</strong>
                          )}
                        </td>
                        <td style={{ textAlign: 'right' }}>{p.kind === 'service' ? '—' : `${p.stock ?? 0} ${p.unit || ''}`}</td>
                        <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                          {pickedItem ? (
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', background: 'rgba(16, 185, 129, 0.12)', padding: '0.15rem 0.35rem', borderRadius: '8px' }}>
                              <button type="button" className="btn btn-secondary btn-sm" style={{ padding: '0.15rem 0.4rem' }} onClick={() => adjustProductQty(p, -1)} title="Decrease qty">
                                <Minus size={12} />
                              </button>
                              <strong style={{ minWidth: 28, textAlign: 'center', fontSize: '0.82rem', color: '#059669' }}>
                                {pickedItem.quantity}
                              </strong>
                              <button type="button" className="btn btn-primary btn-sm" style={{ padding: '0.15rem 0.4rem' }} onClick={() => adjustProductQty(p, 1)} title="Increase qty">
                                <Plus size={12} />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => addProductToEstimate(p)}
                              title="Add to client quotation / bill"
                            >
                              <Plus size={13} /> {t(lang, 'addBtn')}
                            </button>
                          )}
                        </td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          {isQuick ? (
                            <>
                              <button className="btn btn-primary btn-sm" onClick={() => saveQuickRate(p)} title="Save daily rates"><Check size={14} /></button>{' '}
                              <button className="btn btn-secondary btn-sm" onClick={() => setQuickEditId(null)} title="Cancel"><X size={14} /></button>
                            </>
                          ) : (
                            <>
                              <button className="btn btn-secondary btn-sm" onClick={() => startQuickRate(p)} title="Quick update daily rate">{t(lang, 'rateBtn')}</button>{' '}
                              <button className="btn btn-secondary btn-sm" onClick={() => openEditItem(p)} title="Edit item"><Edit3 size={14} /></button>{' '}
                              <button className="btn btn-secondary btn-sm" onClick={() => handleDeleteItem(p)} title="Delete item"><Trash2 size={14} /></button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: QUOTATIONS & EVENT ESTIMATOR */}
      {!loading && tab === 'quotations' && (
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div className="card">
            <h2 style={{ marginTop: 0, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Calendar size={18} /> Event &amp; Quotation Estimator
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.75rem', marginBottom: '1rem' }}>
              <div>
                <label className="form-label">Event / Function Name</label>
                <input
                  className="form-input"
                  placeholder="e.g. Sharma Wedding Reception"
                  value={eventForm.eventName}
                  onChange={(e) => setEventForm({ ...eventForm, eventName: e.target.value })}
                />
              </div>
              <div>
                <label className="form-label">Event Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={eventForm.eventDate}
                  onChange={(e) => setEventForm({ ...eventForm, eventDate: e.target.value })}
                />
              </div>
              <div>
                <label className="form-label">Guests / Plates (Pax)</label>
                <input
                  type="number"
                  min="1"
                  className="form-input"
                  value={eventForm.guestCount}
                  onChange={(e) => setEventForm({ ...eventForm, guestCount: Number(e.target.value) || 0 })}
                />
              </div>
              <div>
                <label className="form-label">Meal Type</label>
                <select
                  className="form-select"
                  value={eventForm.mealType}
                  onChange={(e) => setEventForm({ ...eventForm, mealType: e.target.value })}
                >
                  {MEAL_TYPES.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Venue / Location</label>
                <input
                  className="form-input"
                  placeholder="e.g. City Lawn / Hall"
                  value={eventForm.venue}
                  onChange={(e) => setEventForm({ ...eventForm, venue: e.target.value })}
                />
              </div>
            </div>

            {/* Quick Pick from Vegetables & Items */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
              <div style={{ border: '1px solid var(--border)', borderRadius: '10px', padding: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', gap: '0.5rem' }}>
                  <strong style={{ fontSize: '0.9rem' }}>Pick Vegetables / Dishes / Labour</strong>
                  <input
                    className="form-input"
                    style={{ maxWidth: 180, padding: '0.25rem 0.5rem', fontSize: '0.82rem' }}
                    placeholder="Filter items..."
                    value={estPickerSearch}
                    onChange={(e) => setEstPickerSearch(e.target.value)}
                  />
                </div>
                <div style={{ maxHeight: 260, overflowY: 'auto', display: 'grid', gap: '0.35rem' }}>
                  {estPickerItems.length === 0 ? (
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '0.5rem' }}>
                      No items yet. Load samples in the Vegetables &amp; Items tab.
                    </div>
                  ) : estPickerItems.map((p) => (
                    <div
                      key={p.id}
                      style={{
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        padding: '0.35rem 0.5rem', borderRadius: '6px',
                        background: 'var(--bg-subtle, rgba(128,128,128,0.06))',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{p.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {p.category || 'Item'} · {formatCurrency(p.sellingPrice ?? p.rate ?? 0, currency)} / {p.unit}
                        </div>
                      </div>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => addProductToEstimate(p)}>
                        <Plus size={14} /> Add
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Selected Estimate Lines */}
              <div style={{ border: '1px solid var(--border)', borderRadius: '10px', padding: '0.75rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <strong style={{ fontSize: '0.9rem' }}>Selected Items for Quotation / Bill ({selectedEstItems.length})</strong>
                  {selectedEstItems.length === 0 ? (
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '1.5rem 0', textAlign: 'center' }}>
                      Click <strong>+ Add</strong> on vegetables, dishes, or labour to build your event estimate.
                    </div>
                  ) : (
                    <div style={{ maxHeight: 220, overflowY: 'auto', marginTop: '0.5rem' }}>
                      <table className="table" style={{ width: '100%', fontSize: '0.82rem' }}>
                        <thead>
                          <tr>
                            <th>Item</th>
                            <th style={{ width: 70 }}>Qty</th>
                            <th style={{ width: 85 }}>Rate</th>
                            <th style={{ textAlign: 'right' }}>Total</th>
                            <th></th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedEstItems.map((it, idx) => (
                            <tr key={it.productId || idx}>
                              <td>{it.name} <span style={{ color: 'var(--text-muted)' }}>({it.unit})</span></td>
                              <td>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.1"
                                  className="form-input"
                                  style={{ padding: '0.15rem 0.35rem', width: 62 }}
                                  value={it.quantity}
                                  onChange={(e) => updateEstItem(idx, 'quantity', Number(e.target.value) || 0)}
                                />
                              </td>
                              <td>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  className="form-input"
                                  style={{ padding: '0.15rem 0.35rem', width: 78 }}
                                  value={it.rate}
                                  onChange={(e) => updateEstItem(idx, 'rate', Number(e.target.value) || 0)}
                                />
                              </td>
                              <td style={{ textAlign: 'right' }}>
                                {formatCurrency((Number(it.quantity) || 0) * (Number(it.rate) || 0), currency)}
                              </td>
                              <td>
                                <button type="button" className="btn btn-secondary btn-sm" onClick={() => removeEstItem(idx)}>
                                  <X size={12} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Summary Footer */}
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: '0.65rem', marginTop: '0.65rem' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', fontSize: '0.85rem', marginBottom: '0.65rem' }}>
                    <span>{t(lang, 'colPurchaseRate')}: <strong>{formatCurrency(estimateTotals.cost, currency)}</strong></span>
                    <span>{t(lang, 'totalLabel')}: <strong>{formatCurrency(estimateTotals.grandTotal, currency)}</strong></span>
                    <span>{t(lang, 'perPlateLabel')} ({eventForm.guestCount || 1} Pax): <strong>{formatCurrency(estimateTotals.perPlate, currency)}</strong></span>
                    <span style={{ color: estimateTotals.profit >= 0 ? '#059669' : '#dc2626' }}>
                      {t(lang, 'estProfitLabel')}: <strong>{formatCurrency(estimateTotals.profit, currency)}</strong>
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button type="button" className="btn btn-secondary" onClick={() => launchFromEstimate('quotation')}>
                      <FileText size={15} /> {t(lang, 'getQuotationBtn')}
                    </button>
                    <button type="button" className="btn btn-primary" onClick={() => launchFromEstimate('bill-of-supply')}>
                      <Receipt size={15} /> {t(lang, 'submitBillBtn')}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Saved Quotations List */}
          <div className="card">
            <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>Saved Quotations &amp; Estimates ({quotationBills.length})</h3>
            {quotationBills.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', padding: '1rem 0' }}>
                No quotations yet. Use the Event Estimator above or click <strong>New Quotation</strong>.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="table" style={{ width: '100%' }}>
                  <thead>
                    <tr>
                      <th>Quote #</th>
                      <th>Date</th>
                      <th>Client</th>
                      <th>Event / Pax</th>
                      <th style={{ textAlign: 'right' }}>Amount</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quotationBills.map((q) => (
                      <tr key={q.id}>
                        <td><strong>{q.invoiceNumber || q.id}</strong></td>
                        <td>{q.invoiceDate || q.date || '—'}</td>
                        <td>{q.client?.name || 'Walk-in'}</td>
                        <td>
                          {q.catering?.eventName || '—'}
                          {Number(q.catering?.guestCount) > 0 && (
                            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginLeft: '0.4rem' }}>
                              ({q.catering.guestCount} Pax)
                            </span>
                          )}
                        </td>
                        <td style={{ textAlign: 'right' }}><strong>{formatCurrency(amountDue(q), currency)}</strong></td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <button className="btn btn-secondary btn-sm" onClick={() => onEditBill?.(q)}>
                            <Edit3 size={14} /> Edit
                          </button>{' '}
                          <button className="btn btn-primary btn-sm" onClick={() => onConvertQuotation?.(q)}>
                            <ArrowRightCircle size={14} /> Convert to Bill
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Item Procurement, Spend & Stock Left */}
          <div className="card">
            <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>{t(lang, 'procAnalysisTitle')}</h3>
            {analytics.itemBalance.length === 0 ? (
              <div style={{ color: 'var(--text-muted)' }}>{t(lang, 'noProcMsg')}</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="table" style={{ width: '100%' }}>
                  <thead>
                    <tr>
                      <th>{t(lang, 'colItem')}</th>
                      <th>{t(lang, 'colCategory')}</th>
                      <th style={{ textAlign: 'right' }}>{t(lang, 'colProcured')}</th>
                      <th style={{ textAlign: 'right' }}>{t(lang, 'colSpent')}</th>
                      <th style={{ textAlign: 'right' }}>{t(lang, 'colUsed')}</th>
                      <th style={{ textAlign: 'right' }}>{t(lang, 'colLeftQty')}</th>
                      <th style={{ textAlign: 'right' }}>{t(lang, 'colLeftVal')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.itemBalance.map((row) => (
                      <tr key={row.id || row.name}>
                        <td><strong>{row.name}</strong></td>
                        <td>{catLabel(lang, row.category)}</td>
                        <td style={{ textAlign: 'right' }}>{row.procuredQty} {row.unit}</td>
                        <td style={{ textAlign: 'right' }}>{formatCurrency(row.procuredSpend, currency)}</td>
                        <td style={{ textAlign: 'right' }}>{row.usedQty} {row.unit}</td>
                        <td style={{ textAlign: 'right', color: row.leftQty <= 5 ? '#d97706' : '#059669' }}>
                          <strong>{row.leftQty} {row.unit}</strong>
                        </td>
                        <td style={{ textAlign: 'right' }}><strong>{formatCurrency(row.leftValue, currency)}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: BILLING & PAYMENTS */}
      {!loading && tab === 'billing' && (
        <div className="card">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: 340 }}>
              <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                className="form-input"
                style={{ paddingLeft: '2rem', width: '100%' }}
                placeholder="Search bill #, client, event, venue..."
                value={billSearch}
                onChange={(e) => setBillSearch(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                className="btn btn-secondary"
                onClick={() => onNewDocument?.(buildCateringDraft({ invoiceType: 'bill-of-supply', catering: eventForm, items: [] }))}
              >
                + Bill of Supply (No GST)
              </button>
              <button
                className="btn btn-primary"
                onClick={() => onNewDocument?.(buildCateringDraft({ invoiceType: 'tax-invoice', catering: eventForm, items: [] }))}
              >
                <Plus size={16} /> New Tax Invoice
              </button>
            </div>
          </div>

          {salesAndChallanBills.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
              No catering bills yet. Create a new bill or convert a quotation.
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="table" style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th>Bill #</th>
                    <th>Type</th>
                    <th>Date</th>
                    <th>Client</th>
                    <th>Event / Pax</th>
                    <th style={{ textAlign: 'right' }}>Total</th>
                    <th style={{ textAlign: 'right' }}>Paid</th>
                    <th style={{ textAlign: 'right' }}>Due</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {salesAndChallanBills.map((b) => {
                    const total = amountDue(b);
                    const paid = Math.min(total, billPaidAmount(b));
                    const due = Math.max(0, total - paid);
                    return (
                      <tr key={b.id}>
                        <td><strong>{b.invoiceNumber || b.id}</strong></td>
                        <td>{INVOICE_TYPES[b.invoiceType]?.label || b.invoiceType}</td>
                        <td>{b.invoiceDate || b.date || '—'}</td>
                        <td>{b.client?.name || 'Walk-in'}</td>
                        <td>
                          {b.catering?.eventName || '—'}
                          {Number(b.catering?.guestCount) > 0 && (
                            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginLeft: '0.4rem' }}>
                              ({b.catering.guestCount} Pax)
                            </span>
                          )}
                        </td>
                        <td style={{ textAlign: 'right' }}><strong>{formatCurrency(total, currency)}</strong></td>
                        <td style={{ textAlign: 'right', color: '#059669' }}>{formatCurrency(paid, currency)}</td>
                        <td style={{ textAlign: 'right', color: due > 0 ? '#dc2626' : 'var(--text-muted)' }}>{formatCurrency(due, currency)}</td>
                        <td style={{ textAlign: 'right' }}>
                          <button className="btn btn-secondary btn-sm" onClick={() => onEditBill?.(b)}>
                            <Edit3 size={14} /> Open
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: CATERING ANALYTICS (PIN-LOCKED WHEN OWNER PIN IS SET) */}
      {!loading && tab === 'analytics' && !unlocked && (
        <OwnerPinGate sectionName={t(lang, 'tabAnalytics')} />
      )}
      {!loading && tab === 'analytics' && unlocked && (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {/* KPI Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem' }}>
            <div className="card">
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <IndianRupee size={15} /> Total Billed Revenue
              </div>
              <div style={{ fontSize: '1.45rem', fontWeight: 700, marginTop: '0.25rem' }}>
                {formatCurrency(analytics.totalBilled, currency)}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {analytics.salesCount} bills · Due: {formatCurrency(analytics.totalDue, currency)}
              </div>
            </div>

            <div className="card">
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Carrot size={15} /> Veg, Purchases &amp; Expenses
              </div>
              <div style={{ fontSize: '1.45rem', fontWeight: 700, marginTop: '0.25rem' }}>
                {formatCurrency(analytics.effectiveCost, currency)}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Purchases: {formatCurrency(analytics.purchaseSpend, currency)} · Expenses: {formatCurrency(analytics.expenseSpend, currency)}
              </div>
            </div>

            <div className="card">
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <TrendingUp size={15} /> Net Profit &amp; Margin
              </div>
              <div style={{ fontSize: '1.45rem', fontWeight: 700, marginTop: '0.25rem', color: analytics.netProfit >= 0 ? '#059669' : '#dc2626' }}>
                {formatCurrency(analytics.netProfit, currency)}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Margin: {analytics.profitMargin.toFixed(1)}%
              </div>
            </div>

            <div className="card">
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <FileText size={15} /> Quotation Pipeline
              </div>
              <div style={{ fontSize: '1.45rem', fontWeight: 700, marginTop: '0.25rem' }}>
                {formatCurrency(analytics.quotationValue, currency)}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {analytics.quotationCount} quotes · {analytics.conversionRate.toFixed(0)}% converted
              </div>
            </div>

            <div className="card">
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Users size={15} /> Guests Served &amp; Per Plate
              </div>
              <div style={{ fontSize: '1.45rem', fontWeight: 700, marginTop: '0.25rem' }}>
                {analytics.totalPax} Pax
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Avg / Plate: {formatCurrency(analytics.avgPerPlate, currency)} ({analytics.eventCount} events)
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1rem' }}>
            {/* Category Breakdown */}
            <div className="card">
              <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>Category Breakdown</h3>
              {analytics.categoryBreakdown.length === 0 ? (
                <div style={{ color: 'var(--text-muted)' }}>No category activity yet.</div>
              ) : (
                <table className="table" style={{ width: '100%', fontSize: '0.88rem' }}>
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th style={{ textAlign: 'right' }}>Items</th>
                      <th style={{ textAlign: 'right' }}>Quoted</th>
                      <th style={{ textAlign: 'right' }}>Billed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.categoryBreakdown.map((c) => (
                      <tr key={c.category}>
                        <td><strong>{c.category}</strong></td>
                        <td style={{ textAlign: 'right' }}>{c.itemCount}</td>
                        <td style={{ textAlign: 'right' }}>{formatCurrency(c.quotedValue, currency)}</td>
                        <td style={{ textAlign: 'right' }}><strong>{formatCurrency(c.billedValue, currency)}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Upcoming Events */}
            <div className="card">
              <h3 style={{ marginTop: 0, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <MapPin size={16} /> Upcoming Catering Events ({analytics.upcomingEvents.length})
              </h3>
              {analytics.upcomingEvents.length === 0 ? (
                <div style={{ color: 'var(--text-muted)' }}>
                  No upcoming events scheduled. Add an Event Date when creating a quotation or bill.
                </div>
              ) : (
                <div style={{ display: 'grid', gap: '0.5rem' }}>
                  {analytics.upcomingEvents.slice(0, 8).map((ev) => (
                    <div
                      key={ev.id}
                      style={{
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        padding: '0.5rem 0.75rem', borderRadius: '8px',
                        background: 'var(--bg-subtle, rgba(128,128,128,0.06))',
                      }}
                    >
                      <div>
                        <strong>{ev.catering?.eventName || ev.client?.name || ev.invoiceNumber}</strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {ev.catering?.eventDate} · {ev.catering?.mealType || 'Event'} · {ev.catering?.guestCount || 0} Pax
                          {ev.catering?.venue ? ` · ${ev.catering.venue}` : ''}
                        </div>
                      </div>
                      <button className="btn btn-secondary btn-sm" onClick={() => onEditBill?.(ev)}>Open</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Top Vegetables & Items */}
          <div className="card">
            <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>Top Vegetables, Dishes &amp; Items</h3>
            {analytics.topItems.length === 0 ? (
              <div style={{ color: 'var(--text-muted)' }}>Create quotations or bills to see top vegetables and items here.</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="table" style={{ width: '100%' }}>
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Category</th>
                      <th style={{ textAlign: 'right' }}>Quoted Qty</th>
                      <th style={{ textAlign: 'right' }}>Billed Qty</th>
                      <th style={{ textAlign: 'right' }}>Billed Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.topItems.map((it) => (
                      <tr key={it.name}>
                        <td><strong>{it.name}</strong></td>
                        <td>{it.category}</td>
                        <td style={{ textAlign: 'right' }}>{it.quotedQty} {it.unit}</td>
                        <td style={{ textAlign: 'right' }}>{it.billedQty} {it.unit}</td>
                        <td style={{ textAlign: 'right' }}><strong>{formatCurrency(it.billedValue, currency)}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Item Procurement, Spend & Stock Left */}
          <div className="card">
            <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>{t(lang, 'procAnalysisTitle')}</h3>
            {analytics.itemBalance.length === 0 ? (
              <div style={{ color: 'var(--text-muted)' }}>{t(lang, 'noProcMsg')}</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="table" style={{ width: '100%' }}>
                  <thead>
                    <tr>
                      <th>{t(lang, 'colItem')}</th>
                      <th>{t(lang, 'colCategory')}</th>
                      <th style={{ textAlign: 'right' }}>{t(lang, 'colProcured')}</th>
                      <th style={{ textAlign: 'right' }}>{t(lang, 'colSpent')}</th>
                      <th style={{ textAlign: 'right' }}>{t(lang, 'colUsed')}</th>
                      <th style={{ textAlign: 'right' }}>{t(lang, 'colLeftQty')}</th>
                      <th style={{ textAlign: 'right' }}>{t(lang, 'colLeftVal')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.itemBalance.map((row) => (
                      <tr key={row.id || row.name}>
                        <td><strong>{row.name}</strong></td>
                        <td>{catLabel(lang, row.category)}</td>
                        <td style={{ textAlign: 'right' }}>{row.procuredQty} {row.unit}</td>
                        <td style={{ textAlign: 'right' }}>{formatCurrency(row.procuredSpend, currency)}</td>
                        <td style={{ textAlign: 'right' }}>{row.usedQty} {row.unit}</td>
                        <td style={{ textAlign: 'right', color: row.leftQty <= 5 ? '#d97706' : '#059669' }}>
                          <strong>{row.leftQty} {row.unit}</strong>
                        </td>
                        <td style={{ textAlign: 'right' }}><strong>{formatCurrency(row.leftValue, currency)}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
      {/* Sticky Client Selection Bar & Customize Drawer */}
      {selectedEstItems.length > 0 && (
        <div style={{
          position: 'sticky', bottom: '0.75rem', zIndex: 50, marginTop: '1rem',
          borderRadius: '12px', border: '1px solid var(--primary, #2563eb)',
          background: 'var(--bg-card, var(--card-bg, #ffffff))',
          boxShadow: '0 10px 30px rgba(0,0,0,0.18)',
          padding: '0.85rem 1rem',
        }}>
          {showCartDrawer && (
            <div style={{ marginBottom: '0.85rem', paddingBottom: '0.85rem', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                <strong style={{ fontSize: '0.95rem' }}>{t(lang, 'customizeTitle')}</strong>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedEstItems([])}>
                    {t(lang, 'clearAll')}
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowCartDrawer(false)}>
                    <ChevronDown size={14} /> {t(lang, 'minimize')}
                  </button>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.55rem', marginBottom: '0.75rem' }}>
                <div>
                  <label className="form-label" style={{ fontSize: '0.75rem' }}>{t(lang, 'clientOptional')}</label>
                  <select
                    className="form-select"
                    value={selectedClientId}
                    onChange={(e) => setSelectedClientId(e.target.value)}
                  >
                    <option value="">{t(lang, 'clientSelectPlaceholder')}</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}{c.phone ? ` (${c.phone})` : ''}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '0.75rem' }}>{t(lang, 'eventNameLabel')}</label>
                  <input
                    className="form-input"
                    placeholder="e.g. ಮದುವೆ / Wedding"
                    value={eventForm.eventName}
                    onChange={(e) => setEventForm({ ...eventForm, eventName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '0.75rem' }}>{t(lang, 'eventDateLabel')}</label>
                  <input
                    type="date"
                    className="form-input"
                    value={eventForm.eventDate}
                    onChange={(e) => setEventForm({ ...eventForm, eventDate: e.target.value })}
                  />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '0.75rem' }}>{t(lang, 'guestsLabel')}</label>
                  <input
                    type="number"
                    min="1"
                    className="form-input"
                    value={eventForm.guestCount}
                    onChange={(e) => setEventForm({ ...eventForm, guestCount: Number(e.target.value) || 0 })}
                  />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '0.75rem' }}>{t(lang, 'venueLabel')}</label>
                  <input
                    className="form-input"
                    placeholder="Hall / ಕಲ್ಯಾಣ ಮಂಟಪ"
                    value={eventForm.venue}
                    onChange={(e) => setEventForm({ ...eventForm, venue: e.target.value })}
                  />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '0.75rem' }}>{t(lang, 'advanceLabel')}</label>
                  <input
                    type="number"
                    min="0"
                    className="form-input"
                    placeholder="0"
                    value={eventForm.advancePaid}
                    onChange={(e) => setEventForm({ ...eventForm, advancePaid: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ maxHeight: 220, overflowY: 'auto' }}>
                <table className="table" style={{ width: '100%', fontSize: '0.84rem' }}>
                  <thead>
                    <tr>
                      <th>{t(lang, 'colItem')}</th>
                      <th style={{ width: 95 }}>{t(lang, 'colQty')}</th>
                      <th style={{ width: 105 }}>{t(lang, 'colCustomRate')}</th>
                      <th style={{ textAlign: 'right' }}>{t(lang, 'colLineTotal')}</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedEstItems.map((it, idx) => (
                      <tr key={it.productId || idx}>
                        <td><strong>{it.name}</strong> <span style={{ color: 'var(--text-muted)' }}>({it.unit})</span></td>
                        <td>
                          <input
                            type="number"
                            min="0"
                            step="0.1"
                            className="form-input"
                            style={{ padding: '0.2rem 0.4rem', width: 82 }}
                            value={it.quantity}
                            onChange={(e) => updateEstItem(idx, 'quantity', Number(e.target.value) || 0)}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            className="form-input"
                            style={{ padding: '0.2rem 0.4rem', width: 95 }}
                            value={it.rate}
                            onChange={(e) => updateEstItem(idx, 'rate', Number(e.target.value) || 0)}
                          />
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <strong>{formatCurrency((Number(it.quantity) || 0) * (Number(it.rate) || 0), currency)}</strong>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => removeEstItem(idx)} title="Remove item">
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <ShoppingBag size={18} style={{ color: 'var(--primary, #2563eb)' }} />
                <strong>{selectedEstItems.length} {selectedEstItems.length === 1 ? t(lang, 'selectedSingular') : t(lang, 'selectedPlural')}</strong>
              </div>
              <span style={{ fontSize: '0.9rem' }}>
                {t(lang, 'totalLabel')}: <strong>{formatCurrency(estimateTotals.grandTotal, currency)}</strong>
              </span>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                {t(lang, 'perPlateLabel')} ({eventForm.guestCount || 1} Pax): <strong>{formatCurrency(estimateTotals.perPlate, currency)}</strong>
              </span>
              {unlocked && (
                <span style={{ fontSize: '0.82rem', color: estimateTotals.profit >= 0 ? '#059669' : '#dc2626' }}>
                  {t(lang, 'estProfitLabel')}: <strong>{formatCurrency(estimateTotals.profit, currency)}</strong>
                </span>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowCartDrawer((v) => !v)}
              >
                {showCartDrawer ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
                {showCartDrawer ? t(lang, 'hideCustomizeBtn') : t(lang, 'customizeBtn')}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => launchFromEstimate('quotation')}
                style={{ borderColor: 'var(--primary, #2563eb)', color: 'var(--primary, #2563eb)' }}
              >
                <FileText size={15} /> {t(lang, 'getQuotationBtn')}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => launchFromEstimate('bill-of-supply')}
              >
                <Receipt size={15} /> {t(lang, 'submitBillBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
