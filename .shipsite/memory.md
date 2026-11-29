# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-11-29 · 收款平台用 Waffo：业主已存测试密钥并验证通过（测试模式）；生产密钥等网站有自己的域名、正式开通收款时再申请接入。 — why: 网站先免费上线，登录和付费入口延后；测试密钥留给以后预览试买验证。 (from dijiang:turn_9f787d6f93b048fb8076)

## Open issues
- 2026-11-29 · Free-first launch (owner keys not added): no sign-in/checkout controls anywhere; pricing CTAs are an aria-disabled "Coming soon" button; /account/ shows a coming-soon card; the text tool's worker answers openai_not_conne — why: Build check free_first_entry_points blocks any data-shipsite-google-login / data-shipsite-checkout control until GOOGLE_CLIENT_ID/SECRET, OPENAI_API_KEY and PAYMENT_API_KEY are added; the paid/auth code paths stay in ChromeClient, AccountClient, PricingPlans a (from run_a61ea7bd-e87)

## Lessons
- 2026-11-29 · Coloring Page Generator 设计已交付：纯白纸底 + 墨线勾边 + 蜡笔红 (#CB2431) 主按钮的方向（aesthetic_direction 被判“暖纸系默认款”但业主未反对，保留）；渲染测得的固定坑：手机 390 导航必须单行/折入菜单，工具结果必须原地折叠输入区才能留在首屏，check_design 的 changes 只传真正改动的顶层字段。 — why: 下轮设计/修复不必重学：check_design 曾判方向名默认款（顾问性，通过）；render_draft 六个阻断项的修法已写进 design_system/visual_recipe.css，改动时勿删这些状态规则。 (from run_a5b6c72b-0eb-design)
- 2026-11-28 · check_design 的 changes 参数绝不能把未改动字段传 null（会清空契约）；只传真正改动的顶层字段。 — why: turn 1 曾因此把整份契约清成 4 字符，靠重发全文才恢复。 (from run_24122d5c-eb2-design)
