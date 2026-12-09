(function () {
  "use strict";

  const SUPABASE_URL = "https://toovotqrcsulhgdrcsmn.supabase.co";
  const SUPABASE_KEY = "sb_publishable_aNXeSFItUW9hhq2iJ19tug_fvrvoXbg";
  const DEPT_MEDIA_STORAGE_KEY = "lbm_department_only_media_v1";
  const CATEGORIES_CACHE_KEY = "lbm_cached_store_categories_v1";

  const DEFAULT_DEPARTMENTS = [
    {
      name: "Men's Clothing",
      slug: "mens-clothing",
      description: "Clothing and outfits for men"
    },
    {
      name: "Women's Clothing",
      slug: "womens-clothing",
      description: "Dresses, suits and women's fashion"
    },
    {
      name: "Kids' Clothing",
      slug: "kids-clothing",
      description: "Clothing and outfits for children"
    },
    {
      name: "Men's Shoes",
      slug: "mens-shoes",
      description: "Shoes and footwear for men"
    },
    {
      name: "Safety Boots (Steel Toe)",
      slug: "safety-boots-steel-toe",
      description: "Shoes and footwear"
    },
    {
      name: "Accessories",
      slug: "accessories",
      description: "Fashion accessories"
    }
  ];

  if (!window.supabase) return;
  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

  function slug(name) {
    return String(name || "")
      .trim()
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  function safe(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    }[char]));
  }

  function normalizeDeptKey(input) {
    const raw = String(input || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    if (!raw) return "";
    if (raw.includes("safety-boot") || raw.includes("steel-toe")) return "safety-boots-steel-toe";
    if (raw === "accessory" || raw === "accessories" || raw.includes("accessor")) return "accessories";
    if (raw.includes("mens-cloth") || raw === "men-clothing" || raw === "mens") return "mens-clothing";
    if (raw.includes("womens-cloth") || raw === "women-clothing" || raw === "womens") return "womens-clothing";
    if (raw.includes("kids-cloth") || raw === "kid-clothing" || raw.includes("children")) return "kids-clothing";
    if (raw.includes("mens-shoe") || raw === "men-shoes" || raw.includes("footwear-men")) return "mens-shoes";
    return raw;
  }

  function isGenericPlaceholderUrl(url) {
    return /images\.unsplash\.com/i.test(String(url || ""));
  }

  function extractImagesFromProduct(product) {
    if (!product || typeof product !== "object") return [];
    const candidates = [
      product.image_url,
      product.image,
      product.thumbnail_url,
      product.photo_url,
      product.images
    ];
    const urls = [];

    candidates.forEach(entry => {
      if (!entry) return;
      if (Array.isArray(entry)) {
        entry.forEach(item => {
          if (typeof item === "string" && item.trim()) urls.push(item.trim());
          else if (item && typeof item.url === "string" && item.url.trim()) urls.push(item.url.trim());
        });
      } else if (typeof entry === "string") {
        const trimmed = entry.trim();
        if (trimmed.startsWith("[")) {
          try {
            const parsed = JSON.parse(trimmed);
            if (Array.isArray(parsed)) {
              parsed.forEach(u => {
                if (typeof u === "string" && u.trim()) urls.push(u.trim());
              });
              return;
            }
          } catch (_) {}
        }
        if (trimmed) urls.push(trimmed);
      }
    });

    return Array.from(new Set(urls.filter(u => !isGenericPlaceholderUrl(u))));
  }

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {}
  }

  function sanitizeMediaMap(rawMap) {
    const clean = {};
    Object.keys(rawMap || {}).forEach(key => {
      const normKey = normalizeDeptKey(key);
      if (!normKey) return;
      const list = Array.isArray(rawMap[key]) ? rawMap[key] : [];
      clean[normKey] = Array.from(new Set([
        ...(clean[normKey] || []),
        ...list.filter(u => u && !isGenericPlaceholderUrl(u))
      ]));
    });
    return clean;
  }

  function captureExistingDomCardImages() {
    const domMap = {};
    document.querySelectorAll(".category-tiles.lbm-department-grid .lbm-department-card").forEach(card => {
      const key = normalizeDeptKey(card.dataset?.lbmDept || card.querySelector("strong")?.textContent || "");
      const src = (card.querySelector("img")?.getAttribute("src") || "").trim();
      if (key && src && !isGenericPlaceholderUrl(src)) {
        domMap[key] = domMap[key] || [];
        if (!domMap[key].includes(src)) domMap[key].push(src);
      }
    });
    return domMap;
  }

  function renderUI(categories, mediaMap, counts) {
    const list = Array.isArray(categories) && categories.length ? categories : DEFAULT_DEPARTMENTS;
    const domImages = captureExistingDomCardImages();

    const params = new URLSearchParams(location.search);
    const requestedSlug = params.get("category");
    if (requestedSlug) {
      const selected = list.find(item => String(item.slug || slug(item.name)) === requestedSlug);
      if (selected) {
        const heading = document.getElementById("department-title");
        const description = document.getElementById("department-description");
        if (heading) heading.textContent = selected.name;
        if (description) description.textContent = selected.description || "Explore products in this category.";
        document.title = selected.name + " | LBM Online Store";
      }
    }

    const cards = document.querySelector(".category-tiles.lbm-department-grid");
    if (cards) {
      cards.innerHTML = list.map((c, index) => {
        const canonical = normalizeDeptKey(c.slug || slug(c.name) || c.name);
        const deptPhotos = (mediaMap && mediaMap[canonical]) || [];
        const domPhoto = (domImages[canonical] && domImages[canonical][0]) || "";
        const catImg = c.image_url && !isGenericPlaceholderUrl(c.image_url) ? String(c.image_url).trim() : "";
        const primaryImage = deptPhotos[0] || catImg || domPhoto || "";
        const imageTag = primaryImage
          ? '<img src="' + safe(primaryImage) + '" alt="' + safe(c.name) + '" loading="eager" decoding="async" fetchpriority="' + (index < 2 ? "high" : "auto") + '">'
          : "";
        const count = (counts && counts[String(c.name).toLowerCase()]) || 0;
        const paramValue = c.slug || slug(c.name);
        return '<a class="category-tile lbm-department-card" data-lbm-dept="' + safe(canonical) + '" href="department.html?category=' + encodeURIComponent(paramValue) + '">' +
          imageTag +
          '<span>' + String(index + 1).padStart(2, "0") + '</span>' +
          '<strong>' + safe(c.name.toUpperCase()) + '</strong>' +
          '<small>' + safe(c.description || count + " product(s)") + '</small>' +
          '</a>';
      }).join("");
    }

    const departmentMenu = document.querySelector(".department-menu");
    if (departmentMenu) {
      departmentMenu.innerHTML = list.map(c =>
        '<a href="department.html?category=' + encodeURIComponent(c.slug || slug(c.name)) + '">' + safe(c.name) + '</a>'
      ).join("") + '<a href="lay-bay/index.html">LBM Lay-Bay</a>';
    }

    const footer = document.querySelector(".lbm-footer-accordions details");
    if (footer) {
      const container = footer.querySelector("div");
      if (container) {
        container.innerHTML = list.map(c =>
          '<a href="department.html?category=' + encodeURIComponent(c.slug || slug(c.name)) + '">' + safe(c.name) + '</a>'
        ).join("");
      }
    }

    window.dispatchEvent(new Event("lbm:departments-ready"));
  }

  async function load() {
    const domSeedMap = sanitizeMediaMap(captureExistingDomCardImages());
    const cachedCategories = readJson(CATEGORIES_CACHE_KEY, []);
    const cachedMedia = sanitizeMediaMap(readJson(DEPT_MEDIA_STORAGE_KEY, {}));
    const mergedInitialMedia = sanitizeMediaMap({
      ...domSeedMap,
      ...cachedMedia
    });
    const initialCategories = Array.isArray(cachedCategories) && cachedCategories.length
      ? cachedCategories
      : DEFAULT_DEPARTMENTS;

    window.__lbmDeptOnlyImages = mergedInitialMedia;
    renderUI(initialCategories, mergedInitialMedia, {});

    const [{ data: setting, error: settingError }, { data: products, error: productsError }] =
      await Promise.all([
        db.from("site_settings").select("setting_value").eq("setting_key", "store_categories").maybeSingle(),
        db.from("products").select("category, image_url, image, thumbnail_url, photo_url, images")
      ]);

    if (settingError) throw settingError;
    if (productsError) throw productsError;

    let categories = [];
    try {
      categories = JSON.parse(setting?.setting_value || "[]");
    } catch (_) {}
    if (!Array.isArray(categories) || !categories.length) {
      categories = DEFAULT_DEPARTMENTS;
    }

    writeJson(CATEGORIES_CACHE_KEY, categories);

    const counts = {};
    const liveDeptImages = { ...mergedInitialMedia };
    const aliasToCanonical = {};

    categories.forEach(c => {
      const canonical = normalizeDeptKey(c.slug || slug(c.name) || c.name);
      if (!canonical) return;
      liveDeptImages[canonical] = liveDeptImages[canonical] || [];
      aliasToCanonical[canonical] = canonical;
      aliasToCanonical[normalizeDeptKey(c.name)] = canonical;
      aliasToCanonical[normalizeDeptKey(slug(c.name))] = canonical;
      if (c.image_url && !isGenericPlaceholderUrl(c.image_url)) {
        const url = String(c.image_url).trim();
        if (!liveDeptImages[canonical].includes(url)) liveDeptImages[canonical].push(url);
      }
    });

    (products || []).forEach(p => {
      const rawCat = String(p.category || "").trim();
      const lowerCat = rawCat.toLowerCase();
      if (lowerCat) counts[lowerCat] = (counts[lowerCat] || 0) + 1;

      const normCat = normalizeDeptKey(rawCat);
      const targetKey = aliasToCanonical[normCat] || normCat;
      if (!targetKey) return;

      const prodImgs = extractImagesFromProduct(p);
      if (prodImgs.length) {
        liveDeptImages[targetKey] = liveDeptImages[targetKey] || [];
        prodImgs.forEach(url => {
          if (!liveDeptImages[targetKey].includes(url)) {
            liveDeptImages[targetKey].push(url);
          }
        });
      }
    });

    const cleanLiveMap = sanitizeMediaMap(liveDeptImages);

    writeJson(DEPT_MEDIA_STORAGE_KEY, cleanLiveMap);
    window.__lbmDeptOnlyImages = cleanLiveMap;

    renderUI(categories, cleanLiveMap, counts);
  }

  load().catch(error => console.warn("Managed store categories could not be displayed:", error));
})();
