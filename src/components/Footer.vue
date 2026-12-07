<template>
  <footer class="footer">
    <div class="container footer__inner">
      <p class="copy">© {{ new Date().getFullYear() }} 林梓唯 · 用 <span class="heart">♥</span> 手搓的网站</p>
      <div class="links">
        <a href="https://github.com/linziwei486" target="_blank" rel="noopener">GitHub</a>
        <span class="dot">✦</span>
        <a href="mailto:914338695@qq.com">914338695@qq.com</a>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  border-top: 1px solid var(--border);
  margin-top: auto;
  background: color-mix(in srgb, var(--surface) 55%, transparent);
}

.footer__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 26px;
  padding-bottom: 26px;
  font-size: 14px;
  color: var(--text-muted);
  flex-wrap: wrap;
}

.copy {
  margin: 0;
}

.heart {
  color: var(--accent);
}

.links {
  display: flex;
  align-items: center;
  gap: 10px;
}

.links a {
  color: var(--text-muted);
}

.links a:hover {
  color: var(--accent);
}

.dot {
  color: var(--border-strong);
  font-size: 10px;
}
</style>
