import { isCancelledBill, countsAsSales, amountDue, localToday } from '../utils.js';

export const CATERING_CATEGORIES = [
  'Vegetables',
  'Groceries & Grains',
  'Dairy & Paneer',
  'Spices & Oil',
  'Menu / Dishes',
  'Labour & Equipment',
];

export const MEAL_TYPES = [
  'Breakfast',
  'Lunch',
  'Dinner',
  'High Tea',
  'Full Day',
  'Custom',
];

export const SAMPLE_CATERING_ITEMS = [
  // Fresh Vegetables
  { name: 'Onion (ಈರುಳ್ಳಿ)', category: 'Vegetables', unit: 'Kg', purchasePrice: 30, sellingPrice: 38, taxPercent: 0, hsn: '', kind: 'goods', stock: 50, description: 'Fresh red onion / ಈರುಳ್ಳಿ' },
  { name: 'Tomato (ಟೊಮೇಟೊ)', category: 'Vegetables', unit: 'Kg', purchasePrice: 35, sellingPrice: 45, taxPercent: 0, hsn: '', kind: 'goods', stock: 40, description: 'Fresh ripe tomatoes / ಟೊಮೇಟೊ' },
  { name: 'Potato (ಆಲೂಗಡ್ಡೆ)', category: 'Vegetables', unit: 'Kg', purchasePrice: 24, sellingPrice: 32, taxPercent: 0, hsn: '', kind: 'goods', stock: 80, description: 'Medium potatoes / ಆಲೂಗಡ್ಡೆ' },
  { name: 'Ginger (ಶುಂಠಿ)', category: 'Vegetables', unit: 'Kg', purchasePrice: 120, sellingPrice: 150, taxPercent: 0, hsn: '', kind: 'goods', stock: 10, description: 'Fresh ginger / ಶುಂಠಿ' },
  { name: 'Garlic (ಬೆಳ್ಳುಳ್ಳಿ)', category: 'Vegetables', unit: 'Kg', purchasePrice: 160, sellingPrice: 200, taxPercent: 0, hsn: '', kind: 'goods', stock: 10, description: 'Dry garlic / ಬೆಳ್ಳುಳ್ಳಿ' },
  { name: 'Green Chilli (ಹಸಿರು ಮೆಣಸಿನಕಾಯಿ)', category: 'Vegetables', unit: 'Kg', purchasePrice: 70, sellingPrice: 90, taxPercent: 0, hsn: '', kind: 'goods', stock: 8, description: 'Fresh green chillies / ಹಸಿರು ಮೆಣಸಿನಕಾಯಿ' },
  { name: 'Coriander Leaves (ಕೊತ್ತಂಬರಿ ಸೊಪ್ಪು)', category: 'Vegetables', unit: 'Bunch', purchasePrice: 15, sellingPrice: 25, taxPercent: 0, hsn: '', kind: 'goods', stock: 30, description: 'Fresh coriander bunches / ಕೊತ್ತಂಬರಿ' },
  { name: 'Coconut (ತೆಂಗಿನಕಾಯಿ)', category: 'Vegetables', unit: 'Nos', purchasePrice: 28, sellingPrice: 38, taxPercent: 0, hsn: '', kind: 'goods', stock: 50, description: 'Fresh coconuts for chutney & curry / ತೆಂಗಿನಕಾಯಿ' },
  { name: 'Green Peas (ಹಸಿರು ಬಟಾಣಿ)', category: 'Vegetables', unit: 'Kg', purchasePrice: 80, sellingPrice: 100, taxPercent: 0, hsn: '', kind: 'goods', stock: 20, description: 'Fresh / frozen green peas / ಬಟಾಣಿ' },
  { name: 'Carrot & Beans (ಕ್ಯಾರೆಟ್ ಮತ್ತು ಬೀನ್ಸ್)', category: 'Vegetables', unit: 'Kg', purchasePrice: 55, sellingPrice: 75, taxPercent: 0, hsn: '', kind: 'goods', stock: 20, description: 'Mixed veg for pulao & palya' },
  { name: 'Capsicum (ದೊಣ್ಣೆ ಮೆಣಸಿನಕಾಯಿ)', category: 'Vegetables', unit: 'Kg', purchasePrice: 65, sellingPrice: 85, taxPercent: 0, hsn: '', kind: 'goods', stock: 15, description: 'Fresh capsicum' },
  { name: 'Lemon (ನಿಂಬೆಹಣ್ಣು)', category: 'Vegetables', unit: 'Dozen', purchasePrice: 40, sellingPrice: 60, taxPercent: 0, hsn: '', kind: 'goods', stock: 20, description: 'Fresh lemons / ನಿಂಬೆಹಣ್ಣು' },

  // Groceries & Grains
  { name: 'Basmati / Sona Masoori Rice (ಅಕ್ಕಿ)', category: 'Groceries & Grains', unit: 'Kg', purchasePrice: 65, sellingPrice: 85, taxPercent: 0, hsn: '', kind: 'goods', stock: 100, description: 'Catering rice / ಅಕ್ಕಿ' },
  { name: 'Wheat Flour / Maida (ಗೋಧಿ ಹಿಟ್ಟು)', category: 'Groceries & Grains', unit: 'Kg', purchasePrice: 38, sellingPrice: 48, taxPercent: 0, hsn: '', kind: 'goods', stock: 100, description: 'Fresh atta / ಗೋಧಿ ಹಿಟ್ಟು' },
  { name: 'Toor Dal (ತೊಗರಿ ಬೇಳೆ)', category: 'Groceries & Grains', unit: 'Kg', purchasePrice: 135, sellingPrice: 165, taxPercent: 0, hsn: '', kind: 'goods', stock: 40, description: 'Toor dal for sambar / ತೊಗರಿ ಬೇಳೆ' },
  { name: 'Jaggery & Sugar (ಬೆಲ್ಲ ಮತ್ತು ಸಕ್ಕರೆ)', category: 'Groceries & Grains', unit: 'Kg', purchasePrice: 48, sellingPrice: 60, taxPercent: 0, hsn: '', kind: 'goods', stock: 50, description: 'Payasa / sweet items' },

  // Dairy & Paneer
  { name: 'Fresh Paneer (ಪನ್ನೀರ್)', category: 'Dairy & Paneer', unit: 'Kg', purchasePrice: 320, sellingPrice: 390, taxPercent: 0, hsn: '', kind: 'goods', stock: 15, description: 'Soft malai paneer / ಪನ್ನೀರ್' },
  { name: 'Nandini Milk (ಹಾಲು)', category: 'Dairy & Paneer', unit: 'Ltr', purchasePrice: 54, sellingPrice: 64, taxPercent: 0, hsn: '', kind: 'goods', stock: 40, description: 'Full cream milk / ಹಾಲು' },
  { name: 'Curd / Mosaru (ಮೊಸರು)', category: 'Dairy & Paneer', unit: 'Kg', purchasePrice: 65, sellingPrice: 85, taxPercent: 0, hsn: '', kind: 'goods', stock: 25, description: 'Thick curd / ಮೊಸರು' },

  // Spices & Oil
  { name: 'Refined Cooking Oil (ಅಡುಗೆ ಎಣ್ಣೆ)', category: 'Spices & Oil', unit: 'Tin', purchasePrice: 1950, sellingPrice: 2250, taxPercent: 0, hsn: '', kind: 'goods', stock: 10, description: '15 Ltr tin / ಎಣ್ಣೆ' },
  { name: 'Pure Ghee (ತುಪ್ಪ)', category: 'Spices & Oil', unit: 'Kg', purchasePrice: 580, sellingPrice: 680, taxPercent: 0, hsn: '', kind: 'goods', stock: 10, description: 'Pure ghee / ತುಪ್ಪ' },
  { name: 'Sambar & Garam Masala (ಮಸಾಲೆ ಪದಾರ್ಥ)', category: 'Spices & Oil', unit: 'Packet', purchasePrice: 180, sellingPrice: 240, taxPercent: 0, hsn: '', kind: 'goods', stock: 20, description: '500g catering masala pack' },

  // Menu / Dishes (per plate / leaf)
  { name: 'Karnataka Wedding Banana Leaf Meal (ಬಾಳೆ ಎಲೆ ಊಟ)', category: 'Menu / Dishes', unit: 'Plate', purchasePrice: 120, sellingPrice: 240, taxPercent: 0, hsn: '', kind: 'service', stock: 0, description: 'Kosambari, Palya, Anna-Sambar, Rasam, Payasa, Holige, Curd' },
  { name: 'Deluxe Veg Biryani & Paneer Meal (ವೆಜ್ ಬಿರಿಯಾನಿ ಊಟ)', category: 'Menu / Dishes', unit: 'Plate', purchasePrice: 160, sellingPrice: 320, taxPercent: 0, hsn: '', kind: 'service', stock: 0, description: 'Starter, Paneer Curry, Veg Biryani, Roti, Sweet, Ice Cream' },
  { name: 'Idli-Vada & Coffee Breakfast (ಇಡ್ಲಿ-ವಡೆ ತಿಂಡಿ)', category: 'Menu / Dishes', unit: 'Pax', purchasePrice: 45, sellingPrice: 90, taxPercent: 0, hsn: '', kind: 'service', stock: 0, description: 'Idli, Uddina Vada, Khara Bath, Kesari Bath, Coffee/Tea' },

  // Labour & Equipment
  { name: 'Head Cook / Bhattaru (ಮುಖ್ಯ ಅಡುಗೆ ಭಟ್ಟರು)', category: 'Labour & Equipment', unit: 'Day', purchasePrice: 2000, sellingPrice: 2800, taxPercent: 0, hsn: '', kind: 'service', stock: 0, description: 'Head chef per day' },
  { name: 'Kitchen Helpers & Servers (ಸಹಾಯಕರು)', category: 'Labour & Equipment', unit: 'Day', purchasePrice: 700, sellingPrice: 1000, taxPercent: 0, hsn: '', kind: 'service', stock: 0, description: 'Helper / serving staff per day' },
  { name: 'Banana Leaves, Gas & Utensils (ಬಾಳೆ ಎಲೆ, ಗ್ಯಾಸ್ ಮತ್ತು ಪಾತ್ರೆ)', category: 'Labour & Equipment', unit: 'Event', purchasePrice: 1500, sellingPrice: 2500, taxPercent: 0, hsn: '', kind: 'service', stock: 0, description: 'Banana leaves, commercial gas & vessels' },
];

export function billPaidAmount(bill) {
  const fromPayments = (bill?.payments || []).reduce((s, p) => s + (Number(p.amount) || 0), 0);
  if (fromPayments > 0) return fromPayments;
  if (bill?.status === 'paid') return amountDue(bill);
  return 0;
}

export function formatCateringNotes(catering = {}) {
  const parts = [];
  if (catering.eventName) parts.push(`Event: ${catering.eventName}`);
  if (catering.eventDate) parts.push(`Date: ${catering.eventDate}`);
  if (catering.mealType) parts.push(`Meal: ${catering.mealType}`);
  if (Number(catering.guestCount) > 0) parts.push(`Guests: ${catering.guestCount} Pax`);
  if (catering.venue) parts.push(`Venue: ${catering.venue}`);
  if (Number(catering.advancePaid) > 0) parts.push(`Advance Paid: ₹${catering.advancePaid}`);
  return parts.join(' | ');
}

export function buildCateringDraft({ invoiceType = 'quotation', catering = {}, items = [], client = null } = {}) {
  const now = Date.now();
  const cleanItems = items.map((it, idx) => ({
    id: `cat-${now}-${idx}`,
    name: it.name || '',
    description: it.description || '',
    hsn: '',
    quantity: Number(it.quantity) || 1,
    unit: it.unit || 'Kg',
    rate: Number(it.rate ?? it.sellingPrice) || 0,
    discount: Number(it.discount) || 0,
    taxPercent: 0,
    cessPercent: 0,
    category: it.category || '',
  }));

  const eventSummary = formatCateringNotes(catering);

  return {
    invoiceType,
    catering: {
      eventName: catering.eventName || '',
      eventDate: catering.eventDate || '',
      guestCount: Number(catering.guestCount) || 0,
      venue: catering.venue || '',
      mealType: catering.mealType || 'Lunch',
      advancePaid: Number(catering.advancePaid) || 0,
    },
    ...(client ? { client } : {}),
    orderDetails: catering.eventName ? { workDetails: eventSummary } : undefined,
    notes: eventSummary ? `Catering Details — ${eventSummary}` : '',
    items: cleanItems,
  };
}

export function computeCateringAnalytics(bills = [], purchases = [], expenses = [], products = []) {
  const activeBills = (bills || []).filter((b) => !isCancelledBill(b));
  const productByName = new Map();
  for (const p of products || []) {
    if (p?.name) productByName.set(p.name.trim().toLowerCase(), p);
  }

  const salesBills = activeBills.filter((b) => countsAsSales(b));
  const quotations = activeBills.filter((b) => ['quotation', 'proforma'].includes(b.invoiceType));

  let totalBilled = 0;
  let totalPaid = 0;
  let totalPax = 0;
  let eventCount = 0;
  let estimatedItemCost = 0;

  const itemStats = new Map();
  const categoryStats = new Map(
    CATERING_CATEGORIES.map((c) => [c, { category: c, billedQty: 0, billedValue: 0, quotedValue: 0, itemCount: 0 }])
  );
  categoryStats.set('Other', { category: 'Other', billedQty: 0, billedValue: 0, quotedValue: 0, itemCount: 0 });

  for (const p of products || []) {
    const cat = CATERING_CATEGORIES.includes(p.category) ? p.category : 'Other';
    categoryStats.get(cat).itemCount += 1;
  }

  for (const b of salesBills) {
    const total = amountDue(b);
    totalBilled += total;
    totalPaid += Math.min(total, billPaidAmount(b));
    const pax = Number(b.catering?.guestCount || 0);
    if (pax > 0) {
      totalPax += pax;
      eventCount += 1;
    }

    for (const it of b.items || []) {
      const qty = Number(it.quantity) || 0;
      const rate = Number(it.rate) || 0;
      const lineVal = qty * rate * (1 - (Number(it.discount) || 0) / 100);
      const key = (it.name || '').trim().toLowerCase();
      const matched = productByName.get(key);
      const cat = CATERING_CATEGORIES.includes(it.category || matched?.category)
        ? (it.category || matched?.category)
        : 'Other';

      const costUnit = Number(matched?.purchasePrice) || 0;
      estimatedItemCost += qty * costUnit;

      const cRow = categoryStats.get(cat);
      cRow.billedQty += qty;
      cRow.billedValue += lineVal;

      if (key) {
        const existing = itemStats.get(key) || {
          name: it.name,
          category: cat,
          unit: it.unit || matched?.unit || 'Kg',
          billedQty: 0,
          billedValue: 0,
          quotedQty: 0,
          quotedValue: 0,
        };
        existing.billedQty += qty;
        existing.billedValue += lineVal;
        itemStats.set(key, existing);
      }
    }
  }

  let quotationValue = 0;
  let convertedCount = 0;
  for (const q of quotations) {
    quotationValue += amountDue(q);
    if (q.convertedToId || q.status === 'converted') convertedCount += 1;
    for (const it of q.items || []) {
      const qty = Number(it.quantity) || 0;
      const rate = Number(it.rate) || 0;
      const lineVal = qty * rate * (1 - (Number(it.discount) || 0) / 100);
      const key = (it.name || '').trim().toLowerCase();
      const matched = productByName.get(key);
      const cat = CATERING_CATEGORIES.includes(it.category || matched?.category)
        ? (it.category || matched?.category)
        : 'Other';
      categoryStats.get(cat).quotedValue += lineVal;
      if (key) {
        const existing = itemStats.get(key) || {
          name: it.name,
          category: cat,
          unit: it.unit || matched?.unit || 'Kg',
          billedQty: 0,
          billedValue: 0,
          quotedQty: 0,
          quotedValue: 0,
        };
        existing.quotedQty += qty;
        existing.quotedValue += lineVal;
        itemStats.set(key, existing);
      }
    }
  }

  const purchaseSpend = (purchases || []).reduce((s, p) => s + (Number(p.grandTotal ?? p.totalAmount ?? p.total) || 0), 0);
  const expenseSpend = (expenses || []).reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const effectiveCost = purchaseSpend > 0 ? purchaseSpend + expenseSpend : estimatedItemCost + expenseSpend;
  const netProfit = totalBilled - effectiveCost;
  const profitMargin = totalBilled > 0 ? (netProfit / totalBilled) * 100 : 0;
  const conversionRate = quotations.length > 0 ? (convertedCount / quotations.length) * 100 : 0;
  const avgPerPlate = totalPax > 0 ? totalBilled / totalPax : 0;

  const today = localToday();
  const upcomingEvents = activeBills
    .filter((b) => b.catering?.eventDate && b.catering.eventDate >= today)
    .sort((a, b) => String(a.catering.eventDate).localeCompare(String(b.catering.eventDate)));

  const topItems = [...itemStats.values()]
    .sort((a, b) => (b.billedValue + b.quotedValue) - (a.billedValue + a.quotedValue))
    .slice(0, 12);

  // Item Procurement, Spend & Stock Left analysis
  const procuredMap = new Map();
  for (const pur of purchases || []) {
    const lines = pur.items || pur.lines || [];
    for (const line of lines) {
      const key = (line.name || line.description || '').trim().toLowerCase();
      if (!key) continue;
      const qty = Number(line.quantity ?? line.qty) || 0;
      const rate = Number(line.rate ?? line.unitPrice ?? line.price) || 0;
      const amt = Number(line.amount ?? line.total) || qty * rate;
      const prev = procuredMap.get(key) || { qty: 0, spend: 0 };
      prev.qty += qty;
      prev.spend += amt;
      procuredMap.set(key, prev);
    }
  }

  const itemBalance = (products || [])
    .filter((p) => p.kind !== 'service')
    .map((p) => {
      const key = (p.name || '').trim().toLowerCase();
      const proc = procuredMap.get(key) || { qty: 0, spend: 0 };
      const used = itemStats.get(key) || { billedQty: 0, billedValue: 0 };
      const leftQty = Number(p.stock) || 0;
      const costRate = Number(p.purchasePrice) || 0;
      return {
        id: p.id,
        name: p.name,
        category: p.category || 'Other',
        unit: p.unit || 'Kg',
        procuredQty: proc.qty,
        procuredSpend: proc.spend,
        usedQty: used.billedQty,
        billedValue: used.billedValue,
        leftQty,
        leftValue: leftQty * costRate,
      };
    })
    .filter((row) => row.procuredQty > 0 || row.usedQty > 0 || row.leftQty > 0)
    .sort((a, b) => (b.procuredSpend + b.leftValue) - (a.procuredSpend + a.leftValue));

  return {
    totalBilled,
    totalPaid,
    totalDue: Math.max(0, totalBilled - totalPaid),
    salesCount: salesBills.length,
    quotationCount: quotations.length,
    quotationValue,
    convertedCount,
    conversionRate,
    purchaseSpend,
    expenseSpend,
    estimatedItemCost,
    effectiveCost,
    netProfit,
    profitMargin,
    totalPax,
    eventCount,
    avgPerPlate,
    categoryBreakdown: [...categoryStats.values()].filter((c) => c.itemCount > 0 || c.billedValue > 0 || c.quotedValue > 0),
    topItems,
    itemBalance,
    upcomingEvents,
  };
}
