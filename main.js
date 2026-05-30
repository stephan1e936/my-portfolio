/* ===================================================
   个人作品集 — 交互脚本
   滚动入场 / 毛玻璃导航 / 锚点偏移 / 视差 / 减弱动画
   =================================================== */

(function () {
  'use strict';

  /* ---------- 动态检测 prefers-reduced-motion ---------- */
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let prefersReducedMotion = motionQuery.matches;

  motionQuery.addEventListener('change', (e) => {
    prefersReducedMotion = e.matches;
    if (e.matches) {
      // 用户开启减弱动效：立即清除所有位移动画状态
      document.querySelectorAll('.reveal').forEach((el) => {
        el.classList.add('visible');
        el.style.transitionDelay = '';
      });
    } else {
      // 用户关闭减弱动效：重新初始化入场动画
      initRevealAnimations();
    }
  });

  /* =================================================
     1. 滚动入场动效（IntersectionObserver）
        为每个 .reveal 元素独立观察，进入视区时触发
     ================================================= */
  let revealObserver = null;

  function initRevealAnimations() {
    if (prefersReducedMotion) return;

    const revealEls = document.querySelectorAll('.reveal:not(.visible)');
    if (revealEls.length === 0) return;

    // 复用已存在的 observer，避免重复创建
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('visible');
              revealObserver.unobserve(entry.target);
            }
          });
        },
        {
          threshold: 0.12,
          rootMargin: '0px 0px -30px 0px',
        }
      );
    }

    revealEls.forEach((el) => revealObserver.observe(el));
  }

  /* =================================================
     2. 区块内子元素 stagger
        容器加 data-reveal-stagger 属性，
        JS 为直接子元素加 .reveal + 递进 transition-delay
     ================================================= */
  function initStaggerContainers() {
    const containers = document.querySelectorAll('[data-reveal-stagger]');
    if (containers.length === 0) return;

    containers.forEach((container) => {
      const children = Array.from(container.children);
      children.forEach((child, i) => {
        child.classList.add('reveal');
        child.style.transitionDelay = `${i * 0.1}s`;
      });
    });
  }

  /* =================================================
     3. 导航：渐进毛玻璃（0–100px 区间线性过渡）
     ================================================= */
  function initNavScroll() {
    const nav = document.getElementById('nav');
    if (!nav) return;

    const SCROLL_RANGE = 100; // px，在这个区间内渐变完成
    const MAX_ALPHA = 0.85;

    let ticking = false;

    function updateNav() {
      const scrollY = window.scrollY;
      const progress = Math.min(scrollY / SCROLL_RANGE, 1);

      if (progress > 0) {
        const alpha = (progress * MAX_ALPHA).toFixed(2);
        nav.style.backgroundColor = `rgba(244, 239, 230, ${alpha})`;
        nav.style.backdropFilter = `blur(${(progress * 12).toFixed(1)}px)`;
        nav.style.webkitBackdropFilter = `blur(${(progress * 12).toFixed(1)}px)`;
        nav.style.boxShadow = `0 1px 0 rgba(216, 207, 192, ${progress.toFixed(2)})`;
      } else {
        nav.style.backgroundColor = '';
        nav.style.backdropFilter = '';
        nav.style.webkitBackdropFilter = '';
        nav.style.boxShadow = '';
      }

      ticking = false;
    }

    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          requestAnimationFrame(updateNav);
          ticking = true;
        }
      },
      { passive: true }
    );

    updateNav();
  }

  /* =================================================
     4. 导航：当前区块高亮对应链接
     ================================================= */
  function initActiveNavLink() {
    const nav = document.getElementById('nav');
    if (!nav) return;

    const navLinks = nav.querySelectorAll('.nav-links a');
    if (navLinks.length === 0) return;

    // 收集所有被导航指向的 section
    const sections = [];
    navLinks.forEach((link) => {
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      const section = document.querySelector(href);
      if (section) sections.push({ link, section });
    });

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const navLink = document.querySelector(
            `.nav-links a[href="#${entry.target.id}"]`
          );
          if (!navLink) return;

          if (entry.isIntersecting) {
            // 移除所有 active，给当前加
            navLinks.forEach((l) => l.classList.remove('active'));
            navLink.classList.add('active');
          }
        });
      },
      {
        threshold: 0.3,
        rootMargin: '-80px 0px -60% 0px',
      }
    );

    sections.forEach(({ section }) => observer.observe(section));
  }

  /* =================================================
     5. 锚点平滑滚动 + 导航高度偏移
     ================================================= */
  function initSmoothScroll() {
    const nav = document.getElementById('nav');

    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[href^="#"]');
      if (!link) return;

      const targetId = link.getAttribute('href');
      if (targetId === '#') return;

      const target = document.querySelector(targetId);
      if (!target) return;

      e.preventDefault();

      const navHeight = nav ? nav.offsetHeight : 0;
      const targetTop = target.getBoundingClientRect().top + window.scrollY;
      const offset = targetTop - navHeight - 20;

      window.scrollTo({
        top: offset,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    });
  }

  /* =================================================
     6. Hero 轻微视差（可选加分项）
        仅桌面端 + 非触屏 + 非减弱动效 启用
     ================================================= */
  function initHeroParallax() {
    if (prefersReducedMotion) return;

    const heroText = document.querySelector('.hero-text');
    const heroImage = document.querySelector('.hero-image');
    if (!heroText || !heroImage) return;

    if (window.matchMedia('(pointer: coarse)').matches) return;

    let ticking = false;

    function updateParallax() {
      const heroSection = document.getElementById('hero');
      const heroHeight = heroSection.offsetHeight;
      const scrollY = window.scrollY;

      if (scrollY <= heroHeight) {
        const progress = scrollY / heroHeight;
        heroText.style.transform = `translateY(${progress * 20}px)`;
        heroImage.style.transform = `translateY(${progress * -10}px)`;
      }

      ticking = false;
    }

    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          requestAnimationFrame(updateParallax);
          ticking = true;
        }
      },
      { passive: true }
    );
  }

  /* =================================================
     启动
     ================================================= */
  function init() {
    initStaggerContainers();
    initRevealAnimations();
    initNavScroll();
    initActiveNavLink();
    initSmoothScroll();
    initHeroParallax();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
