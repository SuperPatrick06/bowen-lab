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
  var scrollMark = null;
  var heroVisual = document.querySelector(".hero-visual");
  var heroScene = document.querySelector(".hero-scene");
  var scrollBusy = false;
  var scrollBusyTimer = null;
  var ticking = false;
  var measureTimer = null;

  // 自适应降级：perf-low 时画布冻结为静态帧（不隐藏），性能恢复后自动续播
  var perfLow = false;
  var perfStatics = [];
  var perfStarters = [];
  function setPerfMode(on) {
    if (perfLow === on) return;
    perfLow = on;
    document.body.classList.toggle("perf-low", on);
    var list = on ? perfStatics : perfStarters;
    for (var i = 0; i < list.length; i++) list[i]();
  }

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

    // 滚动期间暂停画布绘制，滚动手感优先
    scrollBusy = true;
    if (scrollBusyTimer) clearTimeout(scrollBusyTimer);
    scrollBusyTimer = setTimeout(function () { scrollBusy = false; }, 180);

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

  /* ── 11. 项目快速预览弹层（多页画廊） ─────────────── */
  var modal = document.getElementById("projectModal");

  if (modal) {
    var projectData = {
      rollcall: {
        title: "RollCall",
        badge: "MIT",
        venue: "Attendance & Hours Tracking",
        sub: "通用考勤与出勤时长管理系统",
        pages: [
          {
            img: "assets/proj-rollcall-pg1.jpg",
            title: "项目概览",
            desc: "开源通用考勤与出勤时长管理系统——为社团、志愿队、运动队与兴趣小组打造，签到、排行、考核、月报一站管齐。"
          },
          {
            img: "assets/proj-rollcall-pg2.jpg",
            title: "功能一览",
            desc: "出勤签到、时长排行、考核成绩、违规扣时、出勤分析、操作日志、成员管理、邮件月报——八大模块覆盖考勤管理全流程。"
          },
          {
            img: "assets/proj-rollcall-pg3.jpg",
            title: "出勤分析",
            desc: "按月统计出勤率与平均考核分数，进度条可视化呈现，一键导出 CSV 报表；月度计划与实际出勤一目了然。"
          },
          {
            img: "assets/proj-rollcall-pg4.jpg",
            title: "排行榜单",
            desc: "全员净出勤时长排行榜，支持全部时间与按月查看，前三名奖牌标识；月度计划面板辅助目标管理。"
          },
          {
            img: "assets/proj-rollcall-pg5.jpg",
            title: "多端适配",
            desc: "桌面、平板、手机全端自适应；部署到服务器后浏览器即开即用，还可以「添加到主屏幕」当作 App 使用。"
          }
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
        pages: [
          {
            img: "assets/proj-bridge-pg1.jpg",
            title: "项目概览",
            desc: "把只有 chat 能力的 AI 网关变成真正的 agent——网关零改动、无云端中转、零 npm 依赖，一个 node 就是全部运行时。"
          },
          {
            img: "assets/proj-bridge-pg2.jpg",
            title: "工作原理",
            desc: "Codex ↔ campus-agent-bridge（本地代理）↔ 网关：网关当大脑、工具在本地跑，中间的代理只负责翻译协议方言。"
          },
          {
            img: "assets/proj-bridge-pg3.jpg",
            title: "三个经典坑",
            desc: "property include should not exist、sandbox 静默拒绝、工具输出含图片报错——玩 Codex × 严格网关必踩的三个坑全部自动处理。"
          },
          {
            img: "assets/proj-bridge-pg4.jpg",
            title: "特性一览",
            desc: "协议清洗、看图不坏、工具双向翻译、沙箱解锁、会话隔离、自诊断——隐私优先，21 项测试覆盖单元与端到端场景。"
          },
          {
            img: "assets/proj-bridge-pg5.jpg",
            title: "快速开始",
            desc: "前置只需 Node.js ≥ 18 与 Codex CLI：git clone 后运行 ./codex-campus，首次引导完成网关与 key 配置，之后每天一键直达。"
          }
        ],
        features: ["协议清洗", "看图不坏", "工具双向翻译", "沙箱解锁", "会话隔离", "自诊断"],
        tech: ["Node.js ≥ 18", "OpenAI Codex", "零依赖", "21 项测试", "MIT License"],
        link: "https://github.com/SuperPatrick06/Campus-agent-bridge"
      },
      xmas: {
        title: "Handmade-Christmas",
        badge: "MIT",
        venue: "3D DIY Christmas Tree Workshop",
        sub: "手作 3D 圣诞树工坊——把圣诞树做成一份礼物",
        pages: [
          {
            img: "assets/promo-01.jpg",
            title: "发布海报",
            desc: "手作 3D 圣诞树工坊——把圣诞树做成一份礼物。MIT 开源、单文件、零依赖，双击即玩。"
          },
          {
            img: "assets/promo-02.jpg",
            title: "功能一览",
            desc: "一棵树 · 七个工坊面板：模版、树体、挂饰、灯光、周边、氛围、赠礼，慢慢装扮出自己的圣诞树。"
          },
          {
            img: "assets/promo-03.jpg",
            title: "灵感模版",
            desc: "四套风格一键载入再自由创作：浮空雪岛、极光冰雪秘境、暖冬音乐盒客厅、樱粉童话夜。"
          },
          {
            img: "assets/promo-04.jpg",
            title: "树体与挂饰",
            desc: "树形比例、松枝层数、积雪量随意调；点一下树身就挂上彩球、铃铛与雪花。"
          },
          {
            img: "assets/promo-05.jpg",
            title: "灯光与氛围",
            desc: "暖金 / 冰蓝 / 玫瑰灯串主题，极光、流星、飘雪、明月与远景松林。"
          },
          {
            img: "assets/promo-06.jpg",
            title: "周边小世界",
            desc: "雪人、礼盒、糖果棒、姜饼屋与环岛小火车，摆满浮空雪岛。"
          },
          {
            img: "assets/promo-07.jpg",
            title: "礼物玩法",
            desc: "写好贺词与署名，导出 .html 礼物文件，朋友双击即可「拆开礼物」，还能保存圣诞明信片。"
          }
        ],
        features: ["灵感模版", "树体调节", "挂饰点缀", "灯光主题", "周边摆件", "氛围天空", "礼物导出"],
        tech: ["单文件 HTML", "零依赖", "离线可用", "MIT License"],
        link: "https://github.com/SuperPatrick06/Handmade-Christmas"
      }
    };

    var modalImg = document.getElementById("modalImg");
    var modalBadge = document.getElementById("modalBadge");
    var modalVenue = document.getElementById("modalVenue");
    var modalTitle = document.getElementById("modalTitle");
    var modalSub = document.getElementById("modalSub");
    var modalPageTitle = document.getElementById("modalPageTitle");
    var modalPageDesc = document.getElementById("modalPageDesc");
    var modalDots = document.getElementById("modalDots");
    var modalPageIndex = document.getElementById("modalPageIndex");
    var modalPageTotal = document.getElementById("modalPageTotal");
    var modalFeatures = document.getElementById("modalFeatures");
    var modalTech = document.getElementById("modalTech");
    var modalLink = document.getElementById("modalLink");
    var lastFocused = null;

    var pages = [];
    var pageIndex = 0;

    function p2(n) { return (n < 10 ? "0" : "") + n; }

    function fillTags(container, list) {
      container.innerHTML = "";
      list.forEach(function (t) {
        var span = document.createElement("span");
        span.textContent = t;
        container.appendChild(span);
      });
    }

    // 打开弹层时预加载该项目全部页面图片，翻页零等待
    function preloadPages(list) {
      list.forEach(function (p) {
        var pre = new Image();
        pre.src = p.img;
        if (pre.decode) pre.decode().catch(function () {});
      });
    }

    function buildDots() {
      modalDots.innerHTML = "";
      pages.forEach(function (p, i) {
        var b = document.createElement("button");
        b.type = "button";
        b.setAttribute("aria-label", "第 " + (i + 1) + " 页 · " + p.title);
        b.addEventListener("click", function () { setPage(i); });
        modalDots.appendChild(b);
      });
    }

    function setPage(i) {
      if (!pages.length) return;
      var next = (i + pages.length) % pages.length;
      if (next === pageIndex && modalImg.getAttribute("src")) return;
      pageIndex = next;
      var p = pages[pageIndex];

      modalImg.classList.add("is-switching");
      modalImg.src = p.img;
      modalImg.alt = modalTitle.textContent + " · " + p.title;
      modalPageTitle.textContent = p.title;
      modalPageDesc.textContent = p.desc;

      var reveal = function () {
        requestAnimationFrame(function () {
          modalImg.classList.remove("is-switching");
        });
      };
      if (modalImg.decode) {
        modalImg.decode().then(reveal).catch(reveal);
      } else {
        reveal();
      }

      modalPageIndex.textContent = p2(pageIndex + 1);
      Array.prototype.forEach.call(modalDots.children, function (dot, j) {
        dot.classList.toggle("is-active", j === pageIndex);
      });
    }

    function openModal(key) {
      var d = projectData[key];
      if (!d) return;
      lastFocused = document.activeElement;

      modalBadge.textContent = d.badge;
      modalVenue.textContent = d.venue;
      modalTitle.textContent = d.title;
      modalSub.textContent = d.sub;
      modalLink.href = d.link;
      fillTags(modalFeatures, d.features);
      fillTags(modalTech, d.tech);

      pages = d.pages;
      pageIndex = -1;
      buildDots();
      modalPageTotal.textContent = p2(pages.length);
      preloadPages(pages);
      modalImg.removeAttribute("src");
      setPage(0);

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

    document.getElementById("modalPrev").addEventListener("click", function () {
      setPage(pageIndex - 1);
    });
    document.getElementById("modalNext").addEventListener("click", function () {
      setPage(pageIndex + 1);
    });

    modal.querySelectorAll("[data-modal-close]").forEach(function (el) {
      el.addEventListener("click", closeModal);
    });

    document.addEventListener("keydown", function (e) {
      if (!modal.classList.contains("is-open")) return;
      if (e.key === "Escape") { closeModal(); return; }
      if (e.key === "ArrowLeft") setPage(pageIndex - 1);
      if (e.key === "ArrowRight") setPage(pageIndex + 1);
    });

    // 触屏左右滑动翻页
    var touchX = null;
    var stage = document.getElementById("modalViewer");
    stage.addEventListener("touchstart", function (e) {
      touchX = e.touches[0].clientX;
    }, { passive: true });
    stage.addEventListener("touchend", function (e) {
      if (touchX === null) return;
      var dx = e.changedTouches[0].clientX - touchX;
      touchX = null;
      if (Math.abs(dx) > 46) setPage(pageIndex + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  /* ── 12. 卡片追光 + 轻量 3D 倾斜 + 磁性按钮 ───────── */
  var interactiveCards = document.querySelectorAll(".paper-card, .project-card, .member-card");
  interactiveCards.forEach(function (card) {
    var cardRect = null;
    var spotRaf = null;
    var spotX = 0, spotY = 0;

    function paintSpotlight() {
      card.style.setProperty("--spot-x", spotX.toFixed(1) + "px");
      card.style.setProperty("--spot-y", spotY.toFixed(1) + "px");
      spotRaf = null;
    }

    card.addEventListener("pointerenter", function () {
      cardRect = card.getBoundingClientRect();
    }, { passive: true });
    card.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") return;
      var rect = cardRect || (cardRect = card.getBoundingClientRect());
      spotX = e.clientX - rect.left;
      spotY = e.clientY - rect.top;
      // 高频 pointermove 只记录坐标，每个显示帧最多写一次样式
      if (!spotRaf) spotRaf = requestAnimationFrame(paintSpotlight);
    }, { passive: true });
    card.addEventListener("pointerleave", function () {
      cardRect = null;
      if (spotRaf) cancelAnimationFrame(spotRaf);
      spotRaf = null;
    }, { passive: true });
  });

  if (finePointer && !prefersReduced) {
    var tiltEls = document.querySelectorAll("#portraitFrame, .paper-card, .project-card, .member-card");
    tiltEls.forEach(function (el) {
      var maxTilt = parseFloat(el.getAttribute("data-tilt")) || 2.2;
      var isPortrait = el.id === "portraitFrame";
      var rx = 0, ry = 0, lift = 0, targetRX = 0, targetRY = 0, targetLift = 0;
      var tiltRaf = null;
      var lastTiltTime = 0;
      var hovering = false;
      var elRect = null;
      var shineX = 0, shineY = 0;

      function renderTilt(now) {
        var dt = lastTiltTime ? Math.min(40, now - lastTiltTime) : 16.67;
        lastTiltTime = now;
        var tiltBlend = 1 - Math.exp(-dt * 0.0095);
        var liftBlend = 1 - Math.exp(-dt * 0.011);
        rx += (targetRX - rx) * tiltBlend;
        ry += (targetRY - ry) * tiltBlend;
        lift += (targetLift - lift) * liftBlend;
        el.style.transform = "perspective(1100px) translate3d(0," + lift.toFixed(2) + "px,0) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
        if (isPortrait) {
          el.style.setProperty("--shine-x", shineX.toFixed(1) + "px");
          el.style.setProperty("--shine-y", shineY.toFixed(1) + "px");
        }

        var settled = Math.abs(targetRX - rx) + Math.abs(targetRY - ry) + Math.abs(targetLift - lift) < .025;
        if (!settled) {
          tiltRaf = requestAnimationFrame(renderTilt);
        } else {
          tiltRaf = null;
          lastTiltTime = 0;
          if (!hovering) {
            el.style.transform = "";
            el.classList.remove("is-tilting");
          }
        }
      }

      function queueTilt() {
        if (!tiltRaf) tiltRaf = requestAnimationFrame(renderTilt);
      }

      el.addEventListener("pointerenter", function (e) {
        if (e.pointerType === "touch") return;
        elRect = el.getBoundingClientRect();
        hovering = true;
        targetLift = isPortrait ? -8 : -6;
        el.classList.add("is-tilting");
        queueTilt();
      }, { passive: true });

      el.addEventListener("pointermove", function (e) {
        if (e.pointerType === "touch") return;
        var rect = elRect || (elRect = el.getBoundingClientRect());
        var nx = (e.clientX - rect.left) / rect.width - .5;
        var ny = (e.clientY - rect.top) / rect.height - .5;
        targetRX = -ny * maxTilt * 2;
        targetRY = nx * maxTilt * 2;
        if (isPortrait) {
          shineX = (nx + .5) * rect.width;
          shineY = (ny + .5) * rect.height;
        }
        queueTilt();
      }, { passive: true });

      el.addEventListener("pointerleave", function () {
        hovering = false;
        elRect = null;
        targetRX = 0;
        targetRY = 0;
        targetLift = 0;
        queueTilt();
      }, { passive: true });
    });

    document.querySelectorAll(".btn, .nav-cta").forEach(function (el) {
      var bRect = null;
      el.addEventListener("pointerenter", function () {
        bRect = el.getBoundingClientRect();
      }, { passive: true });
      el.addEventListener("pointermove", function (e) {
        if (e.pointerType === "touch") return;
        var rect = bRect || (bRect = el.getBoundingClientRect());
        var x = (e.clientX - rect.left - rect.width / 2) * .09;
        var y = (e.clientY - rect.top - rect.height / 2) * .12;
        el.style.translate = x.toFixed(1) + "px " + y.toFixed(1) + "px";
      }, { passive: true });
      el.addEventListener("pointerleave", function () {
        el.style.translate = "0 0";
      }, { passive: true });
    });
  }

  /* ── 13. 首屏流体光纹（原生 WebGL，无外部依赖） ────── */
  var fluidCanvas = document.getElementById("fluidCanvas");
  var heroSection = document.getElementById("hero");

  if (fluidCanvas && heroSection) {
    // 不指定 powerPreference：双显卡机器上 low-power 可能被驱动直接拒绝创建上下文
    var gl = fluidCanvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false
    });

    if (!gl) {
      // WebGL 被禁用/不支持时：换用 CSS 静态光晕兜底，氛围感保留
      document.body.classList.add("no-webgl");
    }

    if (gl) {
      var vertexSource = [
        "attribute vec2 a_position;",
        "void main(){ gl_Position = vec4(a_position, 0.0, 1.0); }"
      ].join("\n");
      var fragmentSource = [
        "precision mediump float;",
        "uniform vec2 u_resolution;",
        "uniform vec2 u_pointer;",
        "uniform float u_time;",
        "float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }",
        "float noise(vec2 p){",
        "  vec2 i=floor(p), f=fract(p);",
        "  f=f*f*(3.0-2.0*f);",
        "  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);",
        "}",
        "float fbm(vec2 p){",
        "  float v=0.0, a=0.5;",
        "  for(int i=0;i<4;i++){ v+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=0.5; }",
        "  return v;",
        "}",
        "void main(){",
        "  vec2 uv=(gl_FragCoord.xy-0.5*u_resolution.xy)/u_resolution.y;",
        "  float t=u_time*0.12;",
        "  float n=fbm(uv*1.55+vec2(t*0.22,-t*0.14));",
        "  float n2=fbm(uv*2.0+vec2(-t*0.15,t*0.18)+n);",
        "  float flow=uv.y+0.16*sin(uv.x*2.2+t)+(n-0.5)*0.36;",
        "  float band1=1.0-smoothstep(0.035,0.32,abs(flow-0.12));",
        "  float band2=1.0-smoothstep(0.02,0.26,abs(uv.y-0.28*cos(uv.x*1.55-t*0.8)-(n2-0.5)*0.3+0.22));",
        "  float halo=exp(-4.0*length(uv-u_pointer));",
        "  vec3 gold=vec3(0.725,0.561,0.243);",
        "  vec3 blue=vec3(0.110,0.227,0.388);",
        "  vec3 color=mix(blue,gold,clamp(n2+uv.x*0.25,0.0,1.0));",
        "  float alpha=band1*0.115+band2*0.065+halo*0.035;",
        "  gl_FragColor=vec4(color,alpha);",
        "}"
      ].join("\n");

      function makeShader(type, source) {
        var shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          gl.deleteShader(shader);
          return null;
        }
        return shader;
      }

      var vs = makeShader(gl.VERTEX_SHADER, vertexSource);
      var fs = makeShader(gl.FRAGMENT_SHADER, fragmentSource);
      if (vs && fs) {
        var fluidProgram = gl.createProgram();
        gl.attachShader(fluidProgram, vs);
        gl.attachShader(fluidProgram, fs);
        gl.linkProgram(fluidProgram);
        gl.useProgram(fluidProgram);

        var buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);
        var positionLoc = gl.getAttribLocation(fluidProgram, "a_position");
        gl.enableVertexAttribArray(positionLoc);
        gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);

        var resolutionLoc = gl.getUniformLocation(fluidProgram, "u_resolution");
        var pointerLoc = gl.getUniformLocation(fluidProgram, "u_pointer");
        var timeLoc = gl.getUniformLocation(fluidProgram, "u_time");
        var fluidStart = performance.now();
        var fluidLast = 0;
        var fluidRaf = null;
        var fluidVisible = true;
        var fluidPX = .65, fluidPY = .18, fluidTargetX = .65, fluidTargetY = .18;

        function resizeFluid() {
          var rect = fluidCanvas.getBoundingClientRect();
          // 固定像素预算：光纹是柔和渐变，内部小尺寸 + CSS 放大，观感一致但填充率极低
          var maxW = 420;
          var scale = Math.min(1, maxW / Math.max(1, rect.width));
          var w = Math.max(1, Math.round(rect.width * scale));
          var h = Math.max(1, Math.round(rect.height * scale));
          if (fluidCanvas.width !== w || fluidCanvas.height !== h) {
            fluidCanvas.width = w;
            fluidCanvas.height = h;
            gl.viewport(0, 0, w, h);
          }
          if (prefersReduced || !finePointer) renderFluid(performance.now(), true);
        }

        // 缓慢流动、自然变形的光纹；24fps + 滚动暂停，兼顾观感与流畅
        function renderFluid(now, singleFrame) {
          fluidRaf = null;
          if (!singleFrame && (!fluidVisible || document.hidden)) return;
          // 降级模式：画一帧静态图后停止，恢复性能时由 setPerfMode 重启
          if (!singleFrame && perfLow) {
            renderFluid(now, true);
            return;
          }
          if (!singleFrame && scrollBusy) {
            fluidRaf = requestAnimationFrame(renderFluid);
            return;
          }
          if (!singleFrame && now - fluidLast < 1000 / 24) {
            fluidRaf = requestAnimationFrame(renderFluid);
            return;
          }
          fluidLast = now;
          fluidPX += (fluidTargetX - fluidPX) * .05;
          fluidPY += (fluidTargetY - fluidPY) * .05;
          gl.uniform2f(resolutionLoc, fluidCanvas.width, fluidCanvas.height);
          gl.uniform2f(pointerLoc, fluidPX, fluidPY);
          gl.uniform1f(timeLoc, prefersReduced ? 0 : (now - fluidStart) / 1000);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
          if (!prefersReduced && !singleFrame && !perfLow) fluidRaf = requestAnimationFrame(renderFluid);
        }

        function startFluid() {
          if (prefersReduced || !finePointer) {
            renderFluid(performance.now(), true);
            return;
          }
          if (!fluidRaf && fluidVisible && !document.hidden) {
            fluidRaf = requestAnimationFrame(renderFluid);
          }
        }

        // 指针位置用缓存矩形，避免每次 pointermove 强制同步布局
        var fluidRect = null;
        function cacheFluidRect() {
          fluidRect = heroSection.getBoundingClientRect();
        }
        heroSection.addEventListener("pointerenter", cacheFluidRect, { passive: true });
        window.addEventListener("resize", cacheFluidRect, { passive: true });

        heroSection.addEventListener("pointermove", function (e) {
          if (!fluidRect) return;
          fluidTargetX = ((e.clientX - fluidRect.left) / fluidRect.width - .5) * (fluidRect.width / fluidRect.height);
          fluidTargetY = .5 - (e.clientY - fluidRect.top) / fluidRect.height;
        }, { passive: true });

        window.addEventListener("resize", resizeFluid, { passive: true });
        document.addEventListener("visibilitychange", startFluid);
        if ("IntersectionObserver" in window) {
          new IntersectionObserver(function (entries) {
            fluidVisible = entries[0].isIntersecting;
            if (fluidVisible) startFluid();
          }, { threshold: 0 }).observe(heroSection);
        }
        perfStatics.push(function () { renderFluid(performance.now(), true); });
        perfStarters.push(startFluid);
        resizeFluid();
        startFluid();
      }
    }
  }

  /* ── 14. 三维研究轨道（Canvas 透视投影） ───────────── */
  var orbitCanvas = document.getElementById("orbitCanvas");
  var heroScene = document.getElementById("heroScene");

  if (orbitCanvas && heroScene) {
    var orbitCtx = orbitCanvas.getContext("2d");
    if (orbitCtx) {
      var orbitW = 1, orbitH = 1, orbitDpr = 1;
      var orbitRaf = null;
      var orbitVisible = true;
      var orbitLast = 0;
      var orbitStart = performance.now();
      var orbitPX = 0, orbitPY = 0, orbitTargetX = 0, orbitTargetY = 0;
      var ringColors = ["185,143,62", "28,58,99", "185,143,62"];

      function rotatePoint(point, ringIndex, time) {
        var x = point[0], y = point[1], z = point[2];
        var angle = ringIndex === 0 ? 1.03 : (ringIndex === 1 ? .72 : .48);
        var c = Math.cos(angle), s = Math.sin(angle);
        var y1 = y * c - z * s;
        var z1 = y * s + z * c;
        y = y1; z = z1;

        angle = ringIndex === 1 ? .9 : (ringIndex === 2 ? -.68 : -.22);
        c = Math.cos(angle); s = Math.sin(angle);
        var x1 = x * c + z * s;
        z1 = -x * s + z * c;
        x = x1; z = z1;

        angle = time * .16 + orbitPX * .32;
        c = Math.cos(angle); s = Math.sin(angle);
        x1 = x * c + z * s;
        z1 = -x * s + z * c;
        x = x1; z = z1;

        angle = orbitPY * .22;
        c = Math.cos(angle); s = Math.sin(angle);
        y1 = y * c - z * s;
        z1 = y * s + z * c;
        return [x, y1, z1];
      }

      function resizeOrbit() {
        var rect = orbitCanvas.getBoundingClientRect();
        orbitDpr = Math.min(window.devicePixelRatio || 1, 1.25);
        orbitW = Math.max(1, rect.width);
        orbitH = Math.max(1, rect.height);
        orbitCanvas.width = Math.round(orbitW * orbitDpr);
        orbitCanvas.height = Math.round(orbitH * orbitDpr);
        orbitCtx.setTransform(orbitDpr, 0, 0, orbitDpr, 0, 0);
        if (prefersReduced || !finePointer) drawOrbit(1600);
      }

      function drawOrbit(now) {
        orbitCtx.clearRect(0, 0, orbitW, orbitH);
        orbitPX += (orbitTargetX - orbitPX) * .06;
        orbitPY += (orbitTargetY - orbitPY) * .06;
        var time = prefersReduced ? 1.6 : (now - orbitStart) / 1000;
        var baseScale = Math.min(orbitW, orbitH) * .32;
        var cx = orbitW / 2;
        var cy = orbitH / 2;

        for (var ring = 0; ring < 3; ring++) {
          var count = 64;
          var phase = ring * .72;
          var pts = [];
          for (var i = 0; i <= count; i++) {
            var a = (i / count) * Math.PI * 2 + phase;
            var radius = 1 + ring * .12;
            var p = rotatePoint([Math.cos(a) * radius, Math.sin(a) * radius, 0], ring, time + ring * 2.4);
            var perspective = 3.7 / (4.4 - p[2]);
            pts.push({
              x: cx + p[0] * baseScale * perspective,
              y: cy + p[1] * baseScale * perspective,
              z: p[2]
            });
          }

          // 前后两段连续弧线各描一笔：近处亮、远处淡，保留纵深层次
          // （用 beginPath 两遍描边，不依赖 Path2D，兼容老浏览器）
          orbitCtx.beginPath();
          var inBack = false;
          for (var j = 1; j <= count; j++) {
            if (pts[j].z < 0) {
              if (!inBack) {
                orbitCtx.moveTo(pts[j - 1].x, pts[j - 1].y);
                inBack = true;
              }
              orbitCtx.lineTo(pts[j].x, pts[j].y);
            } else {
              inBack = false;
            }
          }
          orbitCtx.strokeStyle = "rgba(" + ringColors[ring] + ",.085)";
          orbitCtx.lineWidth = .7;
          orbitCtx.stroke();

          orbitCtx.beginPath();
          var inFront = false;
          for (var j2 = 1; j2 <= count; j2++) {
            if (pts[j2].z >= 0) {
              if (!inFront) {
                orbitCtx.moveTo(pts[j2 - 1].x, pts[j2 - 1].y);
                inFront = true;
              }
              orbitCtx.lineTo(pts[j2].x, pts[j2].y);
            } else {
              inFront = false;
            }
          }
          orbitCtx.strokeStyle = "rgba(" + ringColors[ring] + ",.22)";
          orbitCtx.lineWidth = 1;
          orbitCtx.stroke();

          // 深度光点：数量少，保留空间纵深提示
          for (var k = 0; k < count; k += 12) {
            var d = pts[k];
            var depth = (d.z + 1.35) / 2.7;
            orbitCtx.beginPath();
            orbitCtx.arc(d.x, d.y, 1.2 + depth * 1.7, 0, Math.PI * 2);
            orbitCtx.fillStyle = "rgba(" + ringColors[ring] + "," + (.22 + depth * .48).toFixed(3) + ")";
            orbitCtx.fill();
          }
        }
      }

      // 围绕标志缓慢旋转：24fps + 滚动暂停 + 离屏停止
      function animateOrbit(now) {
        orbitRaf = null;
        if (!orbitVisible || document.hidden) return;
        // 降级模式：画一帧静态图后停止，恢复性能时由 setPerfMode 重启
        if (perfLow) {
          drawOrbit(1600);
          return;
        }
        if (scrollBusy) {
          orbitRaf = requestAnimationFrame(animateOrbit);
          return;
        }
        if (now - orbitLast < 1000 / 24) {
          orbitRaf = requestAnimationFrame(animateOrbit);
          return;
        }
        orbitLast = now;
        drawOrbit(now);
        if (!perfLow) orbitRaf = requestAnimationFrame(animateOrbit);
      }

      function startOrbit() {
        if (prefersReduced || !finePointer) {
          drawOrbit(1600);
          return;
        }
        if (!orbitRaf && orbitVisible && !document.hidden) {
          orbitRaf = requestAnimationFrame(animateOrbit);
        }
      }

      // 指针影响用缓存矩形，避免 pointermove 强制同步布局
      var orbitRect = null;
      function cacheOrbitRect() {
        orbitRect = heroScene.getBoundingClientRect();
      }
      heroScene.addEventListener("pointerenter", cacheOrbitRect, { passive: true });
      window.addEventListener("resize", cacheOrbitRect, { passive: true });
      heroScene.addEventListener("pointermove", function (e) {
        if (!orbitRect) return;
        orbitTargetX = (e.clientX - orbitRect.left) / orbitRect.width - .5;
        orbitTargetY = (e.clientY - orbitRect.top) / orbitRect.height - .5;
      }, { passive: true });
      heroScene.addEventListener("pointerleave", function () {
        orbitTargetX = 0;
        orbitTargetY = 0;
      }, { passive: true });

      window.addEventListener("resize", resizeOrbit, { passive: true });
      document.addEventListener("visibilitychange", startOrbit);
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (entries) {
          orbitVisible = entries[0].isIntersecting;
          if (orbitVisible) startOrbit();
        }, { threshold: 0 }).observe(heroScene);
      }
      perfStatics.push(function () { drawOrbit(1600); });
      perfStarters.push(startOrbit);
      resizeOrbit();
      startOrbit();
    }
  }

  /* ── 15. 自适应降级：稳定期帧率持续过低才进入轻量模式 ── */
  /* 关键：不在加载期采样（字体/图片解码抖动会误判），且可自动恢复 */
  (function () {
    if (prefersReduced) return;
    var samples = [];
    var last = 0;
    var badRounds = 0;
    var goodRounds = 0;

    function probe(now) {
      if (last) samples.push(now - last);
      last = now;
      if (samples.length < 60) {
        requestAnimationFrame(probe);
        return;
      }
      var sorted = samples.slice().sort(function (a, b) { return a - b; });
      var med = sorted[Math.floor(sorted.length / 2)] || 0;
      samples = [];
      last = 0;

      if (med > 34) { badRounds++; goodRounds = 0; }   // 持续低于约 30fps
      else if (med < 22) { goodRounds++; badRounds = 0; } // 高于约 45fps

      // 连续两轮慢才降级（防一次抖动误杀），连续两轮快才恢复
      if (badRounds >= 2) setPerfMode(true);
      if (goodRounds >= 2) setPerfMode(false);

      // 6 秒后复测，持续观察
      setTimeout(function () {
        last = 0;
        requestAnimationFrame(probe);
      }, 6000);
    }

    function begin() {
      // 等加载完成、抖动平息后再开始采样
      setTimeout(function () {
        last = 0;
        requestAnimationFrame(probe);
      }, 1500);
    }
    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin);
  })();

  /* ── 16. 团队轮播（一屏 3 张，左右翻页） ─────────── */
  (function () {
    var carousel = document.querySelector(".team-carousel");
    var track = document.getElementById("teamTrack");
    var prevBtn = document.getElementById("teamPrev");
    var nextBtn = document.getElementById("teamNext");
    var dotsWrap = document.getElementById("teamDots");
    if (!carousel || !track || !prevBtn || !nextBtn || !dotsWrap) return;

    var cards = track.children;
    var index = 0;
    var pageOffsets = [0];
    var maxIndex = 0;
    var resizeTimer = null;

    function buildDots() {
      dotsWrap.innerHTML = "";
      for (var i = 0; i <= maxIndex; i++) {
        var b = document.createElement("button");
        b.type = "button";
        b.setAttribute("aria-label", "第 " + (i + 1) + " 屏成员");
        b.addEventListener("click", (function (k) {
          return function () { go(k); };
        })(i));
        dotsWrap.appendChild(b);
      }
    }

    function render(instant) {
      if (instant) track.style.transition = "none";
      var off = pageOffsets[index] || 0;
      track.style.transform = "translate3d(" + (-off).toFixed(1) + "px,0,0)";
      if (instant) { void track.offsetHeight; track.style.transition = ""; }
      prevBtn.disabled = index <= 0;
      nextBtn.disabled = index >= maxIndex;
      Array.prototype.forEach.call(dotsWrap.children, function (d, i) {
        d.classList.toggle("is-active", i === index);
      });
    }

    function go(i) {
      index = Math.max(0, Math.min(maxIndex, i));
      render();
    }

    function measure() {
      var cs = getComputedStyle(track);
      var gap = parseFloat(cs.columnGap || cs.gap) || 0;
      // 以普通成员卡为基准（负责人卡占两格）
      var memberCard = null;
      for (var i = 0; i < cards.length; i++) {
        if (!cards[i].classList.contains("member-leader")) { memberCard = cards[i]; break; }
      }
      var memberW = memberCard
        ? memberCard.getBoundingClientRect().width
        : (cards[0] ? cards[0].getBoundingClientRect().width : 0);
      if (!memberW) return;
      var step = memberW + gap;
      var wrapW = carousel.getBoundingClientRect().width;

      // 每页可容纳的“槽位”数（负责人 2 槽，其余 1 槽）
      var perView = Math.max(1, Math.round((wrapW + gap) / step));
      var totalWidth = 0;
      for (var n = 0; n < cards.length; n++) {
        totalWidth = cards[n].offsetLeft + cards[n].getBoundingClientRect().width;
      }
      var maxTranslate = Math.max(0, totalWidth - wrapW);

      var offsets = [0];
      var guard = 0;
      while (offsets[offsets.length - 1] < maxTranslate && guard < 40) {
        guard++;
        var next = offsets[offsets.length - 1] + perView * step;
        if (next > maxTranslate) next = maxTranslate;
        if (next <= offsets[offsets.length - 1]) break;
        offsets.push(next);
      }
      pageOffsets = offsets;
      maxIndex = pageOffsets.length - 1;
      buildDots();
      if (index > maxIndex) index = maxIndex;
      render(true);
    }

    prevBtn.addEventListener("click", function () { go(index - 1); });
    nextBtn.addEventListener("click", function () { go(index + 1); });

    var touchX = null;
    track.addEventListener("touchstart", function (e) {
      touchX = e.touches[0].clientX;
    }, { passive: true });
    track.addEventListener("touchend", function (e) {
      if (touchX === null) return;
      var dx = e.changedTouches[0].clientX - touchX;
      touchX = null;
      if (Math.abs(dx) > 46) go(index + (dx < 0 ? 1 : -1));
    }, { passive: true });

    window.addEventListener("resize", function () {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(measure, 160);
    }, { passive: true });

    measure();
    if (!dotsWrap.children.length) { buildDots(); render(true); }
  })();

  measure();
})();

/* ── 项目横向轮播：同屏最多 3 张，左右切换 ─────────────── */
(function () {
  var carousel = document.getElementById("projectCarousel");
  if (!carousel) return;
  var track = carousel.querySelector(".carousel-track");
  var cards = track ? track.children : [];
  var prevBtn = carousel.querySelector(".carousel-prev");
  var nextBtn = carousel.querySelector(".carousel-next");
  var dotsWrap = document.getElementById("carouselDots");
  if (!track || !cards.length) return;

  var index = 0;

  function perView() {
    return window.innerWidth <= 720 ? 1 : 2;
  }
  function maxIndex() {
    return Math.max(0, cards.length - perView());
  }
  function gap() {
    var g = parseFloat(getComputedStyle(track).columnGap);
    return isNaN(g) ? 32 : g;
  }
  function render() {
    if (index > maxIndex()) index = maxIndex();
    var step = cards[0].getBoundingClientRect().width + gap();
    track.style.transform = "translateX(" + (-step * index) + "px)";
    if (prevBtn) prevBtn.disabled = index <= 0;
    if (nextBtn) nextBtn.disabled = index >= maxIndex();
    if (dotsWrap) {
      dotsWrap.innerHTML = "";
      var pages = maxIndex() + 1;
      dotsWrap.style.display = pages > 1 ? "" : "none";
      for (var i = 0; i < pages; i++) {
        var b = document.createElement("button");
        b.type = "button";
        b.setAttribute("aria-label", "切换到第 " + (i + 1) + " 页项目");
        if (i === index) b.className = "is-active";
        (function (n) {
          b.addEventListener("click", function () { index = n; render(); });
        })(i);
        dotsWrap.appendChild(b);
      }
    }
  }

  if (prevBtn) prevBtn.addEventListener("click", function () {
    if (index > 0) { index--; render(); }
  });
  if (nextBtn) nextBtn.addEventListener("click", function () {
    if (index < maxIndex()) { index++; render(); }
  });
  window.addEventListener("resize", function () { render(); });

  /* 触摸 / 鼠标滑动切换 */
  var startX = null, startY = null, swiping = false;
  track.addEventListener("pointerdown", function (e) {
    startX = e.clientX; startY = e.clientY; swiping = true;
  });
  track.addEventListener("pointermove", function (e) {
    if (!swiping || startX === null) return;
    if (Math.abs(e.clientX - startX) > 40 && Math.abs(e.clientY - startY) < 60) {
      swiping = false;
      if (e.clientX < startX && index < maxIndex()) { index++; render(); }
      else if (e.clientX > startX && index > 0) { index--; render(); }
    }
  });
  track.addEventListener("pointerup", function () { swiping = false; startX = null; });
  track.addEventListener("pointercancel", function () { swiping = false; startX = null; });

  render();
})();
