// ===== BLOG: share links, copy link, reading progress =====
// Share URLs are built from the page's canonical link so they stay correct
// even when the page is opened from localhost or with query strings.

(function () {
  const canonical = document.querySelector('link[rel="canonical"]')?.href || window.location.href;
  const title = document.querySelector('meta[property="og:title"]')?.content || document.title;

  // ===== SHARE LINKS =====
  const shareUrls = {
    wa: `https://wa.me/?text=${encodeURIComponent(title + ' ' + canonical)}`,
    fb: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(canonical)}`,
    x: `https://twitter.com/intent/tweet?url=${encodeURIComponent(canonical)}&text=${encodeURIComponent(title)}`,
    li: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(canonical)}`
  };
  document.querySelectorAll('[data-share]').forEach(a => {
    const url = shareUrls[a.dataset.share];
    if (url) { a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; }
  });

  // ===== COPY LINK =====
  document.querySelectorAll('[data-copy-link]').forEach(btn => {
    const label = btn.querySelector('span');
    const original = label ? label.textContent : '';
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(canonical);
      } catch {
        // Fallback for older browsers / non-secure contexts
        const ta = document.createElement('textarea');
        ta.value = canonical;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      btn.classList.add('copied');
      if (label) label.textContent = 'Copied!';
      setTimeout(() => { btn.classList.remove('copied'); if (label) label.textContent = original; }, 2000);
    });
  });

  // ===== READING PROGRESS =====
  const bar = document.getElementById('readProgress');
  const article = document.querySelector('.post-content');
  if (bar && article) {
    const update = () => {
      const start = article.offsetTop;
      const end = start + article.offsetHeight - window.innerHeight;
      const pct = end > start ? (window.scrollY - start) / (end - start) : 1;
      bar.style.width = Math.min(100, Math.max(0, pct * 100)) + '%';
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }
})();
