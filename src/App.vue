<script setup>
import ToastStack from '@/components/ui/ToastStack.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
</script>

<template>
  <RouterView />
  <ToastStack />
  <ConfirmDialog />
</template>
