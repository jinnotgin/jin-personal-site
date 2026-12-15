<script setup lang="ts"></script>

<template>
  <div class="shell shell--reading nf">
    <p class="eyebrow">404</p>
    <h1>Page not found</h1>
    <p class="lede">
      This page isn’t here. Try one of these instead.
    </p>
    <nav class="ways">
      <RouterLink to="/" class="link">About</RouterLink>
      <RouterLink to="/projects" class="link">Projects</RouterLink>
      <RouterLink to="/writing" class="link">Writing</RouterLink>
    </nav>
  </div>
</template>

<style scoped>
.nf {
  min-height: 50vh;
}
.ways {
  margin-top: 2rem;
  display: flex;
  flex-wrap: wrap;
  gap: 1.5rem;
  font-weight: 600;
}
</style>
