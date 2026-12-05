<template>
  <div class="container">
    <div class="box">
      <p class="code">404</p>
      <h1>这个页面不存在</h1>
      <p class="hint">可能是链接打错了，或者页面还没做出来。</p>
      <div class="actions">
        <RouterLink to="/" class="btn btn--primary">回到首页</RouterLink>
        <RouterLink to="/articles" class="btn">看看文章</RouterLink>
      </div>
    </div>
  </div>
</template>

<style scoped>
.box {
  padding: 120px 0;
  max-width: 520px;
}

.code {
  margin: 0 0 8px;
  font-family: var(--font-mono);
  font-size: 14px;
  letter-spacing: 2px;
  color: var(--text-muted);
}

.hint {
  color: var(--text-muted);
  margin: 12px 0 28px;
}

.actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

@media (max-width: 640px) {
  .box {
    padding: 72px 0;
  }
}
</style>
