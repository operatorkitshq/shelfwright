# Shelfwright: is your online store readable by AI shopping assistants?

ChatGPT, Perplexity, Microsoft Copilot and Google AI Mode now answer "what should I buy?" questions.
They can only recommend products they can read: price, stock, brand, barcode (GTIN), reviews, shipping and returns.

**Free online check (20 seconds, no sign-up): https://shelfwright.user-d79.workers.dev/**

It scores a store out of 100 on:
- **Access**: does robots.txt let OAI-SearchBot, ChatGPT-User, PerplexityBot, bingbot and Googlebot in? Sitemap? llms.txt?
- **Product data**: schema.org Product with price, currency, availability, brand, GTIN/MPN, SKU.
- **Trust signals**: ratings, shipping details, return policy, store identity (Organization).

Works with Shopify, WooCommerce and any store. It reads only public pages.

## What is in this repo (free, MIT)
- `check.js`: the checker itself (runs in Cloudflare Workers, Deno, Node 20+). `import { check } from "./check.js"; await check("yourstore.com")`
- `robots/README.md`: which AI bots to allow, which ones are training-only, and a ready-to-paste robots.txt block.
- `llms-txt-template.md`: an llms.txt template for stores.

## Fix kit
The paid **AI-Ready Store Kit** ($29) has the copy-paste Shopify snippet (Product + variants, GTIN, reviews, shipping,
returns), a WooCommerce plugin file, store identity data, and a step-by-step guide to the free merchant programs
(Google, Microsoft, ChatGPT, Perplexity): https://shelfwright.user-d79.workers.dev/kit/
