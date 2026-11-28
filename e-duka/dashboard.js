import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { EDUKA_CONFIG } from "./config.js";

const edukaConfig = EDUKA_CONFIG || {};

function resolveSupabaseClient() {
  if (window.edukaSupabase && typeof window.edukaSupabase.from === "function") {
    return window.edukaSupabase;
  }
  if (window.supabaseClient && typeof window.supabaseClient.from === "function") {
    return window.supabaseClient;
  }
  if (window.supabase && typeof window.supabase.from === "function") {
    return window.supabase;
  }
  const url = edukaConfig.supabaseUrl;
  const key = edukaConfig.supabaseAnonKey;
  if (url && key && !String(key).includes("PASTE_YOUR")) {
    const client = createClient(url, key);
    window.edukaSupabase = client;
    return client;
  }
  return null;
}

const supabase = resolveSupabaseClient();

const state = {
  activeTab: "overview",
  shopId: null,
  shopName: edukaConfig.appName || "Iduka ryawe",
  ownerName: "Umucuruzi",
  products: [],
  sales: [],
  customerCredits: [],
  supplierDebts: [],
  expenses: []
};

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatRwf(amount) {
  const num = Number(amount || 0);
  return `${num.toLocaleString("en-US")} RWF`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function normalizeRwandaWhatsapp(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("250")) return digits;
  if (digits.startsWith("0") && digits.length === 10) return `250${digits.slice(1)}`;
  if (digits.length === 9) return `250${digits}`;
  return digits;
}

function getCustomerRemaining(item) {
  return Math.max(0, Number(item.totalAmount || 0) - Number(item.paidAmount || 0));
}

function getSupplierRemaining(item) {
  return Math.max(0, Number(item.totalAmount || 0) - Number(item.paidAmount || 0));
}

function describeDebtItem(item, isSupplier) {
  if (item.itemsSummary && String(item.itemsSummary).trim()) {
    return String(item.itemsSummary).trim();
  }
  return isSupplier ? "Ideni ry'umuranguzi" : "Ideni ry'umukiriya";
}

function getPlatformAndBusinessHeader() {
  const platformName = edukaConfig.appName || "e-duka";
  const businessName = state.shopName || "Ubucuruzi";
  const owner = state.ownerName || "Nyir'ubucuruzi";
  return `Ubu butumwa buciye kuri platform ${platformName} buturutse ku bucuruzi "${businessName}" (Uwishyuza / Nyir'ubucuruzi: ${owner})`;
}

function buildSingleDebtMessage({ name, item, isSupplier = false }) {
  const totalAmount = Number(item.totalAmount || 0);
  const paidAmount = Number(item.paidAmount || 0);
  const remaining = Math.max(0, totalAmount - paidAmount);
  const qty = Number(item.qty || 1);
  const description = describeDebtItem(item, isSupplier);
  const sourceHeader = getPlatformAndBusinessHeader();

  const lines = [
    `Muraho ${name},`,
    isSupplier
      ? `${sourceHeader} — tubibutsa amakuru y'umwenda ufitiwe umuranguzi:`
      : `${sourceHeader} — mwibutswa amakuru y'ideni ryanyu mwasabye kuri ${state.shopName} binyuze kuri ${edukaConfig.appName || "e-duka"}:`,
    `- Ibyo yatwaye / Ubwoko: ${description}`,
    `- Ingano: ${qty}`,
    `- Amafaranga yose (Yakabaye yishyurwa): ${formatRwf(totalAmount)}`,
    `- Ayo mumaze kwishyura: ${formatRwf(paidAmount)}`,
    `- Ayo asigaje kwishyura: ${formatRwf(remaining)}`
  ];

  if (item.dueDate) {
    lines.push(`- Itariki yo kwishyura: ${item.dueDate}`);
  }

  lines.push("Murakoze cyane ku bufatanye!");
  return lines.join("\n");
}

function buildConsolidatedDebtsMessage({ name, items, isSupplier = false }) {
  const activeItems = (items || []).filter(
    (entry) => Math.max(0, Number(entry.totalAmount || 0) - Number(entry.paidAmount || 0)) > 0
  );
  const targetItems = activeItems.length ? activeItems : items || [];

  if (!targetItems.length) return "";
  if (targetItems.length === 1) {
    return buildSingleDebtMessage({ name, item: targetItems[0], isSupplier });
  }

  let grandTotal = 0;
  let grandPaid = 0;
  let grandRemaining = 0;

  const detailLines = targetItems.map((entry, idx) => {
    const total = Number(entry.totalAmount || 0);
    const paid = Number(entry.paidAmount || 0);
    const rem = Math.max(0, total - paid);
    const qty = Number(entry.qty || 1);
    const desc = describeDebtItem(entry, isSupplier);

    grandTotal += total;
    grandPaid += paid;
    grandRemaining += rem;

    const duePart = entry.dueDate ? ` | Itariki: ${entry.dueDate}` : "";
    return `${idx + 1}. ${desc} (Ingano: ${qty}) — Yose: ${formatRwf(total)} | Yishyuwe: ${formatRwf(paid)} | Asigaye: ${formatRwf(rem)}${duePart}`;
  });

  const sourceHeader = getPlatformAndBusinessHeader();

  const lines = [
    `Muraho ${name},`,
    isSupplier
      ? `${sourceHeader} — tubibutsa imyenda ${targetItems.length} ya ${state.shopName}:`
      : `${sourceHeader} — mwibutswa amadeni ${targetItems.length} mufite kuri ${state.shopName} binyuze kuri ${edukaConfig.appName || "e-duka"}:`,
    ...detailLines,
    "---",
    "Incamake yose:",
    `- Amafaranga yose yakabaye yarishyuwe: ${formatRwf(grandTotal)}`,
    `- Ayo mumaze kwishyura: ${formatRwf(grandPaid)}`,
    `- Ayo asigaje kwishyura: ${formatRwf(grandRemaining)}`,
    "Murakoze cyane ku bufatanye!"
  ];

  return lines.join("\n");
}

function buildWhatsappReminderUrl({ name, items, phone, isSupplier = false }) {
  const waNumber = normalizeRwandaWhatsapp(phone);
  if (!waNumber) return "";
  const message = buildConsolidatedDebtsMessage({ name, items, isSupplier });
  if (!message) return "";
  return `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
}

function applyShopScope(query) {
  if (state.shopId) {
    return query.eq("shop_id", state.shopId);
  }
  return query;
}

async function resolveShopContext() {
  if (!supabase || !supabase.from) return;

  const fallbackName = edukaConfig.appName || "Iduka ryawe";

  if (supabase.auth && typeof supabase.auth.getUser === "function") {
    const { data } = await supabase.auth.getUser();
    const user = data?.user;
    if (user) {
      const { data: shop } = await supabase
        .from("shops")
        .select("*")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (shop) {
        state.shopId = shop.id;
        state.shopName = shop.shop_name || shop.name || fallbackName;
        state.ownerName = shop.owner_name || user.email || "Umucuruzi";
        return;
      }
    }
  }

  const { data: firstShop } = await supabase
    .from("shops")
    .select("*")
    .limit(1)
    .maybeSingle();

  if (firstShop) {
    state.shopId = firstShop.id;
    state.shopName = firstShop.shop_name || firstShop.name || fallbackName;
    state.ownerName = firstShop.owner_name || "Umucuruzi";
  } else {
    state.shopName = fallbackName;
  }
}

async function fetchAllFromSupabase() {
  if (!supabase || !supabase.from) return;

  await resolveShopContext();

  const [productsRes, salesRes, customerCreditsRes, supplierDebtsRes, expensesRes] = await Promise.all([
    applyShopScope(supabase.from("products").select("*").order("name", { ascending: false })),
    applyShopScope(supabase.from("sales").select("*").order("created_at", { ascending: false })),
    applyShopScope(supabase.from("customer_credits").select("*").order("created_at", { ascending: false })),
    applyShopScope(supabase.from("supplier_debts").select("*").order("created_at", { ascending: false })),
    applyShopScope(supabase.from("expenses").select("*").order("created_at", { ascending: false }))
  ]);

  if (productsRes.error) console.error("Products fetch error:", productsRes.error.message);
  if (salesRes.error) console.error("Sales fetch error:", salesRes.error.message);
  if (customerCreditsRes.error) console.error("Customer credits fetch error:", customerCreditsRes.error.message);
  if (supplierDebtsRes.error) console.error("Supplier debts fetch error:", supplierDebtsRes.error.message);
  if (expensesRes.error) console.error("Expenses fetch error:", expensesRes.error.message);

  const products = productsRes.data || [];
  const sales = salesRes.data || [];
  const customerCredits = customerCreditsRes.data || [];
  const supplierDebts = supplierDebtsRes.data || [];
  const expenses = expensesRes.data || [];

  state.products = products.map((p) => ({
    id: p.id,
    name: p.name,
    buyingPrice: Number(p.buying_price ?? p.buyingPrice ?? 0),
    sellingPrice: Number(p.selling_price ?? p.sellingPrice ?? 0),
    stock: Number(p.stock ?? 0)
  }));

  state.sales = sales.map((s) => ({
    id: s.id,
    productId: s.product_id ?? s.productId ?? null,
    productName: s.product_name ?? s.productName ?? "Igicuruzwa",
    qty: Number(s.qty ?? 1),
    unitPrice: Number(s.unit_price ?? s.unitPrice ?? 0),
    buyingPrice: Number(s.buying_price ?? s.buyingPrice ?? 0),
    total: Number(s.total ?? 0),
    paymentType: s.payment_type ?? s.paymentType ?? "cash",
    customerName: s.customer_name ?? s.customerName ?? "",
    date: s.date ?? getTodayDateString()
  }));

  state.customerCredits = customerCredits.map((c) => ({
    id: c.id,
    customerName: c.customer_name ?? c.customerName ?? "Umukiriya",
    phone: c.phone ?? "",
    whatsappPhone: c.whatsapp_phone ?? c.whatsappPhone ?? c.phone ?? "",
    itemsSummary: c.items_summary ?? c.itemsSummary ?? c.product_name ?? "",
    qty: Number(c.qty ?? 1),
    totalAmount: Number(c.total_amount ?? c.totalAmount ?? 0),
    paidAmount: Number(c.paid_amount ?? c.paidAmount ?? 0),
    dueDate: c.due_date ?? c.dueDate ?? ""
  }));

  state.supplierDebts = supplierDebts.map((d) => ({
    id: d.id,
    supplierName: d.supplier_name ?? d.supplierName ?? "Umuranguzi",
    phone: d.phone ?? "",
    whatsappPhone: d.whatsapp_phone ?? d.whatsappPhone ?? d.phone ?? "",
    itemsSummary: d.items_summary ?? d.itemsSummary ?? "",
    qty: Number(d.qty ?? 1),
    totalAmount: Number(d.total_amount ?? d.totalAmount ?? 0),
    paidAmount: Number(d.paid_amount ?? d.paidAmount ?? 0),
    dueDate: d.due_date ?? d.dueDate ?? ""
  }));

  state.expenses = expenses.map((e) => ({
    id: e.id,
    title: e.title ?? "Icyasohotse",
    amount: Number(e.amount ?? 0),
    date: e.date ?? getTodayDateString()
  }));
}

function getCustomerItemsForPerson(customerName) {
  const key = String(customerName || "").trim().toLowerCase();
  return state.customerCredits.filter((c) => String(c.customerName || "").trim().toLowerCase() === key);
}

function getSupplierItemsForPerson(supplierName) {
  const key = String(supplierName || "").trim().toLowerCase();
  return state.supplierDebts.filter((d) => String(d.supplierName || "").trim().toLowerCase() === key);
}

function getDueTodayItems() {
  const today = getTodayDateString();
  const dueCustomers = state.customerCredits
    .filter((c) => getCustomerRemaining(c) > 0 && c.dueDate && c.dueDate <= today)
    .map((c) => {
      const personItems = getCustomerItemsForPerson(c.customerName);
      return {
        id: c.id,
        type: "customer",
        name: c.customerName,
        phone: c.whatsappPhone || c.phone,
        remaining: getCustomerRemaining(c),
        dueDate: c.dueDate,
        items: personItems.length ? personItems : [c]
      };
    });

  const dueSuppliers = state.supplierDebts
    .filter((d) => getSupplierRemaining(d) > 0 && d.dueDate && d.dueDate <= today)
    .map((d) => {
      const personItems = getSupplierItemsForPerson(d.supplierName);
      return {
        id: d.id,
        type: "supplier",
        name: d.supplierName,
        phone: d.whatsappPhone || d.phone,
        remaining: getSupplierRemaining(d),
        dueDate: d.dueDate,
        items: personItems.length ? personItems : [d]
      };
    });

  return [...dueCustomers, ...dueSuppliers];
}

function renderHeaderAndKpis() {
  const today = getTodayDateString();
  const ownerLabel = document.getElementById("shop-owner-label");
  const shopBadge = document.getElementById("active-shop-badge");
  const todayLabel = document.getElementById("today-label");

  if (ownerLabel) ownerLabel.textContent = state.ownerName;
  if (shopBadge) shopBadge.textContent = `Iduka: ${state.shopName}`;
  if (todayLabel) todayLabel.textContent = today;

  const todaySales = state.sales.filter((s) => s.date === today);
  const todaySalesTotal = todaySales.reduce((sum, s) => sum + Number(s.total || 0), 0);
  const todayGrossProfit = todaySales.reduce((sum, s) => {
    const unitProfit = Number(s.unitPrice || 0) - Number(s.buyingPrice || 0);
    return sum + unitProfit * Number(s.qty || 1);
  }, 0);
  const todayExpensesTotal = state.expenses
    .filter((e) => e.date === today)
    .reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const todayNetProfit = todayGrossProfit - todayExpensesTotal;

  const totalCustomerDebt = state.customerCredits.reduce((sum, c) => sum + getCustomerRemaining(c), 0);
  const totalSupplierDebt = state.supplierDebts.reduce((sum, d) => sum + getSupplierRemaining(d), 0);

  const kpiSales = document.getElementById("kpi-today-sales");
  const kpiProfit = document.getElementById("kpi-today-profit");
  const kpiCustDebt = document.getElementById("kpi-customer-debts");
  const kpiSuppDebt = document.getElementById("kpi-supplier-debts");
  const reminderCount = document.getElementById("reminder-count");

  if (kpiSales) kpiSales.textContent = formatRwf(todaySalesTotal);
  if (kpiProfit) kpiProfit.textContent = formatRwf(todayNetProfit);
  if (kpiCustDebt) kpiCustDebt.textContent = formatRwf(totalCustomerDebt);
  if (kpiSuppDebt) kpiSuppDebt.textContent = formatRwf(totalSupplierDebt);
  if (reminderCount) reminderCount.textContent = String(getDueTodayItems().length);
}

function renderProductSelects() {
  const selects = [
    document.getElementById("pos-product"),
    document.getElementById("pos-tab-product")
  ];

  const optionsHtml = state.products.length
    ? state.products
        .map(
          (p) =>
            `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)} — ${formatRwf(p.sellingPrice)} (${Number(p.stock)} muri stock)</option>`
        )
        .join("")
    : `<option value="">Nta gicuruzwa kiri muri stock</option>`;

  selects.forEach((sel) => {
    if (!sel) return;
    const prevVal = sel.value;
    sel.innerHTML = optionsHtml;
    if (prevVal && state.products.some((p) => String(p.id) === String(prevVal))) {
      sel.value = prevVal;
    }
  });
}

function renderOverviewTables() {
  const stockBody = document.getElementById("overview-stock-body");
  if (stockBody) {
    stockBody.innerHTML = state.products.length
      ? state.products
          .slice(0, 8)
          .map(
            (p) => `
              <tr>
                <td>${escapeHtml(p.name)}</td>
                <td>${formatRwf(p.sellingPrice)}</td>
                <td>${Number(p.stock)}</td>
              </tr>
            `
          )
          .join("")
      : `<tr><td colspan="3">Nta bicuruzwa biraboneka.</td></tr>`;
  }

  const salesBody = document.getElementById("overview-sales-body");
  if (salesBody) {
    salesBody.innerHTML = state.sales.length
      ? state.sales
          .slice(0, 8)
          .map(
            (s) => `
              <tr>
                <td>${escapeHtml(s.productName)}</td>
                <td>${Number(s.qty)}</td>
                <td>${s.paymentType === "credit" ? "Ideni" : "Cash/MoMo"}</td>
                <td>${escapeHtml(s.customerName || "-")}</td>
                <td>${formatRwf(s.total)}</td>
                <td>${escapeHtml(s.date)}</td>
              </tr>
            `
          )
          .join("")
      : `<tr><td colspan="6">Nta gurisha riraboneka.</td></tr>`;
  }
}

function renderSalesTab() {
  const allSalesBody = document.getElementById("all-sales-body");
  if (!allSalesBody) return;

  allSalesBody.innerHTML = state.sales.length
    ? state.sales
        .map(
          (s) => `
            <tr>
              <td>${escapeHtml(s.productName)}</td>
              <td>${Number(s.qty)}</td>
              <td>${formatRwf(s.unitPrice)}</td>
              <td>${formatRwf(s.total)}</td>
              <td>${s.paymentType === "credit" ? "Ideni" : "Cash / MoMo"}</td>
              <td>${escapeHtml(s.customerName || "-")}</td>
              <td>${escapeHtml(s.date)}</td>
            </tr>
          `
        )
        .join("")
    : `<tr><td colspan="7">Nta gurisha rirandikwa.</td></tr>`;
}

function renderStockTab() {
  const stockTableBody = document.getElementById("stock-table-body");
  if (!stockTableBody) return;

  stockTableBody.innerHTML = state.products.length
    ? state.products
        .map((p) => {
          const stockValue = Number(p.buyingPrice || 0) * Number(p.stock || 0);
          return `
            <tr>
              <td>${escapeHtml(p.name)}</td>
              <td>${formatRwf(p.buyingPrice)}</td>
              <td>${formatRwf(p.sellingPrice)}</td>
              <td>${Number(p.stock)}</td>
              <td>${formatRwf(stockValue)}</td>
            </tr>
          `;
        })
        .join("")
    : `<tr><td colspan="5">Nta bicuruzwa biri muri stock.</td></tr>`;
}

function renderDebtsTab() {
  const custBody = document.getElementById("customer-credits-body");
  if (custBody) {
    custBody.innerHTML = state.customerCredits.length
      ? state.customerCredits
          .map((c) => {
            const remaining = getCustomerRemaining(c);
            const phone = c.whatsappPhone || c.phone || "";
            const personItems = getCustomerItemsForPerson(c.customerName);
            const waUrl = buildWhatsappReminderUrl({
              name: c.customerName,
              items: personItems.length ? personItems : [c],
              phone,
              isSupplier: false
            });
            const waLink = waUrl
              ? `<a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="btn-whatsapp">WhatsApp</a>`
              : `<span class="muted">-</span>`;

            const payBtn =
              remaining > 0
                ? `<button type="button" class="btn-sm pay-customer-btn" data-id="${escapeHtml(c.id)}">Wishyuye</button>`
                : `<span class="badge-paid">Wishyuye</span>`;

            const detailNote = describeDebtItem(c, false);

            return `
              <tr>
                <td>
                  <strong>${escapeHtml(c.customerName)}</strong>
                  <div class="muted">${escapeHtml(detailNote)} (Ingano: ${Number(c.qty || 1)}) • Yose: ${formatRwf(c.totalAmount)} | Yishyuwe: ${formatRwf(c.paidAmount)}</div>
                </td>
                <td>${escapeHtml(phone || "-")}</td>
                <td>${formatRwf(remaining)}</td>
                <td>${escapeHtml(c.dueDate || "-")}</td>
                <td class="action-cell">${waLink} ${payBtn}</td>
              </tr>
            `;
          })
          .join("")
      : `<tr><td colspan="5">Nta deni ry'umukiriya rihari.</td></tr>`;
  }

  const suppBody = document.getElementById("supplier-debts-body");
  if (suppBody) {
    suppBody.innerHTML = state.supplierDebts.length
      ? state.supplierDebts
          .map((d) => {
            const remaining = getSupplierRemaining(d);
            const phone = d.whatsappPhone || d.phone || "";
            const personItems = getSupplierItemsForPerson(d.supplierName);
            const waUrl = buildWhatsappReminderUrl({
              name: d.supplierName,
              items: personItems.length ? personItems : [d],
              phone,
              isSupplier: true
            });
            const waLink = waUrl
              ? `<a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="btn-whatsapp">WhatsApp</a>`
              : `<span class="muted">-</span>`;

            const payBtn =
              remaining > 0
                ? `<button type="button" class="btn-sm pay-supplier-btn" data-id="${escapeHtml(d.id)}">Wishyuye</button>`
                : `<span class="badge-paid">Wishyuye</span>`;

            const detailNote = describeDebtItem(d, true);

            return `
              <tr>
                <td>
                  <strong>${escapeHtml(d.supplierName)}</strong>
                  <div class="muted">${escapeHtml(detailNote)} (Ingano: ${Number(d.qty || 1)}) • Yose: ${formatRwf(d.totalAmount)} | Yishyuwe: ${formatRwf(d.paidAmount)}</div>
                </td>
                <td>${escapeHtml(phone || "-")}</td>
                <td>${formatRwf(remaining)}</td>
                <td>${escapeHtml(d.dueDate || "-")}</td>
                <td class="action-cell">${waLink} ${payBtn}</td>
              </tr>
            `;
          })
          .join("")
      : `<tr><td colspan="5">Nta deni ry'umuranguzi rihari.</td></tr>`;
  }
}

function renderExpensesTab() {
  const expBody = document.getElementById("expenses-table-body");
  if (!expBody) return;

  expBody.innerHTML = state.expenses.length
    ? state.expenses
        .map(
          (e) => `
            <tr>
              <td>${escapeHtml(e.title)}</td>
              <td>${formatRwf(e.amount)}</td>
              <td>${escapeHtml(e.date)}</td>
            </tr>
          `
        )
        .join("")
    : `<tr><td colspan="3">Nta byasohotse birandikwa.</td></tr>`;
}

function renderDebtReminders() {
  const listEl = document.getElementById("reminders-list");
  if (!listEl) return;

  const dueItems = getDueTodayItems();
  if (!dueItems.length) {
    listEl.innerHTML = `<p class="empty-note">Nta deni rifite itariki yo kwishyura igera uyu munsi.</p>`;
    return;
  }

  listEl.innerHTML = dueItems
    .map((item) => {
      const waUrl = buildWhatsappReminderUrl({
        name: item.name,
        items: item.items,
        phone: item.phone,
        isSupplier: item.type === "supplier"
      });
      const roleLabel = item.type === "supplier" ? "Umuranguzi" : "Umukiriya";
      const waAction = waUrl
        ? `<a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" class="btn-whatsapp">Ohereza kuri WhatsApp</a>`
        : `<span class="muted">Nta nimero ya WhatsApp</span>`;

      return `
        <div class="reminder-row">
          <div>
            <strong>${escapeHtml(item.name)}</strong> <span class="muted">(${roleLabel})</span>
            <div class="reminder-meta">Hasigaye: <strong>${formatRwf(item.remaining)}</strong> • Itariki: ${escapeHtml(item.dueDate)}</div>
          </div>
          <div>${waAction}</div>
        </div>
      `;
    })
    .join("");
}

function renderAll() {
  renderHeaderAndKpis();
  renderProductSelects();
  renderOverviewTables();
  renderSalesTab();
  renderStockTab();
  renderDebtsTab();
  renderExpensesTab();
  renderDebtReminders();
}

function toggleCreditFields(paymentSelectId, fieldsContainerId) {
  const selectEl = document.getElementById(paymentSelectId);
  const containerEl = document.getElementById(fieldsContainerId);
  if (!selectEl || !containerEl) return;
  const isCredit = selectEl.value === "credit";
  containerEl.classList.toggle("hidden", !isCredit);
}

function setupCreditFieldVisibility() {
  toggleCreditFields("pos-payment-type", "pos-credit-fields");
  toggleCreditFields("pos-tab-payment-type", "pos-tab-credit-fields");

  const quickPay = document.getElementById("pos-payment-type");
  const tabPay = document.getElementById("pos-tab-payment-type");

  if (quickPay) {
    quickPay.addEventListener("change", () => {
      toggleCreditFields("pos-payment-type", "pos-credit-fields");
    });
  }

  if (tabPay) {
    tabPay.addEventListener("change", () => {
      toggleCreditFields("pos-tab-payment-type", "pos-tab-credit-fields");
    });
  }
}

async function addProduct({ name, buyingPrice, sellingPrice, stock }) {
  if (!supabase || !supabase.from) {
    alert("Supabase client ntiraboneka.");
    return;
  }

  const cleanName = String(name || "").trim();
  if (!cleanName) {
    alert("Andika izina ry'igicuruzwa.");
    return;
  }

  const payload = {
    ...(state.shopId ? { shop_id: state.shopId } : {}),
    name: cleanName,
    buying_price: Number(buyingPrice || 0),
    selling_price: Number(sellingPrice || 0),
    stock: Math.max(0, Number(stock || 0))
  };

  const { error } = await supabase.from("products").insert([payload]);
  if (error) {
    alert(`Ntibyakunze kubika igicuruzwa muri Supabase: ${error.message}`);
    return;
  }

  await fetchAllFromSupabase();
  renderAll();
}

async function recordSale({ productId, qty, paymentType, customer, whatsappPhone, dueDate }) {
  if (!supabase || !supabase.from) {
    alert("Supabase client ntiraboneka.");
    return;
  }

  const product = state.products.find((p) => String(p.id) === String(productId));
  if (!product) {
    alert("Hitamo igicuruzwa mbere yo kubika igurisha.");
    return;
  }

  const cleanQty = Math.max(1, Number(qty || 1));
  if (Number(product.stock || 0) < cleanQty) {
    alert(`Stock ntihagije! Hasigaye ibicuruzwa ${Number(product.stock || 0)} gusa.`);
    return;
  }

  const cleanCustomer = String(customer || "").trim();
  const cleanWhatsapp = String(whatsappPhone || "").trim();

  if (paymentType === "credit" && !cleanCustomer) {
    alert("Andika izina ry'umukiriya igihe igurisha ari ideni.");
    return;
  }

  const unitPrice = Number(product.sellingPrice || 0);
  const buyingPrice = Number(product.buyingPrice || 0);
  const total = unitPrice * cleanQty;
  const newStock = Math.max(0, Number(product.stock || 0) - cleanQty);

  const { error: stockErr } = await supabase
    .from("products")
    .update({ stock: newStock })
    .eq("id", product.id);

  if (stockErr) {
    alert(`Ntibyakunze kuvugurura stock muri Supabase: ${stockErr.message}`);
    return;
  }

  const salePayload = {
    ...(state.shopId ? { shop_id: state.shopId } : {}),
    product_id: product.id,
    product_name: product.name,
    qty: cleanQty,
    unit_price: unitPrice,
    buying_price: buyingPrice,
    total,
    payment_type: paymentType,
    customer_name: cleanCustomer,
    date: getTodayDateString()
  };

  const { error: saleErr } = await supabase.from("sales").insert([salePayload]);
  if (saleErr) {
    alert(`Ntibyakunze kubika igurisha muri Supabase: ${saleErr.message}`);
    return;
  }

  if (paymentType === "credit") {
    const creditPayload = {
      ...(state.shopId ? { shop_id: state.shopId } : {}),
      customer_name: cleanCustomer,
      phone: cleanWhatsapp,
      whatsapp_phone: cleanWhatsapp,
      items_summary: product.name,
      qty: cleanQty,
      total_amount: total,
      paid_amount: 0,
      due_date: dueDate || null
    };
    const { error: credErr } = await supabase.from("customer_credits").insert([creditPayload]);
    if (credErr) {
      alert(`Igurisha ryabitswe ariko ideni ntiryabikwa muri Supabase: ${credErr.message}`);
    }
  }

  await fetchAllFromSupabase();
  renderAll();
}

async function addCustomerCredit({ customerName, whatsappPhone, amount, dueDate }) {
  if (!supabase || !supabase.from) return;
  const cleanName = String(customerName || "").trim();
  const cleanWhatsapp = String(whatsappPhone || "").trim();
  const numAmount = Number(amount || 0);
  if (!cleanName || numAmount <= 0) return;

  const { error } = await supabase.from("customer_credits").insert([
    {
      ...(state.shopId ? { shop_id: state.shopId } : {}),
      customer_name: cleanName,
      phone: cleanWhatsapp,
      whatsapp_phone: cleanWhatsapp,
      items_summary: "Ideni ryanditswe",
      qty: 1,
      total_amount: numAmount,
      paid_amount: 0,
      due_date: dueDate || null
    }
  ]);

  if (error) {
    alert(`Ntibyakunze kubika ideni ry'umukiriya: ${error.message}`);
    return;
  }

  await fetchAllFromSupabase();
  renderAll();
}

async function addSupplierDebt({ supplierName, whatsappPhone, amount, dueDate }) {
  if (!supabase || !supabase.from) return;
  const cleanName = String(supplierName || "").trim();
  const cleanWhatsapp = String(whatsappPhone || "").trim();
  const numAmount = Number(amount || 0);
  if (!cleanName || numAmount <= 0) return;

  const { error } = await supabase.from("supplier_debts").insert([
    {
      ...(state.shopId ? { shop_id: state.shopId } : {}),
      supplier_name: cleanName,
      phone: cleanWhatsapp,
      whatsapp_phone: cleanWhatsapp,
      items_summary: "Ideni ry'umuranguzi",
      qty: 1,
      total_amount: numAmount,
      paid_amount: 0,
      due_date: dueDate || null
    }
  ]);

  if (error) {
    alert(`Ntibyakunze kubika ideni ry'umuranguzi: ${error.message}`);
    return;
  }

  await fetchAllFromSupabase();
  renderAll();
}

async function addExpense({ title, amount, date }) {
  if (!supabase || !supabase.from) return;
  const cleanTitle = String(title || "").trim();
  const numAmount = Number(amount || 0);
  if (!cleanTitle || numAmount <= 0) return;

  const { error } = await supabase.from("expenses").insert([
    {
      ...(state.shopId ? { shop_id: state.shopId } : {}),
      title: cleanTitle,
      amount: numAmount,
      date: date || getTodayDateString()
    }
  ]);

  if (error) {
    alert(`Ntibyakunze kubika icyasohotse: ${error.message}`);
    return;
  }

  await fetchAllFromSupabase();
  renderAll();
}

async function markDebtPaid(tableName, id, totalAmount, paidAmount = 0) {
  if (!supabase || !supabase.from) return;

  const total = Number(totalAmount || 0);
  const alreadyPaid = Number(paidAmount || 0);
  const remaining = Math.max(0, total - alreadyPaid);
  if (remaining <= 0) return;

  const input = prompt(
    `Hasigaye ${formatRwf(remaining)}. Andika amafaranga yishyuwe ubu (cyangwa usige uko ari wemeze ${formatRwf(remaining)} yose):`,
    String(remaining)
  );
  if (input === null) return;

  const paymentNow = Number(input);
  if (Number.isNaN(paymentNow) || paymentNow <= 0) {
    alert("Andika umubare w'amafaranga urenze 0.");
    return;
  }

  const nextPaid = Math.min(total, alreadyPaid + paymentNow);

  const { error } = await supabase
    .from(tableName)
    .update({ paid_amount: nextPaid })
    .eq("id", id);

  if (error) {
    alert(`Ntibyakunze kwemeza ko ideni ryishyuwe: ${error.message}`);
    return;
  }

  await fetchAllFromSupabase();
  renderAll();
}

function openMobileDrawer() {
  const sidebar = document.getElementById("sidebar");
  const backdrop = document.getElementById("drawer-backdrop");
  if (sidebar) sidebar.classList.add("is-open");
  if (backdrop) backdrop.classList.remove("hidden");
}

function closeMobileDrawer() {
  const sidebar = document.getElementById("sidebar");
  const backdrop = document.getElementById("drawer-backdrop");
  if (sidebar) sidebar.classList.remove("is-open");
  if (backdrop) backdrop.classList.add("hidden");
}

function switchTab(tabName) {
  state.activeTab = tabName;

  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tabName);
  });

  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `tab-${tabName}`);
  });

  const titles = {
    overview: "Incamake y'Iduka",
    pos: "Kugurisha (POS)",
    stock: "Stock & Ibicuruzwa",
    debts: "Amadeni y'Abakiriya n'Abaturanguzi",
    expenses: "Ibyasohotse (Expenses)"
  };
  const titleEl = document.getElementById("page-title");
  if (titleEl && titles[tabName]) {
    titleEl.textContent = titles[tabName];
  }

  if (window.innerWidth < 900) {
    closeMobileDrawer();
  }
}

function bindEvents() {
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  const menuToggle = document.getElementById("menu-toggle-btn");
  const drawerCloseBtn = document.getElementById("drawer-close-btn");
  const drawerBackdrop = document.getElementById("drawer-backdrop");

  if (menuToggle) {
    menuToggle.addEventListener("click", openMobileDrawer);
  }
  if (drawerCloseBtn) {
    drawerCloseBtn.addEventListener("click", closeMobileDrawer);
  }
  if (drawerBackdrop) {
    drawerBackdrop.addEventListener("click", closeMobileDrawer);
  }

  window.addEventListener("resize", () => {
    if (window.innerWidth >= 900) {
      closeMobileDrawer();
    }
  });

  const refreshBtn = document.getElementById("refresh-btn");
  if (refreshBtn) {
    refreshBtn.addEventListener("click", async () => {
      await fetchAllFromSupabase();
      renderAll();
      if (window.innerWidth < 900) {
        closeMobileDrawer();
      }
    });
  }

  const quickPosForm = document.getElementById("quick-pos-form");
  if (quickPosForm) {
    quickPosForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      await recordSale({
        productId: document.getElementById("pos-product")?.value,
        qty: document.getElementById("pos-qty")?.value,
        paymentType: document.getElementById("pos-payment-type")?.value || "cash",
        customer: document.getElementById("pos-customer")?.value,
        whatsappPhone: document.getElementById("pos-whatsapp")?.value,
        dueDate: document.getElementById("pos-due-date")?.value
      });
      quickPosForm.reset();
      toggleCreditFields("pos-payment-type", "pos-credit-fields");
    });
  }

  const posTabForm = document.getElementById("pos-tab-form");
  if (posTabForm) {
    posTabForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      await recordSale({
        productId: document.getElementById("pos-tab-product")?.value,
        qty: document.getElementById("pos-tab-qty")?.value,
        paymentType: document.getElementById("pos-tab-payment-type")?.value || "cash",
        customer: document.getElementById("pos-tab-customer")?.value,
        whatsappPhone: document.getElementById("pos-tab-whatsapp")?.value,
        dueDate: document.getElementById("pos-tab-due-date")?.value
      });
      posTabForm.reset();
      toggleCreditFields("pos-tab-payment-type", "pos-tab-credit-fields");
    });
  }

  const productForm = document.getElementById("product-form");
  if (productForm) {
    productForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      await addProduct({
        name: document.getElementById("product-name")?.value,
        buyingPrice: document.getElementById("product-buying-price")?.value,
        sellingPrice: document.getElementById("product-selling-price")?.value,
        stock: document.getElementById("product-stock")?.value
      });
      productForm.reset();
    });
  }

  const ccForm = document.getElementById("customer-credit-form");
  if (ccForm) {
    ccForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      await addCustomerCredit({
        customerName: document.getElementById("cc-name")?.value,
        whatsappPhone: document.getElementById("cc-whatsapp")?.value,
        amount: document.getElementById("cc-amount")?.value,
        dueDate: document.getElementById("cc-due-date")?.value
      });
      ccForm.reset();
    });
  }

  const sdForm = document.getElementById("supplier-debt-form");
  if (sdForm) {
    sdForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      await addSupplierDebt({
        supplierName: document.getElementById("sd-name")?.value,
        whatsappPhone: document.getElementById("sd-whatsapp")?.value,
        amount: document.getElementById("sd-amount")?.value,
        dueDate: document.getElementById("sd-due-date")?.value
      });
      sdForm.reset();
    });
  }

  const expenseForm = document.getElementById("expense-form");
  if (expenseForm) {
    expenseForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      await addExpense({
        title: document.getElementById("expense-title")?.value,
        amount: document.getElementById("expense-amount")?.value,
        date: document.getElementById("expense-date")?.value
      });
      expenseForm.reset();
    });
  }

  document.addEventListener("click", async (e) => {
    const custBtn = e.target.closest(".pay-customer-btn");
    if (custBtn) {
      const id = custBtn.dataset.id;
      const item = state.customerCredits.find((c) => String(c.id) === String(id));
      if (item) {
        await markDebtPaid("customer_credits", item.id, item.totalAmount, item.paidAmount);
      }
    }

    const suppBtn = e.target.closest(".pay-supplier-btn");
    if (suppBtn) {
      const id = suppBtn.dataset.id;
      const item = state.supplierDebts.find((d) => String(d.id) === String(id));
      if (item) {
        await markDebtPaid("supplier_debts", item.id, item.totalAmount, item.paidAmount);
      }
    }
  });

  const modal = document.getElementById("reminders-modal");
  const openBtn = document.getElementById("open-reminders-btn");
  const closeBtn = document.getElementById("close-reminders-btn");
  const backdrop = document.getElementById("reminders-backdrop");

  if (openBtn && modal) {
    openBtn.addEventListener("click", () => {
      closeMobileDrawer();
      renderDebtReminders();
      modal.classList.remove("hidden");
    });
  }
  if (closeBtn && modal) {
    closeBtn.addEventListener("click", () => modal.classList.add("hidden"));
  }
  if (backdrop && modal) {
    backdrop.addEventListener("click", () => modal.classList.add("hidden"));
  }
}

async function bootDashboard() {
  const expDateInput = document.getElementById("expense-date");
  if (expDateInput && !expDateInput.value) {
    expDateInput.value = getTodayDateString();
  }

  setupCreditFieldVisibility();
  bindEvents();
  await fetchAllFromSupabase();
  renderAll();
}

document.addEventListener("DOMContentLoaded", bootDashboard);