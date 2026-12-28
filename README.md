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

## Use it from Claude, ChatGPT or Cursor (remote MCP server)

Free, no key. Server URL: `https://shelfwright.user-d79.workers.dev/mcp` (Streamable HTTP).

- Claude Code: `claude mcp add --transport http shelfwright https://shelfwright.user-d79.workers.dev/mcp`
- Claude.ai / ChatGPT: add a custom connector with the URL above.
- Cursor / VS Code: `{ "mcpServers": { "shelfwright": { "url": "https://shelfwright.user-d79.workers.dev/mcp" } } }`

One tool, `check_store(url)`: score out of 100 plus each check and its fix. Try: "check allbirds.com and tell me what to fix first".

## Guides

- [How to get your products into ChatGPT Shopping](https://shelfwright.user-d79.workers.dev/guides/chatgpt-shopping-get-products-listed/)
- [robots.txt for AI bots: what to allow, what to block](https://shelfwright.user-d79.workers.dev/guides/robots-txt-ai-bots/)
- [Shopify structured data: GTIN, reviews, shipping, returns](https://shelfwright.user-d79.workers.dev/guides/shopify-structured-data-gtin/)
- [All guides](https://shelfwright.user-d79.workers.dev/guides/)

## Fix kit
The paid **AI-Ready Store Kit** ($29) has the copy-paste Shopify snippet (Product + variants, GTIN, reviews, shipping,
returns), a WooCommerce plugin file, store identity data, and a step-by-step guide to the free merchant programs
(Google, Microsoft, ChatGPT, Perplexity): https://shelfwright.user-d79.workers.dev/kit/
