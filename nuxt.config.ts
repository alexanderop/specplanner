export default defineNuxtConfig({
  ssr: false,
  devtools: { enabled: false },
  css: ['~/assets/css/main.css'],
  vite: {
    optimizeDeps: {
      include: ['lz-string', 'vuedraggable', 'roughjs', 'idb-keyval', '@vueuse/integrations/useIDBKeyval'],
    },
  },
  app: {
    head: {
      title: 'SPECPLANNER — AFK Orchestration Console',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content: 'Brainstorm and share AFK coding orchestration pipelines.',
        },
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Caveat:wght@500;600;700&family=Kalam:wght@300;400;700&display=swap',
        },
      ],
    },
  },
})
