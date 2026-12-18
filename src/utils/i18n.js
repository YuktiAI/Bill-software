import { useState, useEffect } from 'react';

const LANG_KEY = 'catering_lang';
const listeners = new Set();

export function getLang() {
  try {
    return localStorage.getItem(LANG_KEY) === 'kn' ? 'kn' : 'en';
  } catch {
    return 'en';
  }
}

export function setLang(lang) {
  const next = lang === 'kn' ? 'kn' : 'en';
  try {
    localStorage.setItem(LANG_KEY, next);
  } catch {
    /* ignore */
  }
  listeners.forEach((fn) => fn(next));
}

export function useLang() {
  const [lang, setLangState] = useState(getLang);
  useEffect(() => {
    const fn = (l) => setLangState(l);
    listeners.add(fn);
    return () => listeners.delete(fn);
  }, []);
  return [lang, setLang];
}

export const STRINGS = {
  en: {
    appTitle: 'Cooking Contractor',
    appSubtitle: 'Karnataka Catering',
    // Sidebar
    nav_dashboard: 'Dashboard',
    nav_catering: 'Cooking Hub',
    nav_new: 'New Bill / Quote',
    nav_clients: 'Clients',
    nav_expenses: 'Expenses',
    nav_purchases: 'Purchases',
    nav_receipts: 'Receipts',
    nav_cashbook: 'Cash Book',
    nav_reports: 'Reports',
    nav_settings: 'Settings',
    // Cooking Hub header & tabs
    hubTitle: 'Cooking Contractor Hub',
    hubSubtitle: 'Vegetables & items list, client quotations, billing & profit tracking',
    newQuotation: 'New Quotation',
    newBill: 'New Bill',
    tabItems: 'Vegetables & Items List',
    tabQuotations: 'Quotations & Estimator',
    tabBilling: 'Billing & Payments',
    tabAnalytics: 'Analytics',
    // Items tab
    searchItemsPlaceholder: 'Search vegetables, groceries, dishes...',
    loadSampleItems: 'Load Karnataka Sample Items',
    loading: 'Loading…',
    addItemBtn: 'Add Vegetable / Item',
    editItemTitle: 'Edit Item',
    addItemTitle: 'Add Vegetable / Catering Item',
    itemNameLabel: 'Item / Vegetable Name *',
    categoryLabel: 'Category',
    unitLabel: 'Unit',
    typeLabel: 'Type',
    typeGoods: 'Ingredient / Vegetable (Stock)',
    typeService: 'Dish / Labour (No Stock)',
    purchaseRateLabel: 'Mandi / Cost Rate (₹)',
    billingRateLabel: 'Client / Bill Rate (₹)',
    stockLabel: 'Current Stock',
    cancel: 'Cancel',
    saveChanges: 'Save Changes',
    addItemSave: 'Add Item',
    colItem: 'Item / Vegetable',
    colCategory: 'Category',
    colUnit: 'Unit',
    colPurchaseRate: 'Cost Rate',
    colBillingRate: 'Bill Rate',
    colStock: 'Stock',
    colSelect: 'Select for Client',
    colActions: 'Actions',
    rateBtn: 'Rate',
    addBtn: 'Add',
    noItemsMsg: 'No items found. Click "Load Karnataka Sample Items" or "Add Vegetable / Item" to begin.',
    // Sticky bar & customize drawer
    customizeTitle: 'Customize Client Items & Event Details',
    clearAll: 'Clear All',
    minimize: 'Minimize',
    clientOptional: 'Client (Optional)',
    clientSelectPlaceholder: '-- Select or pick on next screen --',
    eventNameLabel: 'Event / Function',
    eventDateLabel: 'Event Date',
    guestsLabel: 'Guests (Pax)',
    mealTypeLabel: 'Meal Type',
    venueLabel: 'Venue / Place',
    advanceLabel: 'Advance Paid (₹)',
    colQty: 'Qty',
    colCustomRate: 'Custom Rate (₹)',
    colLineTotal: 'Total',
    selectedSingular: 'item selected',
    selectedPlural: 'items selected',
    totalLabel: 'Total',
    perPlateLabel: 'Per Plate',
    estProfitLabel: 'Est. Profit',
    customizeBtn: 'Customize Items & Event',
    hideCustomizeBtn: 'Hide Customize',
    getQuotationBtn: 'Get Quotation',
    submitBillBtn: 'Submit & Bill',
    // Quotations & Billing tabs
    eventEstimatorTitle: 'Event & Quotation Estimator',
    savedQuotationsTitle: 'Saved Quotations & Estimates',
    noQuotationsMsg: 'No quotations yet. Select items or click "New Quotation".',
    convertToBillBtn: 'Convert to Bill',
    openBtn: 'Open',
    editBtn: 'Edit',
    searchBillsPlaceholder: 'Search bill #, client, event, venue...',
    noBillsMsg: 'No bills yet. Select items and click "Submit & Bill".',
    // Analytics tab
    kpiRevenue: 'Total Billed Revenue',
    kpiCost: 'Veg, Purchases & Expenses',
    kpiProfit: 'Net Profit & Margin',
    kpiQuotes: 'Quotation Pipeline',
    kpiPax: 'Guests Served & Per Plate',
    catBreakdownTitle: 'Category Breakdown',
    upcomingEventsTitle: 'Upcoming Catering Events',
    topItemsTitle: 'Top Vegetables, Dishes & Items',
    noEventsMsg: 'No upcoming events scheduled.',
    noTopItemsMsg: 'Create quotations or bills to see top vegetables and items here.',
    // Item Procurement / Spend / Left
    procAnalysisTitle: 'Item Procurement, Spend & Stock Left',
    colProcured: 'Procured (Qty)',
    colSpent: 'Spent (₹)',
    colUsed: 'Used / Billed',
    colLeftQty: 'Left (Balance)',
    colLeftVal: 'Left Value (₹)',
    noProcMsg: 'No procurement or stock movement recorded yet. Log purchases in Purchases or add stock in Items List.',
    // Owner PIN Lock
    ownerLockedTitle: 'Owner PIN Required',
    ownerLockedDesc: 'Enter your Owner PIN to view private expenses, purchases, cash & profit.',
    unlockBtn: 'Unlock',
    wrongPinError: 'Incorrect PIN. Please try again.',
    pinLengthError: 'PIN must be 4 to 6 digits.',
    pinMismatchError: 'PINs do not match.',
    ownerPinSettingsTitle: 'Owner PIN Lock (Expenses & Profit)',
    ownerPinSettingsDesc: 'Protects Expenses, Purchases, Cash Book, Reports & Profit Analytics with a PIN so only you can check them.',
    currentPinLabel: 'Current PIN',
    newPinLabel: 'New PIN (4-6 digits)',
    confirmPinLabel: 'Confirm New PIN',
    disablePinBtn: 'Remove PIN',
    savePinBtn: 'Save PIN',
    ownerLockBtn: 'Owner Lock',
    ownerUnlockedBtn: 'Owner Unlocked (Click to Lock)',
    setOwnerPinBtn: 'Set Expense PIN',
  },
  kn: {
    appTitle: 'ಅಡುಗೆ ಕಂಟ್ರಾಕ್ಟರ್',
    appSubtitle: 'ಕರ್ನಾಟಕ ಕೇಟರಿಂಗ್',
    // Sidebar
    nav_dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    nav_catering: 'ಅಡುಗೆ ವಿಭಾಗ',
    nav_new: 'ಹೊಸ ಬಿಲ್ / ಕೊಟೇಶನ್',
    nav_clients: 'ಗ್ರಾಹಕರು',
    nav_expenses: 'ಖರ್ಚುಗಳು',
    nav_purchases: 'ಖರೀದಿ (ಮಂಡಿ)',
    nav_receipts: 'ರಸೀದಿಗಳು',
    nav_cashbook: 'ನಗದು ಪುಸ್ತಕ',
    nav_reports: 'ವರದಿಗಳು',
    nav_settings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
    // Cooking Hub header & tabs
    hubTitle: 'ಅಡುಗೆ ಕಂಟ್ರಾಕ್ಟರ್ ಹಬ್',
    hubSubtitle: 'ತರಕಾರಿ ಮತ್ತು ಸಾಮಗ್ರಿ ಪಟ್ಟಿ, ಕೊಟೇಶನ್, ಬಿಲ್ಲಿಂಗ್ ಮತ್ತು ಲಾಭದ ಲೆಕ್ಕ',
    newQuotation: 'ಹೊಸ ಕೊಟೇಶನ್',
    newBill: 'ಹೊಸ ಬಿಲ್',
    tabItems: 'ತರಕಾರಿ ಮತ್ತು ಸಾಮಗ್ರಿ ಪಟ್ಟಿ',
    tabQuotations: 'ಕೊಟೇಶನ್ ಮತ್ತು ಅಂದಾಜು',
    tabBilling: 'ಬಿಲ್ಲಿಂಗ್ ಮತ್ತು ಪಾವತಿ',
    tabAnalytics: 'ವಿಶ್ಲೇಷಣೆ (Analytics)',
    // Items tab
    searchItemsPlaceholder: 'ತರಕಾರಿ, ದಿನಸಿ, ಅಡುಗೆ ಹುಡುಕಿ...',
    loadSampleItems: 'ಮಾದರಿ ತರಕಾರಿ ಪಟ್ಟಿ ಸೇರಿಸಿ',
    loading: 'ಲೋಡ್ ಆಗುತ್ತಿದೆ…',
    addItemBtn: 'ಹೊಸ ತರಕಾರಿ / ಸಾಮಗ್ರಿ',
    editItemTitle: 'ಸಾಮಗ್ರಿ ತಿದ್ದುಪಡಿ',
    addItemTitle: 'ಹೊಸ ತರಕಾರಿ / ಸಾಮಗ್ರಿ ಸೇರಿಸಿ',
    itemNameLabel: 'ಸಾಮಗ್ರಿ / ತರಕಾರಿ ಹೆಸರು *',
    categoryLabel: 'ವಿಭಾಗ',
    unitLabel: 'ಅಳತೆ (Unit)',
    typeLabel: 'ಪ್ರಕಾರ',
    typeGoods: 'ತರಕಾರಿ / ದಿನಸಿ (ಸ್ಟಾಕ್)',
    typeService: 'ಅಡುಗೆ / ಕೆಲಸ (ಸ್ಟಾಕ್ ಇಲ್ಲ)',
    purchaseRateLabel: 'ಮಂಡಿ / ಖರೀದಿ ದರ (₹)',
    billingRateLabel: 'ಗ್ರಾಹಕರ / ಬಿಲ್ ದರ (₹)',
    stockLabel: 'ಪ್ರಸ್ತುತ ಸ್ಟಾಕ್',
    cancel: 'ರದ್ದುಮಾಡಿ',
    saveChanges: 'ಉಳಿಸಿ',
    addItemSave: 'ಸೇರಿಸಿ',
    colItem: 'ಸಾಮಗ್ರಿ / ತರಕಾರಿ',
    colCategory: 'ವಿಭಾಗ',
    colUnit: 'ಅಳತೆ',
    colPurchaseRate: 'ಖರೀದಿ ದರ',
    colBillingRate: 'ಬಿಲ್ ದರ',
    colStock: 'ಸ್ಟಾಕ್',
    colSelect: 'ಗ್ರಾಹಕರಿಗೆ ಆಯ್ಕೆ',
    colActions: 'ಕ್ರಿಯೆಗಳು',
    rateBtn: 'ದರ',
    addBtn: 'ಸೇರಿಸಿ',
    noItemsMsg: 'ಯಾವುದೇ ಸಾಮಗ್ರಿ ಇಲ್ಲ. "ಮಾದರಿ ತರಕಾರಿ ಪಟ್ಟಿ ಸೇರಿಸಿ" ಅಥವಾ "ಹೊಸ ತರಕಾರಿ / ಸಾಮಗ್ರಿ" ಕ್ಲಿಕ್ ಮಾಡಿ.',
    // Sticky bar & customize drawer
    customizeTitle: 'ಗ್ರಾಹಕರ ಸಾಮಗ್ರಿಗಳು ಮತ್ತು ಕಾರ್ಯಕ್ರಮದ ವಿವರ',
    clearAll: 'ಎಲ್ಲಾ ಅಳಿಸಿ',
    minimize: 'ಚಿಕ್ಕದು ಮಾಡಿ',
    clientOptional: 'ಗ್ರಾಹಕರು (ಐಚ್ಛಿಕ)',
    clientSelectPlaceholder: '-- ಆಯ್ಕೆ ಮಾಡಿ ಅಥವಾ ಮುಂದಿನ ಪುಟದಲ್ಲಿ ಸೇರಿಸಿ --',
    eventNameLabel: 'ಕಾರ್ಯಕ್ರಮದ ಹೆಸರು',
    eventDateLabel: 'ಕಾರ್ಯಕ್ರಮದ ದಿನಾಂಕ',
    guestsLabel: 'ಅತಿಥಿಗಳು (Pax)',
    mealTypeLabel: 'ಊಟದ ಸಮಯ',
    venueLabel: 'ಸ್ಥಳ / ಕಲ್ಯಾಣ ಮಂಟಪ',
    advanceLabel: 'ಮುಂಗಡ ಹಣ (₹)',
    colQty: 'ಪ್ರಮಾಣ',
    colCustomRate: 'ದರ (₹)',
    colLineTotal: 'ಒಟ್ಟು',
    selectedSingular: 'ಸಾಮಗ್ರಿ ಆಯ್ಕೆಯಾಗಿದೆ',
    selectedPlural: 'ಸಾಮಗ್ರಿಗಳು ಆಯ್ಕೆಯಾಗಿವೆ',
    totalLabel: 'ಒಟ್ಟು ಮೊತ್ತ',
    perPlateLabel: 'ಪ್ರತಿ ಪ್ಲೇಟ್',
    estProfitLabel: 'ಅಂದಾಜು ಲಾಭ',
    customizeBtn: 'ಬದಲಾಯಿಸಿ / ವಿವರ',
    hideCustomizeBtn: 'ಮುಚ್ಚಿ',
    getQuotationBtn: 'ಕೊಟೇಶನ್ ಪಡೆಯಿರಿ',
    submitBillBtn: 'ಬಿಲ್ ಸಲ್ಲಿಸಿ',
    // Quotations & Billing tabs
    eventEstimatorTitle: 'ಕಾರ್ಯಕ್ರಮ ಮತ್ತು ಕೊಟೇಶನ್ ಅಂದಾಜು',
    savedQuotationsTitle: 'ಉಳಿಸಿದ ಕೊಟೇಶನ್‌ಗಳು',
    noQuotationsMsg: 'ಇನ್ನೂ ಯಾವುದೇ ಕೊಟೇಶನ್ ಇಲ್ಲ. ಸಾಮಗ್ರಿಗಳನ್ನು ಆಯ್ಕೆ ಮಾಡಿ.',
    convertToBillBtn: 'ಬಿಲ್ ಆಗಿ ಬದಲಿಸಿ',
    openBtn: 'ತೆರೆಯಿರಿ',
    editBtn: 'ತಿದ್ದುಪಡಿ',
    searchBillsPlaceholder: 'ಬಿಲ್ ಸಂಖ್ಯೆ, ಗ್ರಾಹಕರು, ಸ್ಥಳ ಹುಡುಕಿ...',
    noBillsMsg: 'ಇನ್ನೂ ಯಾವುದೇ ಬಿಲ್ ಇಲ್ಲ.',
    // Analytics tab
    kpiRevenue: 'ಒಟ್ಟು ಬಿಲ್ ಆದಾಯ',
    kpiCost: 'ತರಕಾರಿ, ಖರೀದಿ ಮತ್ತು ಖರ್ಚು',
    kpiProfit: 'ನಿವ್ವಳ ಲಾಭ ಮತ್ತು ಶೇಕಡಾ',
    kpiQuotes: 'ಕೊಟೇಶನ್ ವಿವರ',
    kpiPax: 'ಒಟ್ಟು ಅತಿಥಿಗಳು ಮತ್ತು ಪ್ರತಿ ಪ್ಲೇಟ್',
    catBreakdownTitle: 'ವಿಭಾಗವಾರು ವಿವರ',
    upcomingEventsTitle: 'ಮುಂಬರುವ ಕಾರ್ಯಕ್ರಮಗಳು',
    topItemsTitle: 'ಹೆಚ್ಚು ಬಳಸಿದ ತರಕಾರಿ ಮತ್ತು ಸಾಮಗ್ರಿಗಳು',
    noEventsMsg: 'ಮುಂಬರುವ ಯಾವುದೇ ಕಾರ್ಯಕ್ರಮಗಳಿಲ್ಲ.',
    noTopItemsMsg: 'ಕೊಟೇಶನ್ ಅಥವಾ ಬಿಲ್ ಮಾಡಿದ ನಂತರ ಇಲ್ಲಿ ವಿವರ ಕಾಣಿಸುತ್ತದೆ.',
    // Item Procurement / Spend / Left
    procAnalysisTitle: 'ಸಾಮಗ್ರಿ ಖರೀದಿ, ಖರ್ಚು ಮತ್ತು ಉಳಿದ ಸ್ಟಾಕ್',
    colProcured: 'ಖರೀದಿಸಿದ್ದು (Qty)',
    colSpent: 'ಖರ್ಚು (₹)',
    colUsed: 'ಬಳಸಿದ್ದು / ಬಿಲ್',
    colLeftQty: 'ಉಳಿದದ್ದು (ಬಾಕಿ)',
    colLeftVal: 'ಉಳಿದ ಮೌಲ್ಯ (₹)',
    noProcMsg: 'ಇನ್ನೂ ಯಾವುದೇ ಖರೀದಿ ಅಥವಾ ಸ್ಟಾಕ್ ವಿವರ ಇಲ್ಲ.',
    // Owner PIN Lock
    ownerLockedTitle: 'ಮಾಲೀಕರ ಪಿನ್ ಅಗತ್ಯವಿದೆ',
    ownerLockedDesc: 'ಖರ್ಚು, ಖರೀದಿ, ನಗದು ಮತ್ತು ಲಾಭವನ್ನು ನೋಡಲು ಮಾಲೀಕರ ಪಿನ್ ನಮೂದಿಸಿ.',
    unlockBtn: 'ತೆರೆಯಿರಿ',
    wrongPinError: 'ತಪ್ಪಾದ ಪಿನ್. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    pinLengthError: 'ಪಿನ್ 4 ರಿಂದ 6 ಅಂಕೆಗಳಾಗಿರಬೇಕು.',
    pinMismatchError: 'ಪಿನ್‌ಗಳು ಹೊಂದಿಕೆಯಾಗುತ್ತಿಲ್ಲ.',
    ownerPinSettingsTitle: 'ಮಾಲೀಕರ ಪಿನ್ ಲಾಕ್ (ಖರ್ಚು ಮತ್ತು ಲಾಭ)',
    ownerPinSettingsDesc: 'ಖರ್ಚು, ಖರೀದಿ, ನಗದು ಪುಸ್ತಕ, ವರದಿ ಮತ್ತು ಲಾಭದ ವಿವರಗಳನ್ನು ಪಿನ್ ಮೂಲಕ ಸುರಕ್ಷಿತವಾಗಿಡುತ್ತದೆ.',
    currentPinLabel: 'ಪ್ರಸ್ತುತ ಪಿನ್',
    newPinLabel: 'ಹೊಸ ಪಿನ್ (4-6 ಅಂಕೆಗಳು)',
    confirmPinLabel: 'ಹೊಸ ಪಿನ್ ದೃಢೀಕರಿಸಿ',
    disablePinBtn: 'ಪಿನ್ ತೆಗೆದುಹಾಕಿ',
    savePinBtn: 'ಪಿನ್ ಉಳಿಸಿ',
    ownerLockBtn: 'ಮಾಲೀಕರ ಲಾಕ್',
    ownerUnlockedBtn: 'ತೆರೆದಿದೆ (ಲಾಕ್ ಮಾಡಲು ಕ್ಲಿಕ್ ಮಾಡಿ)',
    setOwnerPinBtn: 'ಖರ್ಚು ಪಿನ್ ಸೆಟ್ ಮಾಡಿ',
  },
};

export const CATEGORY_KN = {
  All: 'ಎಲ್ಲಾ',
  Vegetables: 'ತರಕಾರಿಗಳು',
  'Groceries & Grains': 'ದಿನಸಿ ಮತ್ತು ಧಾನ್ಯಗಳು',
  'Dairy & Paneer': 'ಹಾಲು ಮತ್ತು ಪನ್ನೀರ್',
  'Spices & Oil': 'ಮಸಾಲೆ ಮತ್ತು ಎಣ್ಣೆ',
  'Menu / Dishes': 'ಅಡುಗೆ / ಊಟದ ಪಟ್ಟಿ',
  'Labour & Equipment': 'ಕೆಲಸಗಾರರು ಮತ್ತು ಪಾತ್ರೆ',
  Other: 'ಇತರೆ',
};

export function t(lang, key) {
  return STRINGS[lang]?.[key] ?? STRINGS.en[key] ?? key;
}

export function catLabel(lang, cat) {
  if (lang === 'kn' && CATEGORY_KN[cat]) return CATEGORY_KN[cat];
  return cat;
}
