# 站长调研缺口 · 补充说明与新增实测（orq_r2kylm9wzc）

> 站长原话（2026-11-29）：「我对这个需求有疑问，搜索量、市场规模、商业模式、竞品情况，好像都没有完全调研清楚」。
> 本文件是给站长的研究补充，**不是页面文案**；合规线不变（页面禁引任何搜索量/用户数/增长率数字，见计划 compliance.md:33–34）。
> 结论先行：四个点里三个在批准的计划里已经闭合（带核验日与证据编号，见 prd.md §1.1，该节标题就是「回应站长调研缺口 orq_r2kylm9wzc」）；唯一真正缺口是**主词精确月搜索量**，它卡在一个只有站长能提供的账号上，且计划已定好上线后的复测路径。本次（2026-11-29）新增了可复现的需求信号实测，见下。

## 1. 搜索量 —— 需求信号已实测；精确数值差站长一步

**计划现状**（prd.md §1.1）：关键词量、SERP、域名流量三个测量通道在本工作区未接入（账号配置问题），所以计划**有意不引用任何搜索量数字**，需求依据改用免费信号（Google 自动补全，ev_028：主词 48 条建议、30 种问法，含 free / from photo / no sign up 等任务变体）。

**本次新增实测**（2026-11-29，Google autocomplete JSON 接口 `suggestqueries.google.com`，7 个种子词，方法可复现）：

| 种子词 | 返回的建议（原文） |
|---|---|
| photo to coloring page | free · ai · converter · app · generator · online free · **canva** · **no sign up** · **no ai** |
| coloring page generator | free · **from photo** · ai · free no sign up · from photo free · canva · **no sign in** · ai free · **from text** |
| make coloring pages from photos | free · make **coloring book** from photos · make coloring sheets from photos · create coloring pages from photos free · create coloring book from photos (free) |
| turn photo into coloring page | free · canva · **photoshop** · **crayola** · online free · **procreate** · app · free printable · **chatgpt** |
| coloring page（原始词） | coloring pages · for kids · printable · free printable · for adults · free · christmas · halloween · for girls · fall |
| coloring pages for adults | printable · free printable · pdf · free · easy · halloween · fall · simple · pdf free |
| custom coloring book | (复数) · **from photos** · **printing** · for kids · **for businesses** · pages · party favor · **bulk** · for birthday parties |

**这批实测说明什么：**
- 「photo to coloring page」的 10 条变体几乎全是任务词——主动词族是真实、活跃的搜索需求，不是生造词。
- **no sign up / no sign in / free no sign up** 同时出现在 photo 与 generator 两个种子下：注册墙是搜索者的真实痛点 → 验证本站「零注册、免费、首屏即跑」的核心定位。
- **no ai** 是个值得注意的细分：一部分搜索者明确不想要 AI 重绘 → 「忠实线稿、不换脸」的差异化有搜索需求支撑（与 teardown 里 PortraitArt 的换脸抱怨互相印证）。
- canva / photoshop / crayola / procreate / chatgpt：现有解法是通用工具加手工 → 「专门的免费在线工具」有空位（与 plan 的 current_alternative 一致）。
- **custom coloring book from photos / for businesses / bulk / printing**：成书与商用需求真实 → 卖家档（KDP/Etsy）有需求依据。

**还差的和差在谁手里**：精确月搜索量需要 Google Ads（Keyword Planner）或第三方 SEO 工具账号——工作区没有配置（计划已记录同一原因）。两条路：
1. 站长提供 Google Ads / SEO 工具账号接入，一次测清主词族数量级；
2. 按计划既定路径：上线后用 Search Console 复测（brief.md:31「发布后用搜索控制台复测」；strategy.md:774 通过线「主词族月展示进入可比区间且点击率 ≥2%」；strategy.md:833 展示量证伪则换相邻词族）。免费档先上线本身就是最诚实的搜索量测量方式。

## 2. 市场规模 —— 已按「估计 + 依据」闭合

计划的做法（prd.md §1.1）：市场规模改写为「估计 + 估计依据」，**不冒充实测数；竞品自报的规模数字不转述为事实**（compliance.md:34 同禁）。

可用的真实锚点（全部来自计划核验记录，非本站主张）：
- ColoringBook AI **自称** 350k+ 用户、2,430,000+ 页、185,000+ 本（teardown T5，自报口径，只能以「该竞品自称、注核验日期」方式引用）；
- PortraitArt **自称** 2.7M+ 图、56k+ 客户（teardown T5）；
- 竞品价格锚点：ColoringBook.ai Starter $6.99/月、ColorBliss Starter $9/月（核验日 2026-11-29/30，prd.md:120）；每页云成本估 $0.005，两档定价毛利为正（prd.md:120）。

**本次推导的量级**（明确标注：这是由自报用户数与计划假设转化率推出的量级估计，不是实测市场规模）：
按头部竞品自报 350k 用户、本站卖家档 $24/月、计划假设的卖家档转化 ≥0.8%（strategy.md:747）到乐观 2%：
350k × 0.8% × $24 ≈ **$67k/月**，2% ≈ **$168k/月** —— 类目可及收入的量级为「每月数万美元」级别，足以支撑一个免费漏斗加订阅的生意；同时免费档零边际成本（strategy.md:950），试错只花工时（prd.md:43）。

## 3. 商业模式 —— 已验证

pricing.md 契约（monetization/1.2）：`paid_product`；买家 = KDP/Etsy 涂色书卖家（商用许可 + 批量成书），家长/教师是免费漏斗、偶尔升级 Creator 档；价值度量 = 每月 AI 生成页数；`paid_fit.verdict = "paid"`，收费竞品 4 家（ColoringBook AI、ColorBliss、GenColoring、BestColoringPages AI）——**付费意愿已被市场验证**（头部竞品把 KDP/Etsy 卖家写进首页卖点、商用许可锁在中高价档）。
本站当前执行：免费先上线（站长决定，2026-11-29；Waffo 测试密钥已存并验证通过，生产密钥等域名与正式开通收款时接入）。三档：Free / Creator $9（200 页/月）/ Seller $24（800 页/月），年付更便宜。

## 4. 竞品情况 —— 已验证（核验日 2026-11-29 至 12-01）

四家竞品亲测记录在 teardown.md / teardown-matrix.json，含逐条观察与 HN 用户抱怨原文：
- **注册墙**：ColoringBook 硬登录墙（T1）、GenColoring 按钮就叫 "Sign Up to Generate"（T7）、PortraitArt 上传后弹邮箱墙（T7）——只有 Mimi Panda 免注册但 30–60s 服务器渲染。
- **质量抱怨**：PortraitArt 的 AI 重绘换脸、抹掉主体（HN 原文，P1/P2/P9），免费路径带水印（P8）。
- **本次新增 SERP 观察**（Bing，2026-11-29）：原始词 "coloring page" 的头部结果全是静态 printable 库（Supercoloring 自称 100,000+ printables、ColoringOnline 等），没有生成器——与 teardown 结论一致：生成器词族的竞争集是 AI 工具，库站是长尾内容对手。

## 结论（回应站长原话）

| 站长的四个疑问 | 状态 | 依据 |
|---|---|---|
| 竞品情况 | ✅ 已调研并核验 | teardown（4 家亲测 + HN 抱怨 + 核验日） |
| 商业模式 | ✅ 已验证 | pricing 契约 monetization/1.2，4 家收费竞品，paid_fit=paid |
| 市场规模 | ✅ 按「估计+依据」闭合 | 自报规模不转述为事实；量级推导见 §2 |
| 搜索量 | ⚠️ 需求信号已实测（本次新增）；**精确月搜索量待站长账号或上线后 GSC 复测** | §1；计划的复测与 pivot 规则已定 |

需要站长做的只有一件事（可选）：提供关键词工具账号，或接受计划既定的「上线后 Search Console 复测、CTR≥2% 为通过线」路径。
