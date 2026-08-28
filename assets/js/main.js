/* みせつなぎ — 最小限のスクリプト
   1. フッターの年号
   2. スマホ用の固定CTA（ファーストビューを過ぎたら表示 / フォーム到達で非表示）
   3. スクロール時のごく控えめなフェードイン
   4. お問い合わせフォームの送信（ページ遷移なしで完了メッセージを出す）
*/
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. 年号 ---------- */
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- 2. 固定CTA ---------- */
  var sticky = document.querySelector('.sticky-cta');
  var hero = document.getElementById('top');
  var contact = document.getElementById('contact');

  if (sticky && hero && contact && 'IntersectionObserver' in window) {
    var pastHero = false;
    var atContact = false;

    var sync = function () {
      sticky.classList.toggle('is-visible', pastHero && !atContact);
      // 固定CTAの高さぶんだけ本文の下に余白をつくる（最後の要素が隠れないように）
      document.documentElement.style.setProperty(
        '--sticky-h',
        sticky.classList.contains('is-visible') ? sticky.offsetHeight + 'px' : '0px'
      );
    };

    new IntersectionObserver(function (entries) {
      pastHero = !entries[0].isIntersecting;
      sync();
    }, { rootMargin: '-70% 0px 0px 0px' }).observe(hero);

    new IntersectionObserver(function (entries) {
      atContact = entries[0].isIntersecting;
      sync();
    }).observe(contact);
  }

  /* ---------- 3. フェードイン ---------- */
  var reveals = document.querySelectorAll('.reveal');

  if (reduceMotion || !('IntersectionObserver' in window)) {
    Array.prototype.forEach.call(reveals, function (el) { el.classList.add('is-in'); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        obs.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    Array.prototype.forEach.call(reveals, function (el) { revealObserver.observe(el); });
  }

  /* ---------- 4. フォーム ---------- */
  var form = document.getElementById('contact-form');
  if (!form) return;

  var status = document.getElementById('form-status');
  var done = document.getElementById('form-done');
  var submit = form.querySelector('button[type="submit"]');
  var configured = form.action.indexOf('YOUR_FORM_ID') === -1;

  var showError = function (field, show) {
    var msg = form.querySelector('[data-err-for="' + field.id + '"]');
    if (msg) msg.hidden = !show;
    field.setAttribute('aria-invalid', show ? 'true' : 'false');
  };

  // 入力し直したらエラー表示を消す
  Array.prototype.forEach.call(form.querySelectorAll('input[required]'), function (field) {
    field.addEventListener('input', function () {
      if (field.checkValidity()) showError(field, false);
    });
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    status.textContent = '';

    // 必須項目のチェック
    var firstInvalid = null;
    Array.prototype.forEach.call(form.querySelectorAll('input[required]'), function (field) {
      var ok = field.checkValidity();
      showError(field, !ok);
      if (!ok && !firstInvalid) firstInvalid = field;
    });

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    if (!configured) {
      status.textContent = '送信先が未設定です。README.md の「フォームの設定」をご確認ください。';
      return;
    }

    submit.disabled = true;
    submit.textContent = '送信中…';

    fetch(form.action, {
      method: 'POST',
      body: new FormData(form),
      headers: { Accept: 'application/json' }
    })
      .then(function (res) {
        if (!res.ok) throw new Error('送信に失敗しました');
        form.hidden = true;
        done.hidden = false;
        done.setAttribute('tabindex', '-1');
        done.focus();
      })
      .catch(function () {
        status.textContent = 'うまく送信できませんでした。お手数ですが、時間をおいてもう一度お試しください。';
        submit.disabled = false;
        submit.textContent = '送信する';
      });
  });
})();
