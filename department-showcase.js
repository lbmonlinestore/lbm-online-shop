/* LBM homepage department image rotation.
   Each card keeps its original destination and text. */
(function () {
  "use strict";

  const ROTATION_INTERVAL = 3000;
  const FADE_DURATION = 250;
  const reducedMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const departmentImages = {
    men: [
      "https://images.unsplash.com/photo-1617137968427-85924c800a22?w=900&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=900&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1617127365659-c47fa864d8bc?w=900&auto=format&fit=crop&q=80"
    ],
    women: [
      "https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=900&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1585487000160-6ebcfceb0d03?w=900&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=900&auto=format&fit=crop&q=80"
    ],
    kids: [
      "https://images.unsplash.com/photo-1503919005314-30d93d07d823?w=900&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=900&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1519457431-44ccd64a579b?w=900&auto=format&fit=crop&q=80"
    ],
    footwear: [
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1495555961986-6d4c1ecb7be3?w=900&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=900&auto=format&fit=crop&q=80"
    ]
  };

  function initialise() {
    const cards = Array.from(document.querySelectorAll(".lbm-department-card"));
    if (cards.length < 1 || reducedMotion) return;

    const states = cards.map(function (card) {
      const match = (card.getAttribute("href") || "").match(/[?&]department=([^&]+)/i);
      const key = match ? decodeURIComponent(match[1]).toLowerCase() : "";
      const images = departmentImages[key];
      const image = card.querySelector("img");
      if (!images || !image || images.length < 2) return null;

      image.style.transition = "opacity " + FADE_DURATION + "ms ease";
      image.decoding = "async";
      image.dataset.lbmDepartmentImage = key;
      image.alt = ({
        men: "Men's fashion collection",
        women: "Women's fashion collection",
        kids: "Children's fashion collection",
        footwear: "Shoes and footwear collection"
      })[key] || image.alt;

      return { image: image, images: images, index: 0, busy: false };
    }).filter(Boolean);

    if (!states.length) return;

    function rotate(state) {
      if (state.busy || document.hidden) return;

      const nextIndex = (state.index + 1) % state.images.length;
      const nextUrl = state.images[nextIndex];
      const preload = new Image();
      state.busy = true;

      preload.onload = function () {
        if (document.hidden) {
          state.busy = false;
          return;
        }

        state.image.style.opacity = "0";
        window.setTimeout(function () {
          state.image.onload = function () {
            state.image.style.opacity = "1";
            state.index = nextIndex;
            state.busy = false;
            state.image.onload = null;
            state.image.onerror = null;
          };
          state.image.onerror = function () {
            state.image.style.opacity = "1";
            state.busy = false;
            state.image.onload = null;
            state.image.onerror = null;
          };
          state.image.src = nextUrl;
        }, FADE_DURATION);
      };

      preload.onerror = function () {
        state.busy = false;
      };

      preload.src = nextUrl;
    }

    window.setInterval(function () {
      if (document.hidden) return;
      states.forEach(rotate);
    }, ROTATION_INTERVAL);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialise, { once: true });
  } else {
    initialise();
  }
})();
