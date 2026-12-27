/* =========================================================
   MAIN.JS — уся інтерактивність сайту
   ---------------------------------------------------------
   1. Шапка: світлий фон після прокрутки
   2. Мобільне меню: відкрити / закрити
   3. Поточний рік у футері
   4. Перемикач теми: світла / темна
   5. Анімації появи при прокрутці (.reveal)
   6. Панель бронювання в hero
   7. Номери й відгуки: гортання стрілками й перетягуванням
   8. Відпочинок: перемикання фото
   9. Паралакс фото (data-parallax)
   10. Відео-«гіфки»: пауза, якщо вимкнені анімації
   11. Вікно номера: фото, опис, бронювання з датами
   ========================================================= */

// Позначка, що JS працює — тоді CSS ховає .reveal до появи
document.documentElement.classList.add("js");

// Чи просив користувач менше анімацій (налаштування системи)
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

document.addEventListener("DOMContentLoaded", () => {

  /* ---------- 1. ШАПКА ПІСЛЯ ПРОКРУТКИ ---------- */
  const header = document.getElementById("header");

  const updateHeader = () => {
    // Після 40px прокрутки додаємо клас .is-scrolled (див. css/header.css)
    header.classList.toggle("is-scrolled", window.scrollY > 40);
  };

  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });


  /* ---------- 2. МОБІЛЬНЕ МЕНЮ ---------- */
  const menu = document.getElementById("menu");
  const openBtn = document.querySelector(".menu-toggle");
  const closeBtn = document.querySelector(".menu__close");

  const openMenu = () => {
    menu.classList.add("is-open");
    menu.setAttribute("aria-hidden", "false");
    openBtn.setAttribute("aria-expanded", "true");
    document.body.classList.add("is-locked"); // блокуємо прокрутку сторінки
    closeBtn.focus();
  };

  const closeMenu = () => {
    menu.classList.remove("is-open");
    menu.setAttribute("aria-hidden", "true");
    openBtn.setAttribute("aria-expanded", "false");
    document.body.classList.remove("is-locked");
  };

  openBtn.addEventListener("click", openMenu);
  closeBtn.addEventListener("click", closeMenu);

  // Закриваємо меню після кліку на будь-яке посилання в ньому
  menu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  // Закриваємо меню клавішею Esc
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.classList.contains("is-open")) {
      closeMenu();
      openBtn.focus();
    }
  });


  /* ---------- 3. РІК У ФУТЕРІ ---------- */
  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();


  /* ---------- 4. ПЕРЕМИКАЧ ТЕМИ ----------
     Початкову тему ставить маленький скрипт у <head> index.html.
     Вибір користувача зберігається в localStorage ("theme"),
     тож при наступному візиті сайт відкриється в тій самій темі.
     Якщо користувач нічого не обирав — береться тема системи. */
  const root = document.documentElement;
  const themeBtn = document.querySelector(".theme-toggle");

  const isDark = () => root.getAttribute("data-theme") === "dark";

  // Оновлюємо підпис кнопки для екранних читачів
  const syncThemeButton = () => {
    themeBtn.setAttribute("aria-pressed", String(isDark()));
    // Підписи беруться з data-атрибутів кнопки — так вони
    // правильні й для української, і для англійської сторінки
    themeBtn.setAttribute(
      "aria-label",
      isDark() ? themeBtn.dataset.labelLight : themeBtn.dataset.labelDark
    );
  };

  const setTheme = (theme) => {
    if (theme === "dark") {
      root.setAttribute("data-theme", "dark");
    } else {
      root.removeAttribute("data-theme");
    }
    try { localStorage.setItem("theme", theme); } catch (e) { /* приватний режим */ }
    syncThemeButton();
  };

  if (themeBtn) {
    syncThemeButton();
    themeBtn.addEventListener("click", () => {
      setTheme(isDark() ? "light" : "dark");
    });
  }


  /* ---------- 5. АНІМАЦІЇ ПОЯВИ ----------
     Коли елемент з класом .reveal потрапляє в екран,
     йому додається .is-visible (стилі — components.css).
     Сусідні елементи з'являються з невеликою затримкою «драбинкою». */
  const revealItems = document.querySelectorAll(".reveal");

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach((el) => el.classList.add("is-visible"));
  } else {
    // Затримка для елементів-сусідів: 0, 0.1, 0.2 с ...
    revealItems.forEach((el) => {
      const siblings = [...el.parentElement.children].filter((c) => c.classList.contains("reveal"));
      const index = siblings.indexOf(el);
      if (index > 0) el.style.setProperty("--delay", `${Math.min(index, 5) * 0.1}s`);
    });

    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target); // анімуємо лише раз
        }
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });

    revealItems.forEach((el) => revealObserver.observe(el));
  }


  /* ---------- 6. ПАНЕЛЬ БРОНЮВАННЯ ----------
     Дати рахуємо за МІСЦЕВИМ часом (toISOString дає UTC — після півночі
     в Києві це ще «вчора», і можна було обрати минулу дату).
     Одразу ставимо «сьогодні — завтра»: так календар на телефоні відкривається
     з потрібного дня. Після вибору заїзду виїзд стає наступним днем. */
  const localISO = (d) => {
    const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return z.toISOString().split("T")[0];
  };
  const addDays = (iso, n) => {
    const [y, m, d] = iso.split("-").map(Number);
    return localISO(new Date(y, m - 1, d + n));
  };

  // Пара полів «заїзд — виїзд»: використовується і тут, і у вікні номера (пункт 11)
  const linkDates = (inDate, outDate) => {
    const today = localISO(new Date());
    inDate.min = today;
    if (!inDate.value || inDate.value < today) inDate.value = today;
    outDate.min = addDays(inDate.value, 1);
    if (!outDate.value || outDate.value <= inDate.value) outDate.value = addDays(inDate.value, 1);

    inDate.addEventListener("change", () => {
      if (!inDate.value || inDate.value < today) inDate.value = today; // минулу дату не приймаємо
      outDate.min = addDays(inDate.value, 1);
      if (!outDate.value || outDate.value <= inDate.value) outDate.value = addDays(inDate.value, 1);
    });
    outDate.addEventListener("change", () => {
      if (!outDate.value || outDate.value <= inDate.value) outDate.value = addDays(inDate.value, 1);
    });
  };

  const checkin = document.querySelector('.booking-bar input[name="checkin"]');
  const checkout = document.querySelector('.booking-bar input[name="checkout"]');
  if (checkin && checkout) linkDates(checkin, checkout);


  /* ---------- 7. СТРІЧКИ НОМЕРІВ І ВІДГУКІВ: СТРІЛКИ + ПЕРЕТЯГУВАННЯ ----------
     Одна функція для обох стрічок. name = "rooms" або "reviews":
     у HTML це атрибути data-<name>-track, data-<name>-prev, data-<name>-next. */
  const initTrack = (name, cardSelector, withButtons = true) => {
    const track = document.querySelector(`[data-${name}-track]`);
    if (!track) return;

    // Крок гортання = ширина однієї картки + проміжок
    const step = () => {
      const card = track.querySelector(cardSelector);
      return card ? card.offsetWidth + parseFloat(getComputedStyle(track).gap || 0) : 400;
    };

    if (withButtons) {
      document.querySelector(`[data-${name}-prev]`)?.addEventListener("click", () => {
        track.scrollBy({ left: -step(), behavior: "smooth" });
      });
      document.querySelector(`[data-${name}-next]`)?.addEventListener("click", () => {
        track.scrollBy({ left: step(), behavior: "smooth" });
      });
    }

    // Перетягування мишею (на телефоні працює звичайний свайп)
    let isDown = false;
    let startX = 0;
    let startScroll = 0;

    track.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse") return;
      track.dataset.dragged = ""; // скидаємо: це поки звичайний клік
      isDown = true;
      startX = e.clientX;
      startScroll = track.scrollLeft;
      track.classList.add("is-dragging");
    });

    window.addEventListener("pointermove", (e) => {
      if (!isDown) return;
      if (Math.abs(e.clientX - startX) > 6) track.dataset.dragged = "1"; // це перетягування, не клік
      track.scrollLeft = startScroll - (e.clientX - startX);
    });

    window.addEventListener("pointerup", () => {
      if (!isDown) return;
      isDown = false;
      track.classList.remove("is-dragging");
    });
  };

  initTrack("rooms", ".room");
  // У відгуках стрілки керує карусель нижче (з переходом з останнього на перший)
  initTrack("reviews", ".review", false);


  /* ---------- 7б. КАРУСЕЛЬ ВІДГУКІВ ----------
     Один слайд на екран. Сама гортає кожні 7 секунд, але зупиняється,
     коли гість наводить мишу, торкається, гортає сам або блок не на екрані.
     При prefers-reduced-motion — без автогортання. */
  const reviewsTrack = document.querySelector("[data-reviews-track]");

  if (reviewsTrack) {
    const slides = [...reviewsTrack.querySelectorAll(".review")];
    let index = 0;

    const goTo = (i) => {
      const wrap = i < 0 || i >= slides.length; // з останнього — на перший і навпаки
      index = (i + slides.length) % slides.length;
      // Сусідній слайд — плавно; перехід через усю стрічку — миттєво,
      // щоб фото не «перемотувались» (картка все одно з'являється плавно)
      reviewsTrack.scrollTo({
        left: slides[index].offsetLeft - slides[0].offsetLeft,
        behavior: wrap ? "instant" : "smooth",
      });
    };

    const countBox = document.querySelector("[data-reviews-count]");

    // Який слайд зараз видно: поява картки й лічильник «3 / 20»
    const markActive = () => {
      index = Math.round(reviewsTrack.scrollLeft / reviewsTrack.clientWidth);
      slides.forEach((s, i) => s.classList.toggle("is-active", i === index));
      if (countBox) countBox.textContent = `${index + 1} / ${slides.length}`;
    };
    let scrollTimer;
    reviewsTrack.addEventListener("scroll", () => {
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(markActive, 80);
    });
    markActive();

    // Стрілки: угорі (комп'ютер) і під слайдом (телефон)
    document.querySelectorAll("[data-reviews-prev]").forEach((b) => b.addEventListener("click", () => goTo(index - 1)));
    document.querySelectorAll("[data-reviews-next]").forEach((b) => b.addEventListener("click", () => goTo(index + 1)));

    // Свайп на телефоні: на телефоні стрічка не гортається сама (overflow-x: hidden,
    // touch-action: pan-y — щоб вертикальний скрол сторінки працював вільно),
    // тому чіткий рух пальцем вбік перемикає слайд тут
    let touchX = 0;
    let touchY = 0;
    reviewsTrack.addEventListener("touchstart", (e) => {
      touchX = e.touches[0].clientX;
      touchY = e.touches[0].clientY;
    }, { passive: true });
    reviewsTrack.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - touchX;
      const dy = e.changedTouches[0].clientY - touchY;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) goTo(index + (dx < 0 ? 1 : -1));
    }, { passive: true });

    // Стрілки клавіатури, коли стрічка у фокусі
    reviewsTrack.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); goTo(index + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); goTo(index - 1); }
    });

    // Автогортання
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let paused = false;
    let visible = false;
    const section = reviewsTrack.closest(".reviews");

    ["pointerenter", "focusin", "touchstart"].forEach((ev) =>
      section.addEventListener(ev, () => { paused = true; }, { passive: true }));
    ["pointerleave", "focusout"].forEach((ev) =>
      section.addEventListener(ev, () => { paused = false; }));

    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { threshold: 0.4 })
      .observe(reviewsTrack);

    if (!reduceMotion) {
      setInterval(() => {
        if (!paused && visible && !document.hidden) goTo(index + 1);
      }, 7000);
    }
  }


  /* ---------- 8. ВІДПОЧИНОК: ПЕРЕМИКАННЯ ФОТО ----------
     Клік (або Enter) на пункт списку показує
     відповідне фото: data-exp="1" ↔ data-exp-image="1". */
  const expItems = document.querySelectorAll("[data-exp]");
  const expImages = document.querySelectorAll("[data-exp-image]");

  /* На телефоні (до 900px) блок з фото переїжджає ВСЕРЕДИНУ
     обраного пункту — фото з'являється одразу під його назвою.
     На комп'ютері фото повертається на своє місце поруч зі списком. */
  const expMedia = document.querySelector(".experiences__media");
  const expMediaHome = expMedia?.parentElement;    // де фото стоїть на комп'ютері
  const expMediaNext = expMedia?.nextElementSibling;
  const mobileQuery = window.matchMedia("(max-width: 900px)");

  const placeExpMedia = () => {
    if (!expMedia) return;
    const active = document.querySelector("[data-exp].is-active");

    if (mobileQuery.matches && active) {
      if (expMedia.parentElement === active) return;
      // Запам'ятовуємо положення пункту, щоб сторінка не «стрибнула»,
      // коли фото зникає з пункту вище
      const before = active.getBoundingClientRect().top;
      active.appendChild(expMedia);
      const after = active.getBoundingClientRect().top;
      // behavior "instant": інакше спрацьовує плавна прокрутка сайту
      // і пункт ще секунду «пливе» по екрану
      if (after !== before) window.scrollBy({ top: after - before, behavior: "instant" });
    } else if (!mobileQuery.matches && expMedia.parentElement !== expMediaHome) {
      expMediaHome.insertBefore(expMedia, expMediaNext);
    }
  };

  const showExperience = (id) => {
    expItems.forEach((item) => item.classList.toggle("is-active", item.dataset.exp === id));
    expImages.forEach((img) => img.classList.toggle("is-active", img.dataset.expImage === id));
    placeExpMedia();
  };

  placeExpMedia();
  mobileQuery.addEventListener("change", placeExpMedia);

  expItems.forEach((item) => {
    // Пункт перемикається лише по кліку (на комп'ютері й телефоні),
    // наведення миші нічого не змінює — так попросив власник.
    item.addEventListener("click", () => showExperience(item.dataset.exp));
    item.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        showExperience(item.dataset.exp);
      }
    });
  });


  /* ---------- 10. ВІДЕО-«ГІФКИ» ----------
     Короткі відео (autoplay muted loop) грають як гіфки.
     Якщо в системі вимкнені анімації — ставимо їх на паузу. */
  if (reduceMotion) {
    document.querySelectorAll("video[autoplay]").forEach((v) => {
      v.removeAttribute("autoplay");
      v.pause();
    });
  }


  /* ---------- 9. ПАРАЛАКС ----------
     Фото з атрибутом data-parallax рухається повільніше
     за сторінку — виникає відчуття глибини. */
  const parallaxItems = document.querySelectorAll("[data-parallax]");

  if (parallaxItems.length && !reduceMotion) {
    let ticking = false;

    const updateParallax = () => {
      parallaxItems.forEach((img) => {
        const rect = img.parentElement.getBoundingClientRect();
        // -1 (блок унизу екрана) … 1 (блок угорі)
        const progress = (window.innerHeight / 2 - (rect.top + rect.height / 2)) / window.innerHeight;
        img.style.transform = `translateY(${progress * 10}%)`;
      });
      ticking = false;
    };

    window.addEventListener("scroll", () => {
      if (!ticking) {
        requestAnimationFrame(updateParallax);
        ticking = true;
      }
    }, { passive: true });

    updateParallax();
  }

  /* ---------- 11. ВІКНО НОМЕРА ----------
     Клік (або Enter) на картці номера відкриває <dialog> з галереєю, описом,
     зручностями й бронюванням. Дані беруться з самої картки:
       data-room   — папка з фото в images/rooms/
       data-photos — скільки фото в папці (1.jpg … N.jpg)
       .room__details — прихований блок зі зручностями й підказкою.
     Адреса сторінки отримує #room-назва, тож посиланням на номер можна поділитися.
     Кнопка «Забронювати» відкриває OtelMS лише з обраними датами (checkin, checkout),
     без прив'язки до номера: гість обирає номер у списку вільних на сторінці OtelMS. */
  const modal = document.querySelector("[data-room-modal]");
  const roomCards = document.querySelectorAll(".room[data-room]");

  if (modal && roomCards.length) {
    const BOOKING_URL = "https://booking-online-24.otelms.com/hotel/J5f6pn1U";
    const slidesBox = modal.querySelector("[data-room-slides]");
    const countBox = modal.querySelector("[data-room-count]");
    const bookForm = modal.querySelector("[data-room-book]");
    const inDate = bookForm.querySelector('input[name="checkin"]');
    const outDate = bookForm.querySelector('input[name="checkout"]');
    const imgBase = document.documentElement.lang === "en" ? "../images/rooms/" : "./images/rooms/";
    let lastFocus = null;
    let openedByKeyboard = false; // відкрили клавішею Enter — тоді після закриття лишаємо рамку фокусу

    // Дати: та сама логіка, що й у панелі бронювання (пункт 6)
    linkDates(inDate, outDate);

    // Лічильник фото «1 / 4»
    const updateCount = () => {
      const total = slidesBox.children.length;
      const i = Math.round(slidesBox.scrollLeft / (slidesBox.clientWidth || 1)) + 1;
      countBox.textContent = `${Math.min(i, total)} / ${total}`;
    };
    slidesBox.addEventListener("scroll", () => requestAnimationFrame(updateCount), { passive: true });

    const goPhoto = (dir) => {
      const w = slidesBox.clientWidth;
      const total = slidesBox.children.length;
      let i = Math.round(slidesBox.scrollLeft / w) + dir;
      if (i < 0) i = total - 1;      // з першого — на останнє
      if (i >= total) i = 0;          // з останнього — на перше
      slidesBox.scrollTo({ left: i * w, behavior: Math.abs(dir) === 1 && i !== 0 && i !== total - 1 ? "smooth" : "instant" });
    };
    modal.querySelector("[data-room-photo-prev]").addEventListener("click", () => goPhoto(-1));
    modal.querySelector("[data-room-photo-next]").addEventListener("click", () => goPhoto(1));

    // Посилання на відкритий номер: …/index.html#room-duplex (у англійській версії — …/en/…)
    const shareBtn = modal.querySelector("[data-room-share]");
    const shareText = modal.querySelector("[data-room-share-text]");
    const shareLabel = shareText?.textContent;
    let currentSlug = "";
    const roomUrl = () => `${location.origin}${location.pathname}#room-${currentSlug}`;

    const showCopied = () => {
      shareBtn.classList.add("is-done");
      shareText.textContent = shareBtn.dataset.done;
      setTimeout(() => {
        shareBtn.classList.remove("is-done");
        shareText.textContent = shareLabel;
      }, 2200);
    };

    shareBtn?.addEventListener("click", async () => {
      const url = roomUrl();
      // Телефон: системне меню «Поділитися» (Viber, Telegram, Instagram…)
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
        try {
          await navigator.share({ title: modal.querySelector("[data-room-title]").textContent, url });
          return;
        } catch (err) {
          if (err.name === "AbortError") return; // гість сам закрив меню
        }
      }
      // Комп'ютер: копіюємо в буфер обміну
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        // Запасний варіант для старих браузерів
        const tmp = document.createElement("input");
        tmp.value = url;
        modal.appendChild(tmp);
        tmp.select();
        document.execCommand("copy");
        tmp.remove();
      }
      showCopied();
    });

    const openRoom = (card, updateHash = true) => {
      const slug = card.dataset.room;
      currentSlug = slug;
      const photos = parseInt(card.dataset.photos ?? "1", 10);
      const title = card.querySelector("h3").textContent;
      const alt = card.querySelector(".room__media img")?.getAttribute("alt") || title;

      // Галерея
      slidesBox.innerHTML = "";
      for (let n = 1; n <= photos; n++) {
        const img = document.createElement("img");
        img.src = `${imgBase}${slug}/${n}.jpg`;
        img.alt = n === 1 ? alt : "";
        img.loading = n === 1 ? "eager" : "lazy";
        // Старі маленькі фото (≈770 px) не розтягуємо на весь блок — показуємо повністю,
        // щоб не були розмиті. Нові великі фото заповнюють блок (CSS: object-fit: cover).
        img.addEventListener("load", () => {
          if (Math.max(img.naturalWidth, img.naturalHeight) < 1200) img.classList.add("is-small");
        });
        slidesBox.appendChild(img);
      }
      // Фото ще немає (data-photos="0") — показуємо ту саму заглушку, що й на картці
      if (photos === 0) {
        const ph = card.querySelector(".room__placeholder");
        if (ph) slidesBox.appendChild(ph.cloneNode(true));
      }
      slidesBox.scrollLeft = 0;
      modal.querySelector(".room-modal__gallery-nav").hidden = photos < 2;

      // Текст
      modal.querySelector("[data-room-title]").textContent = title;
      modal.querySelector("[data-room-desc]").textContent = card.querySelector(".room__desc")?.textContent || "";
      modal.querySelector("[data-room-price]").textContent = card.querySelector(".room__price")?.textContent || "";
      const details = card.querySelector(".room__details");
      const box = modal.querySelector("[data-room-details]");
      box.innerHTML = "";
      if (details) {
        details.querySelectorAll("ul").forEach((ul) => box.appendChild(ul.cloneNode(true)));
      }

      lastFocus = document.activeElement;
      document.documentElement.classList.add("has-modal");
      modal.showModal();
      modal.querySelector(".room-modal__info").scrollTop = 0;
      updateCount();
      if (updateHash) history.replaceState(null, "", `#room-${slug}`);
    };

    const closeRoom = () => modal.close();
    modal.addEventListener("close", () => {
      document.documentElement.classList.remove("has-modal");
      if (location.hash.startsWith("#room-")) history.replaceState(null, "", location.pathname + location.search);
      // Відкривали мишею чи пальцем — прибираємо фокус з картки, щоб не було рамки.
      // Відкривали з клавіатури — повертаємо фокус на картку (рамка потрібна для навігації Tab).
      if (openedByKeyboard) lastFocus?.focus?.();
      else lastFocus?.blur?.();
    });
    modal.querySelector("[data-room-close]").addEventListener("click", closeRoom);
    // Клік по затемненню навколо вікна — закрити
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeRoom();
    });
    modal.addEventListener("keydown", (e) => {
      if (e.target.tagName === "INPUT") return;
      if (e.key === "ArrowRight") goPhoto(1);
      if (e.key === "ArrowLeft") goPhoto(-1);
    });

    roomCards.forEach((card) => {
      card.addEventListener("click", () => {
        if (card.closest("[data-rooms-track]")?.dataset.dragged === "1") return; // це було перетягування
        openedByKeyboard = false;
        openRoom(card);
      });
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openedByKeyboard = true;
          openRoom(card);
        }
      });
    });

    // Бронювання: відкриваємо OtelMS з датами (якщо їх обрано)
    bookForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const params = new URLSearchParams();
      if (inDate.value) params.set("checkin", inDate.value);
      if (outDate.value) params.set("checkout", outDate.value);
      const q = params.toString();
      window.open(q ? `${BOOKING_URL}?${q}` : BOOKING_URL, "_blank", "noopener");
    });

    // Посилання виду …#room-duplex одразу відкриває потрібний номер
    const fromHash = () => {
      const m = location.hash.match(/^#room-([a-z-]+)$/);
      const card = m && document.querySelector(`.room[data-room="${m[1]}"]`);
      if (card && !modal.open) {
        openedByKeyboard = false;
        // Під вікном сторінка вже стоїть на цьому номері — після закриття гість бачить його картку
        card.scrollIntoView({ block: "center", inline: "center" });
        openRoom(card, false);
      }
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
  }

});
