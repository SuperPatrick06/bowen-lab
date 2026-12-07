/* ═══════════════════════════════════════════════════════
   BOWEN LAB · Interactions
   开场动画 · 滚动渐显 · 滚动叙事 · 吸顶导航 · 跑马灯辅助
   ═══════════════════════════════════════════════════════ */
(function () {
  "use strict";

  var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ── 1. 开场动画 Loader ───────────────────────────── */
  var loader = document.getElementById("loader");
  var MIN_LOADER = 1700; // 最短展示时长，保证动画完整
  var startTime = Date.now();

  function hideLoader() {
    var elapsed = Date.now() - startTime;
    var wait = Math.max(0, MIN_LOADER - elapsed);
    setTimeout(function () {
      if (loader) loader.classList.add("is-done");
      document.body.classList.add("is-loaded");
    }, prefersReduced ? 0 : wait);
  }
  if (document.readyState === "complete") hideLoader();
  else window.addEventListener("load", hideLoader);
  // 兜底：极端情况下 4s 后强制关闭
  setTimeout(hideLoader, 4000);

  /* ── 2. 滚动渐显 Reveal ───────────────────────────── */
  var revealEls = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window && !prefersReduced) {
    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -8% 0px" }
    );
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ── 3. 吸顶导航 + 滚动进度（缓存布局，滚动时零重排） ── */
  var header = document.getElementById("siteHeader");
  var progressBar = document.getElementById("scrollProgress");
  var sections = Array.prototype.slice.call(document.querySelectorAll("main section[id]"));
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav-list .nav-link"));
  var navHrefs = navLinks.map(function (l) { return l.getAttribute("href") || ""; });

  var sectionTops = [];
  var maxScroll = 1;
  var lastActive = null;
  var lastScrolled = null;
  var lastProgress = -1;
  var ticking = false;
  var measureTimer = null;

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;

    var scrolled = y > 24;
    if (header && scrolled !== lastScrolled) {
      lastScrolled = scrolled;
      header.classList.toggle("scrolled", scrolled);
    }

    if (progressBar) {
      var p = Math.min(1, y / maxScroll);
      if (Math.abs(p - lastProgress) > 0.001) {
        lastProgress = p;
        progressBar.style.transform = "scaleX(" + p.toFixed(4) + ")";
      }
    }

    var current = "";
    for (var i = 0; i < sectionTops.length; i++) {
      if (sectionTops[i] - 160 <= y) current = sections[i].id;
    }
    if (current !== lastActive) {
      lastActive = current;
      for (var j = 0; j < navLinks.length; j++) {
        navLinks[j].classList.toggle("is-active", navHrefs[j] === "#" + current);
      }
    }

    ticking = false;
  }

  function requestScrollUpdate() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(onScroll);
    }
  }

  // 仅在布局变化（加载/改尺寸/字体就绪）时测量一次，滚动过程中只写不读
  function measure() {
    var y = window.scrollY || window.pageYOffset;
    maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    sectionTops = sections.map(function (sec) {
      return sec.getBoundingClientRect().top + y;
    });
    lastProgress = -1;
    requestScrollUpdate();
  }

  window.addEventListener("scroll", requestScrollUpdate, { passive: true });
  window.addEventListener("resize", function () {
    if (measureTimer) clearTimeout(measureTimer);
    measureTimer = setTimeout(measure, 150);
  });
  window.addEventListener("load", measure);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(measure);
  }

  /* ── 4. 数字滚动 Counters ────────────────────────── */
  var counters = document.querySelectorAll("[data-count]");
  function animateCounter(el) {
    var target = parseInt(el.getAttribute("data-count"), 10) || 0;
    if (prefersReduced) { el.textContent = target; return; }
    var dur = 1300;
    var t0 = null;
    function tick(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased);
      if (p < 1) window.requestAnimationFrame(tick);
    }
    window.requestAnimationFrame(tick);
  }

  if ("IntersectionObserver" in window) {
    var counterObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            counterObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.5 }
    );
    counters.forEach(function (el) { counterObserver.observe(el); });
  } else {
    counters.forEach(function (el) {
      el.textContent = el.getAttribute("data-count");
    });
  }

  /* ── 8. 移动端菜单 + 移动端下拉 ──────────────────── */
  var navToggle = document.getElementById("navToggle");
  var mainNav = document.getElementById("mainNav");

  if (navToggle && mainNav) {
    navToggle.addEventListener("click", function () {
      var open = mainNav.classList.toggle("is-open");
      navToggle.classList.toggle("is-open", open);
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
      navToggle.setAttribute("aria-label", open ? "关闭菜单" : "打开菜单");
    });

    // 移动端：点击父级菜单展开子菜单，而不是跳转
    document.querySelectorAll(".has-dropdown > .nav-link").forEach(function (link) {
      link.addEventListener("click", function (e) {
        if (window.innerWidth <= 860) {
          e.preventDefault();
          link.parentElement.classList.toggle("is-open");
        }
      });
    });

    // 点击菜单项后收起
    mainNav.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        if (window.innerWidth <= 860 && !a.parentElement.classList.contains("has-dropdown")) {
          mainNav.classList.remove("is-open");
          navToggle.classList.remove("is-open");
          navToggle.setAttribute("aria-expanded", "false");
        }
      });
    });
  }

  /* ── 9. 页脚年份 ─────────────────────────────────── */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ── 10. 锚点平滑滚动（带吸顶偏移） ───────────────── */
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener("click", function (e) {
      var id = anchor.getAttribute("href");
      if (!id || id === "#" || id.length < 2) return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      var offset = (header ? header.offsetHeight : 76) + 12;
      var top = target.getBoundingClientRect().top + window.pageYOffset - offset;
      window.scrollTo({ top: Math.max(0, top), behavior: prefersReduced ? "auto" : "smooth" });
    });
  });

  /* ── 10. 鼠标光效（仅桌面精细指针，rAF 合成层移动） ── */
  var glowEl = document.getElementById("cursorGlow");
  var ringEl = document.getElementById("cursorRing");
  var dotEl = document.getElementById("cursorDot");
  var finePointer = window.matchMedia("(pointer: fine)").matches;

  if (glowEl && ringEl && finePointer && !prefersReduced) {
    var gx = 0, gy = 0, rx = 0, ry = 0, tx = 0, ty = 0, glowRaf = null, started = false;

    function follow() {
      gx += (tx - gx) * 0.14;
      gy += (ty - gy) * 0.14;
      rx += (tx - rx) * 0.34;
      ry += (ty - ry) * 0.34;
      glowEl.style.transform = "translate3d(" + gx.toFixed(1) + "px," + gy.toFixed(1) + "px,0)";
      ringEl.style.transform = "translate3d(" + rx.toFixed(1) + "px," + ry.toFixed(1) + "px,0)";
      if (dotEl) dotEl.style.transform = "translate3d(" + tx + "px," + ty + "px,0)";
      if (
        Math.abs(tx - gx) > 0.6 || Math.abs(ty - gy) > 0.6 ||
        Math.abs(tx - rx) > 0.4 || Math.abs(ty - ry) > 0.4
      ) {
        glowRaf = window.requestAnimationFrame(follow);
      } else {
        glowRaf = null;
      }
    }

    window.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") return;
      tx = e.clientX;
      ty = e.clientY;
      if (!started) {
        started = true;
        gx = rx = tx;
        gy = ry = ty;
        document.body.classList.add("has-cursor");
        follow();
        return;
      }
      if (!glowRaf) glowRaf = window.requestAnimationFrame(follow);
    }, { passive: true });

    document.addEventListener("pointerover", function (e) {
      var hit = e.target && e.target.closest && e.target.closest("a, button, .nav-link");
      if (hit) ringEl.classList.add("is-hover");
    }, { passive: true });

    document.addEventListener("pointerout", function (e) {
      var hit = e.target && e.target.closest && e.target.closest("a, button, .nav-link");
      if (hit) ringEl.classList.remove("is-hover");
    }, { passive: true });

    document.addEventListener("mouseleave", function () {
      document.body.classList.remove("has-cursor");
    });
    document.addEventListener("mouseenter", function () {
      if (started) document.body.classList.add("has-cursor");
    });
  }

  /* ── 11. 项目快速预览弹层 ─────────────────────────── */
  var modal = document.getElementById("projectModal");

  if (modal) {
    var projectData = {
      rollcall: {
        title: "RollCall",
        badge: "MIT",
        venue: "Attendance & Hours Tracking",
        sub: "通用考勤与出勤时长管理系统",
        img: "assets/proj-rollcall-1.jpg",
        points: [
          "围绕「出勤时长」组织数据：逐人登记活动时长，自动累计与排行，结合月度计划计算出勤率。",
          "考核成绩、违规扣时、CSV 报表与邮件月报一体贯通——一个系统管完所有考勤事务。",
          "自托管部署、数据完全自持，内网环境也能跑；桌面 / 平板 / 手机全端自适应。"
        ],
        features: ["出勤签到", "时长排行", "考核成绩", "违规扣时", "出勤分析", "操作日志", "成员管理", "邮件月报"],
        tech: ["React + Vite", "FastAPI", "SQLite", "一键启动脚本", "MIT License"],
        link: "https://github.com/SuperPatrick06/RollCall"
      },
      bridge: {
        title: "Campus-agent-bridge",
        badge: "MIT",
        venue: "Local Agent Proxy",
        sub: "把只有 chat 能力的 AI 网关，变成真正的 agent",
        img: "assets/proj-bridge-1.jpg",
        points: [
          "跑在 Codex 与校园/企业 API 网关之间的本地代理：转发前清洗协议、返回时改写方言。",
          "网关零改动 · 无云端中转 · 零 npm 依赖；key 只存在于本地 ./local/，代理不持有任何凭据。",
          "内置假网关端到端测试（21 项），一键自诊断（gab doctor），Codex 会话完全隔离。"
        ],
        features: ["协议清洗", "看图不坏", "工具双向翻译", "沙箱解锁", "会话隔离", "自诊断"],
        tech: ["Node.js ≥ 18", "OpenAI Codex", "零依赖", "21 项测试", "MIT License"],
        link: "https://github.com/SuperPatrick06/Campus-agent-bridge"
      }
    };

    var modalImg = document.getElementById("modalImg");
    var modalBadge = document.getElementById("modalBadge");
    var modalVenue = document.getElementById("modalVenue");
    var modalTitle = document.getElementById("modalTitle");
    var modalSub = document.getElementById("modalSub");
    var modalPoints = document.getElementById("modalPoints");
    var modalFeatures = document.getElementById("modalFeatures");
    var modalTech = document.getElementById("modalTech");
    var modalLink = document.getElementById("modalLink");
    var lastFocused = null;

    function fillTags(container, list) {
      container.innerHTML = "";
      list.forEach(function (t) {
        var span = document.createElement("span");
        span.textContent = t;
        container.appendChild(span);
      });
    }

    function openModal(key) {
      var d = projectData[key];
      if (!d) return;
      lastFocused = document.activeElement;

      modalImg.src = d.img;
      modalImg.alt = d.title + " 项目预览";
      modalBadge.textContent = d.badge;
      modalVenue.textContent = d.venue;
      modalTitle.textContent = d.title;
      modalSub.textContent = d.sub;
      modalLink.href = d.link;

      modalPoints.innerHTML = "";
      d.points.forEach(function (p) {
        var li = document.createElement("li");
        li.textContent = p;
        modalPoints.appendChild(li);
      });
      fillTags(modalFeatures, d.features);
      fillTags(modalTech, d.tech);

      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      modal.querySelector(".modal-close").focus();
    }

    function closeModal() {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
      if (lastFocused && lastFocused.focus) lastFocused.focus();
    }

    document.querySelectorAll("[data-project]").forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.preventDefault();
        openModal(el.getAttribute("data-project"));
      });
    });

    modal.querySelectorAll("[data-modal-close]").forEach(function (el) {
      el.addEventListener("click", closeModal);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && modal.classList.contains("is-open")) closeModal();
    });
  }

  measure();
})();
