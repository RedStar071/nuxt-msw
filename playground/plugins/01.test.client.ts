export default defineNuxtPlugin(async () => {
  await $fetch('/api/user').then((res) => console.log('plugin', res))
})
