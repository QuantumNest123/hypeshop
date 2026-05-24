# HypeShop — Apple-техника в Москве

Премиальный лендинг для точки продажи Apple-техники на Горбушкином дворе.

**Demo:** [hypeshop.pages.dev](https://hypeshop.pages.dev)

## Stack

- Vanilla HTML / CSS / JS (нет билд-пайплайна, открывается напрямую)
- Lenis 1.1.20 — инерционный smooth scroll
- Canvas 2D — фоновый mesh-gradient, hero-sparkles, apple-констелляция
- Google Fonts: Inter Tight, Inter, JetBrains Mono
- Apple Scene7 CDN — продуктовые фото с альфа-каналом
- Yandex Static Maps API — карта Горбушкина двора

## Структура

```
hypeshop/
├── index.html      — разметка + preloader + hero + caталог + about + reviews + contacts
├── styles.css      — design tokens, responsive, hover-guards, swipe-carousel на mobile
├── script.js       — preloader, Lenis, IntersectionObserver reveals, canvas-анимации
└── assets/         — продуктовые PNG (alpha), карта, favicon
```

## Локальный запуск

```bash
open -a "Google Chrome" index.html
```

## Адаптив

- **Desktop (≥1101)** — apple-логотип height-driven (110% от hero), grid 3-col каталог
- **iPad/tablet (768–1100)** — width-driven apple, grid 2-col
- **Mobile (≤767)** — apple смещён вниз (top: 70%), каталог → swipe-карусель с snap

## Деплой

Cloudflare Pages, прямой upload через wrangler.
