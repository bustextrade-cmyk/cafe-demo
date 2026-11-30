(() => {
  const cafe = window.CAFE;
  const menu = window.MENU;
  const categories = window.CATEGORIES;
  const promos = window.PROMOS;
  const TG = `https://t.me/${cafe.telegram}`;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;


  const money = (n) => `${Math.round(n).toLocaleString("ru-RU")} ₽`;
  const byId = (id) => menu.find((d) => d.id === id);

  /* ---------- hydrate static bits ---------- */
  document.getElementById("about-text").textContent = cafe.about;
  document.getElementById("about-meta").innerHTML = `
    <div><dt>Адрес</dt><dd>${cafe.address}, ${cafe.city}</dd></div>
    <div><dt>Часы</dt><dd>${cafe.hoursDetail.map((h) => `${h.days}: ${h.time}`).join("<br>")}</dd></div>
    <div><dt>Телефон</dt><dd>${cafe.phone}</dd></div>
    <div><dt>Telegram</dt><dd>@${cafe.telegram}</dd></div>
  `;
  const mapFrame = document.getElementById("map-frame");
  mapFrame.src = cafe.mapEmbed;
  document.getElementById("map-link").href = cafe.mapLink;
  document.getElementById("phone-link").href = `tel:${cafe.phone.replace(/\s/g, "")}`;
  document.getElementById("tg-link").href = TG;

  /* ---------- render promos ---------- */
  document.getElementById("promo-list").innerHTML = promos
    .map(
      (p) => `
    <article class="promo">
      <span class="promo__badge">${p.badge}</span>
      <div>
        <h3>${p.title}</h3>
        <p>${p.text}</p>
      </div>
    </article>`
    )
    .join("");

  /* ---------- render news ---------- */
  const news = menu.filter((d) => d.isNew);
  document.getElementById("news-list").innerHTML = news
    .map(
      (d) => `
    <article class="news-card">
      <div class="news-card__photo">
        <span class="badge-new">NEW</span>
        <img src="${d.image}" alt="${d.name}" width="640" height="480" loading="lazy" decoding="async">
      </div>
      <div class="news-card__body">
        <h3>${d.name}</h3>
        <p>${d.desc}</p>
        <div class="news-card__row">
          <strong>${money(d.price)}</strong>
          <button class="add-btn" type="button" data-add="${d.id}" aria-label="Добавить ${d.name}">+</button>
        </div>
      </div>
    </article>`
    )
    .join("");

  /* ---------- render menu ---------- */
  const catBar = document.getElementById("cat-bar");
  const menuRoot = document.getElementById("menu-root");

  catBar.innerHTML = categories
    .map(
      (c, i) =>
        `<button class="cat-chip${i === 0 ? " is-active" : ""}" type="button" data-cat="${c.id}" role="tab">${c.label}</button>`
    )
    .join("");

  menuRoot.innerHTML = categories
    .map((c) => {
      const items = menu.filter((d) => d.cat === c.id);
      return `
      <div class="cat-block" id="cat-${c.id}">
        <h3 class="cat-block__title">${c.label}</h3>
        <div class="menu-list">
          ${items
            .map(
              (d) => `
            <article class="dish" data-reveal style="--i:0">
              <div class="dish__photo">
                ${d.isNew ? '<span class="badge-new">NEW</span>' : ""}
                <img src="${d.image}" alt="${d.name}" width="200" height="200" loading="lazy" decoding="async">
              </div>
              <div class="dish__body">
                <h3>${d.name}</h3>
                <p>${d.desc}</p>
                <span class="dish__price">${money(d.price)}</span>
              </div>
              <button class="add-btn" type="button" data-add="${d.id}" aria-label="Добавить ${d.name}">+</button>
            </article>`
            )
            .join("")}
        </div>
      </div>`;
    })
    .join("");

  /* ---------- cart state ---------- */
  const cart = new Map(); // id -> qty

  const cartCount = () => [...cart.values()].reduce((a, b) => a + b, 0);
  const cartSubtotal = () =>
    [...cart.entries()].reduce((sum, [id, qty]) => sum + byId(id).price * qty, 0);

  const isHappyHour = () => {
    const h = new Date().getHours();
    return h >= cafe.happyHours.from && h < cafe.happyHours.to;
  };

  const computeTotals = () => {
    let sub = cartSubtotal();
    let discount = 0;
    const notes = [];
    const fulfillment = document.querySelector('input[name="fulfillment"]:checked')?.value || "delivery";

    if (!sub) {
      return { sub: 0, discount: 0, delivery: 0, total: 0, notes, fulfillment };
    }

    if (isHappyHour()) {
      let sweet = 0;
      for (const [id, qty] of cart) {
        const d = byId(id);
        if (d.cat === "desserts" || d.cat === "drinks") sweet += d.price * qty;
      }
      const hh = Math.round(sweet * cafe.happyHours.discount);
      if (hh > 0) {
        discount += hh;
        notes.push(`Счастливые часы −${money(hh)}`);
      }
    }

    const after = Math.max(0, sub - discount);
    let delivery = 0;
    if (fulfillment === "delivery") {
      delivery = after >= cafe.freeDeliveryFrom ? 0 : cafe.deliveryFee;
      if (delivery === 0) notes.push("Доставка бесплатно");
    }
    return { sub, discount, delivery, total: after + delivery, notes, fulfillment };
  };

  const headerBadge = document.getElementById("header-cart-badge");
  const cartBar = document.getElementById("cart-bar");
  const cartBarCount = document.getElementById("cart-bar-count");
  const cartBarSum = document.getElementById("cart-bar-sum");
  const cartItems = document.getElementById("cart-items");
  const cartTotals = document.getElementById("cart-totals");
  const orderForm = document.getElementById("order-form");
  const successEl = document.getElementById("order-success");
  const successText = document.getElementById("order-success-text");
  const toastEl = document.getElementById("toast");
  let toastTimer;

  const showToast = (text) => {
    toastEl.textContent = text;
    toastEl.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-show"), 1600);
  };

  const renderCart = () => {
    const count = cartCount();
    const totals = computeTotals();
    const successVisible = successEl && !successEl.hidden;

    headerBadge.textContent = count || "";
    headerBadge.dataset.count = String(count);
    cartBarCount.textContent = count === 1 ? "1 позиция" : `${count} позиций`;
    cartBarSum.textContent = money(totals.total);
    cartBar.classList.toggle("is-visible", count > 0);
    cartBar.setAttribute("aria-hidden", count ? "false" : "true");
    if (count) cartBar.removeAttribute("inert");
    else cartBar.setAttribute("inert", "");

    if (successVisible) return;

    cartItems.hidden = false;
    if (successEl) successEl.hidden = true;

    if (!count) {
      cartItems.innerHTML = `<div class="cart-empty"><p>Корзина пуста</p><p style="margin-top:8px;font-size:.9rem">Добавьте блюда из меню</p></div>`;
      cartTotals.hidden = true;
      orderForm.hidden = true;
      return;
    }

    cartItems.innerHTML = [...cart.entries()]
      .map(([id, qty]) => {
        const d = byId(id);
        return `
        <div class="cart-item">
          <div class="cart-item__photo"><img src="${d.image}" alt="" width="128" height="128"></div>
          <div>
            <h3>${d.name}</h3>
            <p class="cart-item__price">${money(d.price)}</p>
          </div>
          <div class="qty">
            <button type="button" data-dec="${id}" aria-label="Уменьшить">−</button>
            <span>${qty}</span>
            <button type="button" data-inc="${id}" aria-label="Увеличить">+</button>
          </div>
        </div>`;
      })
      .join("");

    cartTotals.hidden = false;
    cartTotals.innerHTML = `
      <div class="cart-totals__row"><span>Сумма</span><span>${money(totals.sub)}</span></div>
      ${totals.discount ? `<div class="cart-totals__row"><span>Скидка</span><span>−${money(totals.discount)}</span></div>` : ""}
      ${
        totals.fulfillment === "delivery"
          ? `<div class="cart-totals__row"><span>Доставка</span><span>${totals.delivery ? money(totals.delivery) : "0 ₽"}</span></div>`
          : `<div class="cart-totals__row"><span>Самовывоз</span><span>бесплатно</span></div>`
      }
      ${totals.notes.map((n) => `<div class="cart-totals__row"><span>${n}</span><span></span></div>`).join("")}
      <div class="cart-totals__row is-total"><span>Итого</span><span>${money(totals.total)}</span></div>
    `;
    orderForm.hidden = false;
  };

  const addItem = (id, btn) => {
    cart.set(id, (cart.get(id) || 0) + 1);
    renderCart();
    showToast(`«${byId(id).name}» в корзине`);
    if (btn) {
      btn.classList.remove("is-pop");
      void btn.offsetWidth;
      btn.classList.add("is-pop");
    }
  };

  document.addEventListener("click", (e) => {
    const add = e.target.closest("[data-add]");
    if (add) {
      addItem(add.dataset.add, add);
      return;
    }
    const inc = e.target.closest("[data-inc]");
    if (inc) {
      addItem(inc.dataset.inc);
      return;
    }
    const dec = e.target.closest("[data-dec]");
    if (dec) {
      const id = dec.dataset.dec;
      const next = (cart.get(id) || 0) - 1;
      if (next <= 0) cart.delete(id);
      else cart.set(id, next);
      renderCart();
    }
  });

  /* ---------- fulfillment toggle ---------- */
  const addressField = document.getElementById("address-field");
  const addressInput = document.getElementById("order-address");
  document.querySelectorAll('input[name="fulfillment"]').forEach((el) => {
    el.addEventListener("change", () => {
      const delivery = el.value === "delivery" && el.checked;
      if (!delivery && el.value !== "delivery") {
        /* wait for checked one */
      }
      const isDelivery = document.querySelector('input[name="fulfillment"]:checked')?.value === "delivery";
      addressField.classList.toggle("is-hidden", !isDelivery);
      addressInput.required = isDelivery;
      renderCart();
    });
  });

  /* ---------- drawer ---------- */
  const drawer = document.getElementById("cart-drawer");
  const backdrop = document.getElementById("drawer-backdrop");

  const setDrawer = (open) => {
    drawer.classList.toggle("is-open", open);
    backdrop.classList.toggle("is-open", open);
    drawer.setAttribute("aria-hidden", open ? "false" : "true");
    document.body.classList.toggle("drawer-open", open);
    if (open) {
      backdrop.removeAttribute("hidden");
      renderCart();
    } else {
      backdrop.setAttribute("hidden", "");
    }
  };

  document.querySelectorAll("[data-open-cart], #header-cart").forEach((el) => {
    el.addEventListener("click", () => {
      setMenu(false);
      setDrawer(true);
    });
  });
  document.getElementById("drawer-close").addEventListener("click", () => setDrawer(false));
  backdrop.addEventListener("click", () => setDrawer(false));

  /* ---------- mobile nav ---------- */
  const toggle = document.querySelector(".menu-btn");
  const panel = document.getElementById("nav-panel");
  const toggleText = toggle?.querySelector(".menu-btn__text");

  const setMenu = (open) => {
    if (!toggle || !panel) return;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    if (toggleText) toggleText.textContent = open ? "Закрыть" : "Меню";
    panel.classList.toggle("is-open", open);
    document.body.classList.toggle("menu-open", open);
    if (open) panel.removeAttribute("hidden");
    else panel.setAttribute("hidden", "");
  };

  toggle?.addEventListener("click", () => {
    setMenu(toggle.getAttribute("aria-expanded") !== "true");
  });
  panel?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setMenu(false));
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      setMenu(false);
      setDrawer(false);
    }
  });

  /* ---------- category chips ---------- */
  catBar.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-cat]");
    if (!chip) return;
    catBar.querySelectorAll(".cat-chip").forEach((c) => c.classList.remove("is-active"));
    chip.classList.add("is-active");
    const target = document.getElementById(`cat-${chip.dataset.cat}`);
    target?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  });

  if ("IntersectionObserver" in window) {
    const blocks = [...document.querySelectorAll(".cat-block")];
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((en) => en.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;
        const id = visible.target.id.replace("cat-", "");
        catBar.querySelectorAll(".cat-chip").forEach((c) => {
          c.classList.toggle("is-active", c.dataset.cat === id);
        });
      },
      { rootMargin: "-35% 0px -50% 0px", threshold: [0, 0.2, 0.5] }
    );
    blocks.forEach((b) => io.observe(b));
  }

  /* ---------- header scroll ---------- */
  const header = document.querySelector(".site-header");
  const onScroll = () => header?.classList.toggle("is-scrolled", window.scrollY > 20);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- reveal ---------- */
  const reveals = [...document.querySelectorAll("[data-reveal]")];
  const show = (el, i = 0) => {
    if (reduceMotion) {
      el.classList.add("is-in");
      return;
    }
    window.setTimeout(() => el.classList.add("is-in"), 60 + i * 70);
  };
  reveals.filter((el) => el.closest("#hero")).forEach((el, i) => show(el, i));
  if (reduceMotion) {
    reveals.forEach((el) => el.classList.add("is-in"));
  } else if ("IntersectionObserver" in window) {
    const rio = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          obs.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    reveals.filter((el) => !el.closest("#hero")).forEach((el) => rio.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-in"));
  }

  /* ---------- order → site API ---------- */
  const status = document.getElementById("form-status");
  const submitBtn = document.getElementById("order-submit");

  const setStatus = (text, type) => {
    status.textContent = text;
    status.classList.remove("is-ok", "is-err");
    if (type) status.classList.add(type);
  };

  const showSuccess = (orderId, total) => {
    orderForm.hidden = true;
    cartItems.hidden = true;
    cartTotals.hidden = true;
    successEl.hidden = false;
    successText.textContent = `Номер ${orderId} · ${money(total)}. Кафе уже видит заказ в админке.`;
    headerBadge.textContent = "";
    headerBadge.dataset.count = "0";
    cartBar.classList.remove("is-visible");
    cartBar.setAttribute("aria-hidden", "true");
    cartBar.setAttribute("inert", "");
  };

  document.getElementById("order-success-close")?.addEventListener("click", () => {
    successEl.hidden = true;
    cartItems.hidden = false;
    renderCart();
    setDrawer(false);
  });

  orderForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!cart.size) {
      setStatus("Корзина пуста.", "is-err");
      return;
    }

    const data = new FormData(orderForm);
    const name = String(data.get("name") || "").trim();
    const phone = String(data.get("phone") || "").trim();
    const fulfillment = String(data.get("fulfillment") || "delivery");
    const address = String(data.get("address") || "").trim();
    const time = String(data.get("time") || "").trim();
    const comment = String(data.get("comment") || "").trim();

    if (!name || !phone) {
      setStatus("Укажите имя и телефон.", "is-err");
      return;
    }
    if (fulfillment === "delivery" && !address) {
      setStatus("Укажите адрес доставки.", "is-err");
      return;
    }

    const totals = computeTotals();
    const items = [...cart.entries()].map(([id, qty]) => {
      const d = byId(id);
      return { id, name: d.name, price: d.price, qty };
    });

    submitBtn.disabled = true;
    submitBtn.classList.add("is-loading");
    setStatus("Отправляем заказ…");

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          fulfillment,
          address,
          time,
          comment,
          items,
          totals: {
            sub: totals.sub,
            discount: totals.discount,
            delivery: totals.delivery,
            total: totals.total,
          },
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload.ok) {
        throw new Error(payload.error || "fail");
      }

      const orderId = payload.order.id;
      const orderTotal = payload.order.totals.total;
      cart.clear();
      orderForm.reset();
      addressField.classList.remove("is-hidden");
      addressInput.required = true;
      showSuccess(orderId, orderTotal);
      setStatus("");
      showToast(`Заказ #${orderId} принят`);
    } catch (err) {
      setStatus("Не удалось отправить. Запустите server.py на порту 501.", "is-err");
    } finally {
      submitBtn.disabled = false;
      submitBtn.classList.remove("is-loading");
    }
  });

  renderCart();
})();
