// ==UserScript==
// @name         QQ空间自动展开全文与评论
// @namespace    http://tampermonkey.net/
// @version      1.7
// @description  在页面主上下文中自动展开 QQ 空间说说全文与评论
// @license      MIT
// @match        *://user.qzone.qq.com/*
// @match        *://*.qzone.qq.com/*
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  function injectIntoPage(fn) {
    const target = document.head || document.documentElement;
    if (!target) return;
    const script = document.createElement('script');
    script.textContent = `(${fn.toString()})();`;
    target.appendChild(script);
    script.remove();
  }

  injectIntoPage(function () {
    if (window.__qzAutoExpandV17) return;
    window.__qzAutoExpandV17 = true;

    function triggerClick(el) {
      if (!el) return;
      if (typeof el.click === 'function') {
        el.click();
      }
      el.dispatchEvent(
        new MouseEvent('click', {
          bubbles: true,
          cancelable: true,
          view: window
        })
      );
    }

    function scanAndExpand() {
      const now = Date.now();

      // 1. 展开全文：每隔 2.5 秒检查一次，同一按钮最多尝试 4 次，直到文字不再是“展开全文”
      document.querySelectorAll('a[data-cmd="qz_toggle"]').forEach((el) => {
        const text = (el.innerText || '').trim();
        if (text !== '展开全文') return;

        const attempts = Number(el.dataset.qzAttempts || '0');
        const lastTime = Number(el.dataset.qzLastTime || '0');
        if (attempts < 4 && now - lastTime >= 2500) {
          el.dataset.qzAttempts = String(attempts + 1);
          el.dataset.qzLastTime = String(now);
          triggerClick(el);
        }
      });

      // 2. 展开评论：按当前按钮文案去重点击，支持多级展开
      document.querySelectorAll('a.comments-more-entry').forEach((el) => {
        const text = (el.innerText || '').trim();
        if (!text.includes('展开') || text.includes('收起')) return;
        if (el.dataset.qzCommentText === text) return;

        el.dataset.qzCommentText = text;
        triggerClick(el);
      });
    }

    if (document.readyState === 'complete' || document.readyState === 'interactive') {
      setTimeout(scanAndExpand, 1000);
    } else {
      window.addEventListener('DOMContentLoaded', () => setTimeout(scanAndExpand, 1000));
    }

    window.addEventListener('load', () => setTimeout(scanAndExpand, 1500));
    setInterval(scanAndExpand, 2500);
  });
})();
