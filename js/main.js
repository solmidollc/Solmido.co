// Directory disclosure for the site header.
function setupDropdown(toggle, menu) {
  if (!toggle || !menu) return null;

  function close() {
    menu.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
  }

  function open() {
    menu.classList.add("is-open");
    toggle.setAttribute("aria-expanded", "true");
  }

  toggle.addEventListener("click", function (e) {
    e.stopPropagation();
    if (menu.classList.contains("is-open")) {
      close();
    } else {
      open();
    }
  });

  document.addEventListener("click", function (e) {
    if (
      menu.classList.contains("is-open") &&
      !toggle.contains(e.target) &&
      !menu.contains(e.target)
    ) {
      close();
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menu.classList.contains("is-open")) {
      close();
      toggle.focus();
    }
  });

  menu.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", close);
  });

  return { open: open, close: close };
}

(function () {
  var toggle = document.getElementById("navToggle");
  var nav = document.getElementById("mainNav");

  var navApps = setupDropdown(
    document.getElementById("appsDropdownToggle"),
    document.getElementById("appsDropdownMenu")
  );

  if (!toggle || !nav) return;

  toggle.addEventListener("click", function () {
    var isOpen = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    if (!isOpen && navApps) navApps.close();
  });

  nav.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function () {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      if (navApps) navApps.close();
    });
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("is-open")) {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.focus();
    }
  });
})();

// Scroll-triggered entrance for elements marked `.reveal` (e.g. team cards).
// Kept separate from the nav IIFE above so it still runs on pages without
// a header nav toggle.
(function () {
  var items = document.querySelectorAll(".reveal");
  if (!items.length) return;

  var prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Reduced motion (or no IntersectionObserver support): just show
  // everything immediately rather than gating content behind a scroll.
  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    items.forEach(function (el) {
      el.classList.add("is-visible");
    });
    return;
  }

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
  );

  items.forEach(function (el) {
    observer.observe(el);
  });
})();

(function () {
  const slideshows = Array.from(document.querySelectorAll(".division-slideshow"), function (box) {
    return {
      box,
      slides: Array.from(box.querySelectorAll(".division-slide")),
      controls: box.querySelector(".division-slide-controls"),
      announcement: box.querySelector("[data-slide-title]"),
      index: 0,
    };
  });
  if (!slideshows.length) return;

  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  let step = 0;
  let timer;
  let selected = null;

  function showSlide(slideshow, position, announce = false) {
    const { slides, announcement } = slideshow;
    const index = ((position % slides.length) + slides.length) % slides.length;
    slideshow.index = index;
    slides.forEach(function (slide, slideIndex) {
      const current = slideIndex === index;
      slide.classList.toggle("is-current", current);
      slide.inert = !current;
    });
    announcement.setAttribute("aria-live", announce ? "polite" : "off");
    announcement.textContent = slides[index].querySelector("h3").textContent;
  }

  function selectSlideshow(next) {
    if (selected && selected !== next) showSlide(selected, step);
    selected = next;
  }

  function restartRotation() {
    window.clearInterval(timer);
    if (motionPreference.matches) return;
    timer = window.setInterval(function () {
      if (document.hidden) return;
      step += 1;
      slideshows.forEach(function (slideshow) {
        if (slideshow !== selected && !slideshow.box.contains(document.activeElement)) {
          showSlide(slideshow, step);
        }
      });
    }, 7000);
  }

  function navigateToSlide(hash) {
    if (!hash) return false;
    for (const slideshow of slideshows) {
      const index = slideshow.slides.findIndex(slide => slide.id && "#" + slide.id === hash);
      if (index !== -1) {
        selectSlideshow(slideshow);
        showSlide(slideshow, index, true);
        return true;
      }
    }
    return false;
  }

  slideshows.forEach(function (slideshow) {
    const { box, controls } = slideshow;
    showSlide(slideshow, 0);
    controls.querySelectorAll("[data-step]").forEach(function (arrow) {
      arrow.addEventListener("click", function () {
        selectSlideshow(slideshow);
        showSlide(slideshow, slideshow.index + Number(arrow.dataset.step), true);
      });
    });
    box.addEventListener("focusout", function (event) {
      if (selected !== slideshow && !box.contains(event.relatedTarget)) {
        showSlide(slideshow, step);
      }
    });
    box.classList.add("is-enhanced");
    controls.hidden = false;
  });

  document.addEventListener("click", function (event) {
    const directoryLink = event.target.closest('.nav-dropdown-menu a[href^="#"]');
    if (directoryLink && navigateToSlide(directoryLink.hash)) return;

    const clicked = slideshows.find(({ box }) => box.contains(event.target));
    selectSlideshow(clicked ?? null);
    if (!clicked) {
      slideshows.forEach(slideshow => showSlide(slideshow, step));
      restartRotation();
    }
  });

  window.addEventListener("hashchange", function () {
    navigateToSlide(window.location.hash);
  });
  motionPreference.addEventListener("change", restartRotation);
  navigateToSlide(window.location.hash);
  restartRotation();
})();
