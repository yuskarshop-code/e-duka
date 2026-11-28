<!DOCTYPE html>
<html lang="rw">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>e-duka — Imbonerahamwe y'Iduka</title>
  <link rel="icon" type="image/svg+xml" href="favicon.svg" />
  <link rel="stylesheet" href="dashboard.css" />
</head>
<body>
  <div id="mobile-drawer-backdrop" class="drawer-backdrop hidden" aria-hidden="true"></div>

  <div class="app-shell">
    <aside id="app-sidebar" class="sidebar" aria-label="Menu ya e-duka">
      <div class="sidebar-top">
        <span class="sidebar-label">Menu y'Iduka</span>
        <button type="button" id="close-drawer-btn" class="drawer-close-btn" aria-label="Funga menu">✕</button>
      </div>
      <button type="button" class="side-nav-btn active" data-tab="overview">Imbonerahamwe</button>
      <button type="button" class="side-nav-btn" data-tab="pos">Kugurisha (POS)</button>
      <button type="button" class="side-nav-btn" data-tab="stock">Stock &amp; Ibicuruzwa</button>
      <button type="button" class="side-nav-btn" data-tab="credits">Amadeni (Abakiriya &amp; Abaturanguzi)</button>
      <button type="button" class="side-nav-btn" data-tab="expenses">Ibyasohotse &amp; Inyungu</button>
    </aside>

    <div class="main-area">
      <header class="topbar">
        <div class="topbar-left">
          <img src="colorlogotext.svg" alt="e-duka" class="topbar-logo" />
          <div class="shop-meta">
            <h2 id="shop-name-display">Iduka ryawe</h2>
            <p id="owner-name-display">Umucuruzi</p>
          </div>
        </div>

        <div class="topbar-actions">
          <button type="button" id="open-reminders-btn" class="btn-reminder">Inyibutsa (<span id="reminder-count">0</span>)</button>
          <button type="button" id="logout-btn" class="btn-logout">Sohoka</button>

          <button type="button" id="mobile-menu-lines" class="lines-menu-btn" aria-label="Fungura navigation" aria-expanded="false">
            <span class="lines-stack" aria-hidden="true">
              <span></span>
              <span></span>
              <span></span>
            </span>
          </button>
        </div>
      </header>

      <main class="content">
        <div class="page-title-row">
          <h1 id="active-section-title">Imbonerahamwe y'Umunsi</h1>
        </div>

        <section class="kpi-grid" aria-label="Imibare y'ingenzi">
          <div class="kpi-card">
            <span>Ibyagurishijwe (Sales)</span>
            <strong id="kpi-sales">0 RWF</strong>
          </div>
          <div class="kpi-card">
            <span>Ibyasohotse (Expenses)</span>
            <strong id="kpi-expenses">0 RWF</strong>
          </div>
          <div class="kpi-card">
            <span>Inyungu Nto (Net Profit)</span>
            <strong id="kpi-profit" class="profit">0 RWF</strong>
          </div>
          <div class="kpi-card">
            <span>Amadeni y'Abakiriya</span>
            <strong id="kpi-customer-debt" class="debt">0 RWF</strong>
          </div>
          <div class="kpi-card">
            <span>Amadeni y'Abaturanguzi</span>
            <strong id="kpi-supplier-debt" class="debt">0 RWF</strong>
          </div>
        </section>

        <section id="tab-overview" class="tab-panel">
          <div class="two-col">
            <div class="panel">
              <h3>Kugurisha vuba (Quick POS)</h3>
              <form id="quick-pos-form" class="form-grid">
                <div class="field">
                  <label for="pos-product-select">Hitamo Igicuruzwa</label>
                  <select id="pos-product-select" required></select>
                </div>
                <div class="field">
                  <label for="pos-qty">Umubare (Qty)</label>
                  <input type="number" id="pos-qty" min="1" value="1" required />
                </div>
                <div class="field">
                  <label for="pos-payment-type">Ubwoko bwo Kwishyura</label>
                  <select id="pos-payment-type">
                    <option value="cash">Cash / MoMo</option>
                    <option value="credit">Ideni ry'Umukiriya</option>
                  </select>
                </div>
                <div class="field">
                  <label for="pos-customer">Izina ry'Umukiriya (Iyo ari Ideni)</label>
                  <input type="text" id="pos-customer" placeholder="Urugero: Mukamana Alice" />
                </div>
                <div class="field">
                  <label for="pos-due-date">Itariki yo Kwishyura</label>
                  <input type="date" id="pos-due-date" />
                </div>
                <div class="field" style="display:flex;align-items:flex-end;">
                  <button type="submit" class="btn-primary">Bika Igurisha</button>
                </div>
              </form>
            </div>

            <div class="panel">
              <h3>Ibicuruzwa bishize cyangwa biri hasi</h3>
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Igicuruzwa</th>
                      <th>Bisigaye</th>
                      <th>Igiciro</th>
                    </tr>
                  </thead>
                  <tbody id="low-stock-tbody"></tbody>
                </table>
              </div>
            </div>
          </div>

          <div class="panel">
            <h3>Iheruka Kugurishwa</h3>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Igicuruzwa</th>
                    <th>Qty</th>
                    <th>Igiteranyo</th>
                    <th>Ubwoko</th>
                    <th>Umukiriya</th>
                  </tr>
                </thead>
                <tbody id="recent-sales-tbody"></tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="tab-pos" class="tab-panel hidden">
          <div class="panel">
            <h3>Amateka y'Ibyagurishijwe (Sales History)</h3>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Igicuruzwa</th>
                    <th>Umubare</th>
                    <th>Igiciro cy'ikimwe</th>
                    <th>Igiteranyo</th>
                    <th>Ubwoko</th>
                    <th>Umukiriya</th>
                  </tr>
                </thead>
                <tbody id="all-sales-tbody"></tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="tab-stock" class="tab-panel hidden">
          <div class="panel">
            <h3>Ongeramo Igicuruzwa Gishya muri Stock</h3>
            <form id="add-product-form" class="form-grid">
              <div class="field">
                <label for="prod-name">Izina ry'Igicuruzwa</label>
                <input type="text" id="prod-name" placeholder="Urugero: Isukari 1kg" required />
              </div>
              <div class="field">
                <label for="prod-buying">Igiciro Waranguriye (RWF)</label>
                <input type="number" id="prod-buying" min="0" required />
              </div>
              <div class="field">
                <label for="prod-selling">Igiciro Ugurishaho (RWF)</label>
                <input type="number" id="prod-selling" min="0" required />
              </div>
              <div class="field">
                <label for="prod-qty">Umubare muri Stock</label>
                <input type="number" id="prod-qty" min="0" required />
              </div>
              <div class="field" style="display:flex;align-items:flex-end;">
                <button type="submit" class="btn-primary">Bika muri Stock</button>
              </div>
            </form>
          </div>

          <div class="panel">
            <h3>Stock Yuzuye</h3>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Igicuruzwa</th>
                    <th>Irangurwa</th>
                    <th>Igurishwa</th>
                    <th>Inyungu/kimwe</th>
                    <th>Stock</th>
                  </tr>
                </thead>
                <tbody id="stock-tbody"></tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="tab-credits" class="tab-panel hidden">
          <div class="panel">
            <h3>Amadeni y'Abakiriya (Kwongeramo no Kwishyura Igice)</h3>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Umukiriya</th>
                    <th>Telefone</th>
                    <th>Ideni Ryose</th>
                    <th>Yishyuye</th>
                    <th>Asigaranye</th>
                    <th>Itariki</th>
                    <th>Imiterere</th>
                    <th>Ibikorwa</th>
                  </tr>
                </thead>
                <tbody id="customer-credits-tbody"></tbody>
              </table>
            </div>
          </div>

          <div class="panel">
            <h3>Ongeraho Ideni ry'Umuranguzi (Supplier Debt)</h3>
            <form id="add-supplier-debt-form" class="form-grid">
              <div class="field">
                <label for="sup-name">Izina ry'Umuranguzi</label>
                <input type="text" id="sup-name" placeholder="Urugero: Kigali Beverage" required />
              </div>
              <div class="field">
                <label for="sup-phone">Telefone</label>
                <input type="tel" id="sup-phone" placeholder="078..." />
              </div>
              <div class="field">
                <label for="sup-amount">Umubare w'Ideni (RWF)</label>
                <input type="number" id="sup-amount" min="1" required />
              </div>
              <div class="field">
                <label for="sup-due">Itariki yo Kwishyura</label>
                <input type="date" id="sup-due" />
              </div>
              <div class="field" style="display:flex;align-items:flex-end;">
                <button type="submit" class="btn-primary">Bika Ideni</button>
              </div>
            </form>
          </div>

          <div class="panel">
            <h3>Amadeni y'Abaturanguzi</h3>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Umuranguzi</th>
                    <th>Ideni Ryose</th>
                    <th>Yishyuwe</th>
                    <th>Asigaye</th>
                    <th>Imiterere</th>
                    <th>Igikorwa</th>
                  </tr>
                </thead>
                <tbody id="supplier-debts-tbody"></tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="tab-expenses" class="tab-panel hidden">
          <div class="panel">
            <h3>Andika Icyasohotse (Expense)</h3>
            <form id="add-expense-form" class="form-grid">
              <div class="field">
                <label for="exp-title">Impamvu / Icyasohotse</label>
                <input type="text" id="exp-title" placeholder="Urugero: Umutekano / Umuriro / Itike" required />
              </div>
              <div class="field">
                <label for="exp-amount">Amafaranga Yasohotse (RWF)</label>
                <input type="number" id="exp-amount" min="1" required />
              </div>
              <div class="field" style="display:flex;align-items:flex-end;">
                <button type="submit" class="btn-primary">Bika Icyasohotse</button>
              </div>
            </form>
          </div>

          <div class="panel">
            <h3>Urutonde rw'Ibyasohotse</h3>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Icyasohotse</th>
                    <th>Amafaranga</th>
                    <th>Itariki</th>
                  </tr>
                </thead>
                <tbody id="expenses-tbody"></tbody>
              </table>
            </div>
          </div>
        </section>
      </main>
    </div>
  </div>

  <div id="reminder-modal-backdrop" class="reminder-backdrop hidden" role="dialog" aria-modal="true">
    <div class="reminder-modal">
      <h3>Inyibutsa y'Amadeni y'Abakiriya</h3>
      <p>
        Ibi ni ibibutsa byoroshye ku bakiriya bafite ideni ritararangira cyangwa ryegereje itariki ntarengwa.
      </p>
      <div id="reminder-list" class="reminder-list"></div>
      <button type="button" id="close-reminder-btn" class="btn-primary">Funga</button>
    </div>
  </div>

  <script type="module" src="dashboard.js"></script>
  <script>
    (function setupLeftDrawer() {
      const linesBtn = document.getElementById("mobile-menu-lines");
      const closeBtn = document.getElementById("close-drawer-btn");
      const sidebar = document.getElementById("app-sidebar");
      const backdrop = document.getElementById("mobile-drawer-backdrop");

      function syncMenuByScreenSize() {
        if (!sidebar || !backdrop) return;
        if (window.innerWidth >= 900) {
          sidebar.classList.remove("is-open");
          backdrop.classList.add("hidden");
          if (linesBtn) {
            linesBtn.classList.add("hidden");
            linesBtn.setAttribute("aria-expanded", "false");
          }
        } else if (linesBtn) {
          linesBtn.classList.remove("hidden");
        }
      }

      function openDrawer() {
        if (window.innerWidth >= 900 || !sidebar || !backdrop) return;
        sidebar.classList.add("is-open");
        backdrop.classList.remove("hidden");
        if (linesBtn) linesBtn.setAttribute("aria-expanded", "true");
      }

      function closeDrawer() {
        if (!sidebar || !backdrop) return;
        sidebar.classList.remove("is-open");
        backdrop.classList.add("hidden");
        if (linesBtn) linesBtn.setAttribute("aria-expanded", "false");
      }

      if (linesBtn) linesBtn.addEventListener("click", openDrawer);
      if (closeBtn) closeBtn.addEventListener("click", closeDrawer);
      if (backdrop) backdrop.addEventListener("click", closeDrawer);

      document.querySelectorAll(".side-nav-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (window.innerWidth < 900) closeDrawer();
        });
      });

      window.addEventListener("resize", syncMenuByScreenSize);
      syncMenuByScreenSize();
    })();
  </script>
</body>
</html>