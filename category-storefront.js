(function () {
  "use strict";

  const SUPABASE_URL = "https://toovotqrcsulhgdrcsmn.supabase.co";
  const SUPABASE_KEY = "sb_publishable_aNXeSFItUW9hhq2iJ19tug_fvrvoXbg";
  const CATEGORIES_CACHE_KEY = "lbm_cached_store_categories_v1";

  const DEFAULT_DEPARTMENTS = [
    {
      name: "Men's Clothing",
      slug: "mens-clothing",
      description: "Clothing and outfits for men",
      image_url: "https://images.unsplash.com/photo-1617137968427-85924c800a22?w=800&auto=format&fit=crop"
    },
    {
      name: "Women's Clothing",
      slug: "womens-clothing",
      description: "Dresses, suits and women's fashion",
      image_url: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=800&auto=format&fit=crop"
    },
    {
      name: "Kids' Clothing",
      slug: "kids-clothing",
      description: "Clothing and outfits for children",
      image_url: "https://images.unsplash.com/photo-1503919005314-30d93d07d823?w=800&auto=format&fit=crop"
    },
    {
      name: "Men's Shoes",
      slug: "mens-shoes",
      description: "Shoes and footwear for men",
      image_url: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop"
    },
    {
      name: "Safety Boots (Steel Toe)",
      slug: "safety-boots-steel-toe",
      description: "Shoes and footwear",
      image_url: "https://images.unsplash.com/photo-1608256246200-53e635b5b65f?w=800&auto=format&fit=crop"
    },
    {
      name: "Accessories",
      slug: "accessories",
      description: "Fashion accessories",
      image_url: "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=800&auto=format&fit=crop"
    }
  ];

  const DEFAULT_DEPT_IMAGES = {
    "mens-clothing": [
      "https://images.unsplash.com/photo-1617137968427-85924c800a22?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1593032465175-481ac7f401a0?w=800&auto=format&fit=crop"
    ],
    "womens-clothing": [
      "https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800&auto=format&fit=crop"
    ],
    "kids-clothing": [
      "https://images.unsplash.com/photo-1503919005314-30d93d07d823?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=800&auto=format&fit=crop"
    ],
    "mens-shoes": [
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=800&auto=format&fit=crop"
    ],
    "safety-boots-steel-toe": [
      "https://images.unsplash.com/photo-1608256246200-53e635b5b65f?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1520639888713-7851133b1ed0?w=800&auto=format&fit=crop"
    ],
    "accessories": [
      "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&auto=format&fit=crop"
    ]
  };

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
    return String(input || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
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

    return Array.from(new Set(urls));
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

  function buildMediaMapWithFallbacks(categories, sourceMap) {
    const result = {};
    Object.keys(DEFAULT_DEPT_IMAGES).forEach(key => {
      result[key] = DEFAULT_DEPT_IMAGES[key].slice();
    });

    (categories || []).forEach(c => {
      const canonical = normalizeDeptKey(c.slug || slug(c.name) || c.name);
      if (!canonical) return;
      const list = Array.isArray(result[canonical]) ? result[canonical].slice() : [];
      if (c.image_url && String(c.image_url).trim()) {
        list.unshift(String(c.image_url).trim());
      }
      result[canonical] = Array.from(new Set(list));
    });

    Object.keys(sourceMap || {}).forEach(key => {
      const normKey = normalizeDeptKey(key);
      if (!normKey) return;
      const incoming = Array.isArray(sourceMap[key]) ? sourceMap[key].filter(Boolean) : [];
      if (incoming.length) {
        const existing = Array.isArray(result[normKey]) ? result[normKey] : [];
        result[normKey] = Array.from(new Set([...incoming, ...existing]));
      }
    });

    return result;
  }

  function renderUI(categories, mediaMap, counts) {
    const list = Array.isArray(categories) && categories.length ? categories : DEFAULT_DEPARTMENTS;

    const params = new URLSearchParams(location.search);
    const requestedSlug = params.get("category");
    if (requestedSlug) {
      const selected = list.find(item =>
        normalizeDeptKey(item.slug || slug(item.name)) === normalizeDeptKey(requestedSlug)
      );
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
        const deptPhotos = (mediaMap && mediaMap[canonical]) || DEFAULT_DEPT_IMAGES[canonical] || [];
        const primaryImage = (c.image_url && String(c.image_url).trim()) || deptPhotos[0] || "";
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
    const cachedCategories = readJson(CATEGORIES_CACHE_KEY, []);
    const initialCategories = Array.isArray(cachedCategories) && cachedCategories.length
      ? cachedCategories
      : DEFAULT_DEPARTMENTS;
    // Ignore legacy browser media caches; they may contain cross-department images.
    const initialMedia = buildMediaMapWithFallbacks(initialCategories, {});

    window.__lbmDeptOnlyImages = initialMedia;
    renderUI(initialCategories, initialMedia, {});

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
    const liveDeptImages = {};
    const aliasToCanonical = {};

    categories.forEach(c => {
      const canonical = normalizeDeptKey(c.slug || slug(c.name) || c.name);
      if (!canonical) return;
      liveDeptImages[canonical] = liveDeptImages[canonical] || [];
      aliasToCanonical[canonical] = canonical;
      aliasToCanonical[normalizeDeptKey(c.name)] = canonical;
      aliasToCanonical[normalizeDeptKey(slug(c.name))] = canonical;
      // Product records may use the shorter legacy label "Safety Boots".
      if (canonical === "safety-boots-steel-toe") {
        ["safety-boots", "safety-boot", "steel-toe-boots", "safety-boots-steeltoe"]
          .forEach(alias => { aliasToCanonical[normalizeDeptKey(alias)] = canonical; });
      }
      if (c.image_url && String(c.image_url).trim()) {
        liveDeptImages[canonical].push(String(c.image_url).trim());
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

    const finalMediaMap = buildMediaMapWithFallbacks(categories, liveDeptImages);

    // Rebuilt from the current category image and products assigned to that category.
    // Intentionally not persisted, so stale associations cannot return.
    window.__lbmDeptOnlyImages = finalMediaMap;

    renderUI(categories, finalMediaMap, counts);
  }

  load().catch(error => console.warn("Managed store categories could not be displayed:", error));
})();
