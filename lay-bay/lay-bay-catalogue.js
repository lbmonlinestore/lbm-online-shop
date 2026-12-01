(function () {
  "use strict";

  const SUPABASE_URL = "https://toovotqrcsulhgdrcsmn.supabase.co";
  const SUPABASE_KEY = "sb_publishable_aNXeSFItUW9hhq2iJ19tug_fvrvoXbg";
  const list = document.getElementById("layBayProducts");
  const status = document.getElementById("layBayCatalogueStatus");
  const search = document.getElementById("layBaySearch");
  let eligibleProducts = [];

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
    })[character]);
  }

  function money(value) {
    return "K" + Number(value).toLocaleString("en-ZM", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function imageFor(product) {
    const candidates = [];
    if (Array.isArray(product.images)) candidates.push(...product.images);
    else if (typeof product.images === "string") {
      try {
        const parsed = JSON.parse(product.images);
        if (Array.isArray(parsed)) candidates.push(...parsed);
        else candidates.push(product.images);
      } catch (_) { candidates.push(product.images); }
    }
    candidates.push(product.image);
    return candidates.find(value =>
      typeof value === "string" && /^https?:\/\//i.test(value.trim())
    ) || "";
  }

  function priceFor(product) {
    // lay_bay_standard_price is already calculated by the database at +22%.
    const stored = product.lay_bay_price ?? product.lay_bay_standard_price;
    const price = Number(stored);
    const normal = Number(product.price);
    return Number.isFinite(price) && price > normal && normal > 0 ? price : 0;
  }

  function render() {
    const query = String(search?.value || "").trim().toLowerCase();
    const matches = eligibleProducts.filter(product =>
      [product.name, product.category, product.description]
        .filter(Boolean).join(" ").toLowerCase().includes(query)
    );

    if (!matches.length) {
      list.innerHTML = '<p class="lb-empty">No eligible Lay-Bay products match your search.</p>';
      return;
    }

    list.innerHTML = matches.map(product => {
      const image = imageFor(product);
      return `
        <article class="lb-product-card">
          ${image ? `<img src="${escapeHTML(image)}" alt="${escapeHTML(product.name)}" loading="lazy">` : ""}
          <h2>${escapeHTML(product.name || "LBM Product")}</h2>
          <p class="lb-product-price">${money(priceFor(product))}</p>
          <p class="lb-product-stock">${Number(product.stock)} in stock · Lay-Bay price</p>
          <a href="login.html">Sign in to select this product</a>
        </article>
      `;
    }).join("");
  }

  async function start() {
    if (!window.supabase) {
      status.textContent = "The product service could not load. Please refresh the page.";
      return;
    }

    try {
      const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
      const { data, error } = await db.from("products")
        .select("id,name,description,category,price,stock,image,images,lay_bay_price,lay_bay_standard_price,lay_bay_enabled")
        .eq("lay_bay_enabled", true)
        .gt("stock", 0)
        .order("created_at", { ascending: false });

      if (error) throw error;

      eligibleProducts = (data || []).filter(product => priceFor(product) > 0);
      status.textContent = eligibleProducts.length
        ? eligibleProducts.length + " eligible product(s) available."
        : "No products are currently enabled and in stock for Lay-Bay.";
      render();
    } catch (error) {
      console.error("Lay-Bay catalogue error:", error);
      status.textContent = "We could not load Lay-Bay products. Please refresh or contact LBM.";
      list.innerHTML = '<p class="lb-empty">The catalogue is temporarily unavailable.</p>';
    }
  }

  search?.addEventListener("input", render);
  const year = document.getElementById("lbYear");
  if (year) year.textContent = new Date().getFullYear();
  start();
})();