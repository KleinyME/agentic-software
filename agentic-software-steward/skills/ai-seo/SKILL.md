---
name: ai-seo
description: "Optimize pages for search rankings and AI answer engines (ChatGPT, Gemini, AI Overviews, Perplexity) via extractable facts, JSON-LD graphs, and query gaps."
disable-model-invocation: true
---

# AI SEO & Answer Engine Optimization (AEO / GEO)

Distilled from `coreyhaines31/marketingskills` (`ai-seo`), `addyosmani/agentic-seo`, and `every-app/open-seo`. Modern buyers discover local and B2B services through **both** traditional search SERPs/Maps and AI answer synthesis. Every public marketing, service, location, and comparison page must be effortless for both humans and answer crawlers to parse, verify, and cite.

## 1. Agent-Readable HTML & Crawler Access

- **Server/static HTML first:** Primary copy, headings, services, pricing facts, locations, FAQs, and contact details must render in initial static HTML (`dist/**/*.html`), never trapped behind client-only JS hydration, accordion mounts that omit DOM nodes, or blocked crawler rules.
- **Crawler & discovery surfaces:**
  - `robots.txt` must permit search and answer crawlers (`Googlebot`, `Bingbot`, `OAI-SearchBot`, `GPTBot`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`) on production while preserving `noindex` on private review previews.
  - Keep `sitemap.xml` accurate to canonical production `200 OK` routes and maintain a concise, truthful `/llms.txt` summarizing offers, pricing, service area, and canonical URLs.

## 2. Extractable Answer Architecture (How LLMs Choose Citations)

Answer engines cite pages that resolve specific buyer questions cleanly without fluff:
- **Direct-answer lead blocks:** Under question or service `<h2>`/`<h3>` headings matching real buyer phrasing (*"How much does custom cabinetry cost in Green Bay?"*, *"Do I own my website if I cancel Care?"*), open with a **40–65 word factual answer paragraph** before expanding into nuance.
- **Structured comparison & specification tables:** Use semantic `<table>` or `<dl>` blocks for deliverables, timelines, service areas, material specs, and pricing tiers—models extract structured rows far more reliably than buried prose.
- **Specific, verifiable entity facts:** Name exact cities/counties served, verifiable credentials, real attributed customer reviews (never fabricated!), booking URLs, phone numbers, and concrete process steps.

## 3. Connected JSON-LD Entity Graph

Emit valid `application/ld+json` whose claims **strictly match visible page copy** (never stuff invisible offers or ratings into schema):
- Connect `@id` nodes cleanly: `LocalBusiness` (or specific subtype like `HomeAndConstructionBusiness`, `ProfessionalService`, `Store`) + `WebSite` + `Service` / `Offer` + `FAQPage` (only when real Q&A appears visibly on that route) + `potentialAction` (`ReserveAction` / `ContactAction` pointing to the verified booking or contact URL).
- Include verified `sameAs` social/profile links (Google Maps, Facebook, Instagram, LinkedIn, YouTube) only when confirmed for that exact business.

## 4. Striking-Distance & Query-Gap Loop

When Search Console, OpenSEO, or buyer-panel evidence is available:
1. **Striking-distance queries (positions 4–20 / high impressions, low CTR):** Sharpen `<title>`, meta description, H1/H2 intent alignment, and add the missing direct-answer section or table on the existing ranking URL before minting duplicate pages.
2. **Zero-citation buyer prompts:** Inspect which competitor URLs AI engines cite for unbranded local/category prompts, identify the missing proof surface (transparent pricing page, process breakdown, local project gallery, or `vs` comparison page), and ship a grounded page addressing that exact buyer question.
