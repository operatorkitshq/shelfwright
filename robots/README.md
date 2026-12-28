# robots.txt rules for AI shopping assistants

Assistants only recommend what their crawlers may read. Two kinds of bots matter:

| Bot | Company | What it does | Advice |
|---|---|---|---|
| OAI-SearchBot | OpenAI | ChatGPT search and shopping results | **Allow** |
| ChatGPT-User | OpenAI | Reads a page when a user asks ChatGPT about it | **Allow** |
| PerplexityBot / Perplexity-User | Perplexity | Perplexity answers and shopping | **Allow** |
| bingbot | Microsoft | Bing, Microsoft Copilot (and partners that use Bing) | **Allow** |
| Googlebot | Google | Search, Shopping, AI Overviews, AI Mode | **Allow** |
| Claude-SearchBot / Claude-User | Anthropic | Claude search and page reading | Allow |
| Applebot | Apple | Siri, Spotlight, Safari suggestions | Allow |
| GPTBot | OpenAI | Model training | Your choice |
| Google-Extended | Google | Gemini training (not Search) | Your choice |
| CCBot | Common Crawl | Public dataset used for training | Your choice |

Blocking the training bots does not remove you from search or shopping answers. Blocking the search bots does.

## Ready-to-paste block

```
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: PerplexityBot
User-agent: Perplexity-User
User-agent: Claude-SearchBot
User-agent: Claude-User
User-agent: Applebot
Allow: /
Disallow: /cart
Disallow: /checkout
Disallow: /account

# Optional: block training only
# User-agent: GPTBot
# User-agent: Google-Extended
# User-agent: CCBot
# Disallow: /

Sitemap: https://YOURSTORE.com/sitemap.xml
```

Also check your firewall or bot protection (Cloudflare "Block AI bots", Wordfence, Sucuri): a robots.txt "Allow" does nothing
if the firewall blocks the bot. In Cloudflare, Security > Bots: keep "AI Scrapers and Crawlers" off, or allow the search bots
listed above as verified bots.
