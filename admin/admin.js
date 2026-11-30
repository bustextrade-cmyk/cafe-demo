(() => {
  const money = (n) => `${Math.round(n || 0).toLocaleString("ru-RU")} ₽`;
  const STATUS = {
    new: "Новый",
    cooking: "Готовится",
    delivery: "В пути",
    done: "Готово",
    cancelled: "Отменён",
  };

  const loginView = document.getElementById("login-view");
  const dashView = document.getElementById("dash-view");
  const loginForm = document.getElementById("login-form");
  const loginStatus = document.getElementById("login-status");
  const ordersEl = document.getElementById("orders");
  const emptyEl = document.getElementById("empty");
  const statsEl = document.getElementById("stats");
  const filtersEl = document.getElementById("filters");

  let filter = "all";
  let orders = [];
  let pollTimer;

  const api = async (url, opts = {}) => {
    const res = await fetch(url, {
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
      ...opts,
    });
    const data = await res.json().catch(() => ({}));
    return { res, data };
  };

  const showDash = (on) => {
    loginView.hidden = on;
    dashView.hidden = !on;
  };

  const fmtWhen = (iso) => {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString("ru-RU", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const renderStats = () => {
    const count = (s) => orders.filter((o) => o.status === s).length;
    const today = new Date().toISOString().slice(0, 10);
    const todaySum = orders
      .filter((o) => String(o.created_at || "").startsWith(today) && o.status !== "cancelled")
      .reduce((a, o) => a + (o.totals?.total || 0), 0);
    statsEl.innerHTML = `
      <div class="stat"><b>${count("new")}</b><span>Новые</span></div>
      <div class="stat"><b>${count("cooking") + count("delivery")}</b><span>В работе</span></div>
      <div class="stat"><b>${count("done")}</b><span>Готово</span></div>
      <div class="stat"><b>${money(todaySum)}</b><span>Сегодня</span></div>
    `;
  };

  const nextActions = (status) => {
    if (status === "new") return [["cooking", "Готовить"], ["cancelled", "Отменить"]];
    if (status === "cooking") return [["delivery", "В доставку / выдачу"], ["done", "Готово"], ["cancelled", "Отменить"]];
    if (status === "delivery") return [["done", "Доставлено"], ["cancelled", "Отменить"]];
    return [];
  };

  const renderOrders = () => {
    const list = filter === "all" ? orders : orders.filter((o) => o.status === filter);
    emptyEl.hidden = list.length > 0;
    ordersEl.innerHTML = list
      .map((o) => {
        const items = (o.items || [])
          .map(
            (it) =>
              `<li><span>${it.name} × ${it.qty}</span><span>${money(it.price * it.qty)}</span></li>`
          )
          .join("");
        const actions = nextActions(o.status)
          .map(([s, label]) => `<button type="button" data-id="${o.id}" data-status="${s}">${label}</button>`)
          .join("");
        const how =
          o.fulfillment === "delivery"
            ? `Доставка · ${o.address || "—"}`
            : "Самовывоз";
        return `
        <article class="order">
          <div class="order__head">
            <div>
              <div class="order__id">#${o.id}</div>
              <div class="order__meta">${fmtWhen(o.created_at)}</div>
            </div>
            <span class="badge ${o.status}">${STATUS[o.status] || o.status}</span>
          </div>
          <div class="order__grid">
            <div><strong>${o.name}</strong> · <a href="tel:${o.phone}">${o.phone}</a></div>
            <div>${how}</div>
            ${o.time ? `<div>Время: ${o.time}</div>` : ""}
            ${o.comment ? `<div>Комментарий: ${o.comment}</div>` : ""}
          </div>
          <ul class="items">${items}</ul>
          <div class="order__foot">
            <div class="total">${money(o.totals?.total)}</div>
            <div class="status-actions">${actions}</div>
          </div>
        </article>`;
      })
      .join("");
  };

  const loadOrders = async () => {
    const { res, data } = await api("/api/orders");
    if (res.status === 401) {
      showDash(false);
      return false;
    }
    if (!data.ok) return false;
    orders = data.orders || [];
    renderStats();
    renderOrders();
    return true;
  };

  const startPoll = () => {
    clearInterval(pollTimer);
    pollTimer = setInterval(loadOrders, 8000);
  };

  const boot = async () => {
    const { data } = await api("/api/admin/me");
    if (data.ok) {
      showDash(true);
      await loadOrders();
      startPoll();
    } else {
      showDash(false);
    }
  };

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    loginStatus.textContent = "";
    const fd = new FormData(loginForm);
    const { res, data } = await api("/api/admin/login", {
      method: "POST",
      body: JSON.stringify({
        username: String(fd.get("username") || ""),
        password: String(fd.get("password") || ""),
      }),
    });
    if (!res.ok || !data.ok) {
      loginStatus.textContent = "Неверный логин или пароль";
      return;
    }
    showDash(true);
    await loadOrders();
    startPoll();
  });

  document.getElementById("logout-btn").addEventListener("click", async () => {
    await api("/api/admin/logout", { method: "POST", body: "{}" });
    clearInterval(pollTimer);
    showDash(false);
  });

  filtersEl.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-filter]");
    if (!chip) return;
    filter = chip.dataset.filter;
    filtersEl.querySelectorAll(".chip").forEach((c) => c.classList.toggle("is-active", c === chip));
    renderOrders();
  });

  ordersEl.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-id][data-status]");
    if (!btn) return;
    btn.disabled = true;
    await api(`/api/orders/${btn.dataset.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: btn.dataset.status }),
    });
    await loadOrders();
  });

  boot();
})();
