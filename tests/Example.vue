<template>
  <p class="message">{{ greeting }}</p>
</template>

<script setup lang="ts">
const greeting: string = 'Hello, SourceLens!'
</script>

<style lang="less">
@accent: #4080ff;
.message {
  color: @accent;
  &:hover { opacity: 0.8; }
}
</style>
