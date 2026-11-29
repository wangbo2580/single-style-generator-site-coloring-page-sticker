// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>;
// the platform ships no stylesheet of its own, so the site's look is this
// recipe and the styles its engineer writes. Rules that fetch, execute or
// cover the page are not allowed in it.
//
// The system: pure white paper, ink outlines, one crayon-red accent. Cards are
// the paper tone one step from the ground with a 2.5px ink outline; controls
// are flat fills with 10px corners; photos sit in ink-framed print frames.
export const recipeStyles: string = `
:root{--background:#FFFFFF;--surface:#F6F4EE;--surface-deep:#EFECE3;--text:#1C1A17;--muted:#5C574F;--accent:#CB2431;--accent-deep:#A31723;--accent-press:#8E1220;--accent-soft:#FDF0EE;--secondary:#2A6F97;--ink:2.5px solid #1C1A17;--ink-thin:2px solid #1C1A17;--line:#D8D3C6;--radius-card:14px;--radius-control:10px;--container:1200px;--space-related:12px;--space-group:28px;--space-section:64px;font-size:17px}
*,*::before,*::after{box-sizing:border-box}
html{background:var(--background);color:var(--text);font-family:'Nunito','Segoe UI',sans-serif;line-height:1.6;-webkit-text-size-adjust:100%}
body{margin:0}
img{max-width:100%}
h1,h2,h3,h4{font-family:'Baloo 2','Trebuchet MS',sans-serif;font-weight:600;text-wrap:balance;line-height:1.15;margin:0}
p,li,figcaption{text-wrap:pretty;margin:0}
p+p{margin-top:0.7em}
h1{font-size:clamp(34px,5vw,72px);letter-spacing:-0.02em}
h2{font-size:clamp(24px,2.6vw,30px)}
h3{font-size:20px}
a{color:inherit}
a:focus-visible,button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible,summary:focus-visible,[tabindex]:focus-visible{outline:3px solid var(--secondary);outline-offset:2px}
.container{max-width:var(--container);margin-inline:auto;padding-inline:clamp(16px,4vw,32px)}
.reading{max-width:72ch}
.reading-narrow{max-width:56ch}
.skip-link{position:absolute;left:8px;top:0;width:1px;height:1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;background:var(--text);color:#fff;z-index:60;font-weight:700;text-decoration:none}
.skip-link:focus{width:auto;height:auto;padding:10px 18px;overflow:visible;clip:auto;border-radius:0 0 var(--radius-control) 0}
/* ------------------------------------------------------------------ header */
.site-header{padding:14px 0 0}
.site-bar{display:flex;align-items:center;gap:22px;padding:10px 0}
.brand{display:flex;align-items:center;gap:12px;text-decoration:none;font-family:'Baloo 2',sans-serif;font-weight:700;font-size:19px;color:var(--text)}
.brand img{width:42px;height:42px;display:block}
.site-nav{display:flex;align-items:center;gap:6px}
.site-nav a{display:inline-block;color:var(--text);text-decoration:none;font-weight:700;padding:10px 12px;border-radius:8px}
.site-nav a:hover{color:var(--accent)}
.site-nav a[aria-current="page"]{color:var(--accent);text-decoration:underline;text-underline-offset:4px}
.nav-cta{margin-left:auto}
.nav-cta a{display:inline-block;color:var(--text);font-weight:700;text-decoration:underline;text-underline-offset:3px;padding:10px 4px}
.nav-cta a:hover{color:var(--accent)}
.nav-menu{display:none}
.nav-menu summary{list-style:none;cursor:pointer;display:inline-flex;align-items:center;gap:8px;border:var(--ink-thin);border-radius:var(--radius-control);background:#fff;min-height:44px;padding:8px 16px;font:inherit;font-weight:700;color:var(--text)}
.nav-menu summary::-webkit-details-marker{display:none}
.nav-menu[open] summary{background:var(--surface)}
.nav-menu .nav-panel{position:absolute;left:16px;right:16px;top:64px;background:#fff;border:var(--ink);border-radius:var(--radius-card);padding:10px;box-shadow:0 10px 24px rgba(28,26,23,.14);z-index:50}
.nav-menu .nav-panel a{display:block;padding:12px 14px;font-weight:700;text-decoration:none;border-radius:8px}
.nav-menu .nav-panel a:hover{background:var(--surface)}
/* -------------------------------------------------------------------- hero */
.hero{padding-block:30px 40px}
.lede{max-width:60ch;margin-top:10px;color:var(--muted);font-size:18px;text-wrap:balance}
.page-head{padding-block:30px 10px}
.page-head .lede{max-width:66ch;margin-top:12px}
.crumbs{font-size:14.5px;color:var(--muted);padding:18px 0 0}
.crumbs a{color:var(--muted)}
/* -------------------------------------------------------------------- tool */
.tool-row{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:32px;align-items:start;padding-block:22px 44px}
.tool-col{max-width:860px;width:100%;padding-block:12px 44px}
.tool-follow{margin-top:14px;font-size:15.5px;color:var(--muted);max-width:72ch}
.tool-quietlinks{margin-top:14px;display:flex;flex-wrap:wrap;gap:8px 30px}
.tool-card{position:relative;background:var(--surface);border:var(--ink);border-radius:var(--radius-card);padding:26px}
.tool-card.single{max-width:860px;margin-inline:auto;width:100%}
.paper-tab{display:block;width:max-content;max-width:100%;margin:0 0 14px auto;background:transparent;color:#6B5F57;padding:3px 12px;border:1.5px solid #DCD4CA;border-radius:6px;font-weight:600;font-size:14.5px}
.drop-zone{border:2.5px dashed var(--text);border-radius:var(--radius-control);background:transparent;padding:26px 20px;text-align:center;transition:border-color .2s,background .2s;cursor:pointer}
.drop-zone:hover{border-color:var(--accent)}
.drop-zone.is-dragover{background:var(--accent-soft);border-color:var(--accent)}
.drop-zone p{color:var(--muted);margin-top:8px;font-size:15.5px}
.drop-zone .picked-name{color:var(--text);font-weight:700;margin-top:10px;font-size:15.5px;overflow-wrap:anywhere}
.drop-zone .picked-preview{margin-top:12px;display:inline-block;border:var(--ink-thin);border-radius:8px;max-height:180px;max-width:100%;overflow:hidden;background:#fff}
.drop-zone .picked-preview img{display:block;max-height:180px;width:auto;max-width:100%;margin:0 auto}
.btn-choose{display:inline-flex;align-items:center;gap:8px;background:#fff;color:var(--text);border:2px solid var(--text);border-radius:var(--radius-control);min-height:44px;padding:8px 20px;font:inherit;font-weight:600;cursor:pointer}
.btn-choose:hover{background:var(--surface)}
.btn-choose:active{background:var(--text);color:#fff}
.tool-controls{display:flex;flex-wrap:wrap;gap:14px;align-items:center;margin-top:16px}
.tool-controls label{font-weight:700}
.select-wrap{position:relative;display:inline-flex}
.select-wrap select{appearance:none;background:#fff;border:2px solid var(--text);border-radius:var(--radius-control);padding:9px 36px 9px 14px;font:inherit;color:var(--text);cursor:pointer;min-height:44px}
.select-wrap select:hover{border-color:var(--accent)}
.select-wrap::after{content:"";position:absolute;right:14px;top:50%;width:9px;height:9px;border-right:2.5px solid var(--text);border-bottom:2.5px solid var(--text);transform:translateY(-70%) rotate(45deg);pointer-events:none}
.btn-primary{display:inline-flex;align-items:center;justify-content:center;gap:8px;background:var(--accent);color:#FFFFFF;border:2.5px solid var(--accent);border-radius:var(--radius-control);min-height:48px;padding:10px 26px;font:inherit;font-weight:700;cursor:pointer;transition:background .15s,transform .1s;text-decoration:none}
.btn-primary:hover{background:var(--accent-deep);border-color:var(--accent-deep)}
.btn-primary:active{background:var(--accent-press);border-color:var(--accent-press);transform:translateY(2px)}
.btn-primary[aria-disabled="true"]{background:var(--accent);color:#fff;border-color:var(--accent);cursor:pointer;transform:none}
.btn-primary[aria-disabled="true"]:hover{background:var(--accent-deep,#a01030);border-color:var(--accent-deep,#a01030)}
.btn-secondary{background:#fff;color:var(--text);border:2px solid var(--text);border-radius:var(--radius-control);min-height:44px;padding:8px 20px;font:inherit;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:8px}
.btn-secondary:hover{background:var(--surface)}
.btn-secondary:active{background:var(--text);color:#fff}
.tool-hint{margin-top:12px;font-size:15px;color:var(--muted)}
.tool-error{margin-top:14px;background:#fff;border:var(--ink-thin);border-left:6px solid var(--accent);border-radius:var(--radius-control);padding:14px 16px;font-size:15.5px}
.tool-error strong{display:block;font-family:'Baloo 2',sans-serif;font-size:17px;margin-bottom:4px}
.tool-error p{color:var(--muted)}
/* working state */
.working{display:none;margin-top:18px;background:#fff;border:var(--ink-thin);border-radius:var(--radius-control);padding:16px}
.working .stage{font-weight:700}
.working .bar{height:8px;background:var(--surface);border:1.5px solid var(--line);border-radius:4px;overflow:hidden;margin-top:8px}
.working .bar span{display:block;height:100%;width:35%;background:var(--accent);animation:fill 1.1s ease-in-out infinite alternate}
@keyframes fill{from{width:18%}to{width:86%}}
@keyframes result-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.working .chips{display:flex;gap:10px;margin-top:10px;font-size:14.5px;color:var(--muted);flex-wrap:wrap}
.working .chips .done{color:var(--text);font-weight:700}
/* result */
.result{display:none;margin-top:20px;background:#fff;border:var(--ink);border-radius:var(--radius-control);padding:18px}
.tool-card[data-state="working"] .working{display:block}
.tool-card[data-state="result"] .result{animation:result-in .35s ease}
.tool-card[data-state="result"] .result{
  display:grid;
  grid-template-columns:minmax(0,340px) minmax(0,1fr);
  column-gap:26px;row-gap:14px;align-items:start;
}
.tool-card[data-state="result"] .result figure{margin:0}
.tool-card[data-state="result"] .result-side{display:grid;gap:14px;align-content:start}
.tool-card[data-state="result"] .drop-zone{display:none}
.result-canvas-wrap{position:relative;border:var(--ink-thin);border-radius:8px;overflow:hidden;background:#fff}
.result-canvas-wrap canvas,.result-canvas-wrap img{display:block;width:100%;height:auto}
.result-canvas-wrap .photo-layer{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.result figcaption{font-size:15px;color:var(--muted);margin-top:8px}
.result-actions{display:grid;gap:10px;justify-items:start}
.compare{display:grid;grid-template-columns:auto minmax(24px,1fr) auto;gap:10px;align-items:center}
.compare span{font-weight:700;font-size:14.5px;white-space:nowrap}
.compare input[type=range]{accent-color:var(--accent);min-height:24px;width:100%}
.compare output{font-weight:700;white-space:nowrap;text-align:right;font-variant-numeric:tabular-nums}
.reset-row{margin-top:12px}
/* aside */
.aside-card{border:var(--ink);border-radius:var(--radius-card);padding:22px;background:#fff}
.aside-card h2{font-size:20px;margin-bottom:12px}
.aside-card ul{list-style:none;margin:0;padding:0}
.aside-card li{margin-bottom:10px;font-size:16px}
.aside-card li strong{display:block}
.alt-link,.quiet-link{display:inline-block;color:var(--text);text-decoration:underline;text-underline-offset:3px;font-weight:600;min-height:24px;cursor:pointer}
.alt-link:hover,.quiet-link:hover{color:var(--accent)}
/* ----------------------------------------------------------------- sections */
.section{padding-block:48px}
.section-head{max-width:72ch;margin-inline:0}
.section p.standfirst{color:var(--muted);font-size:17.5px;margin-top:12px}
.section-body{margin-top:16px}
.section-body a,.prose a{color:var(--secondary);text-decoration:underline;text-underline-offset:3px}
.section-body a:hover,.prose a:hover{color:var(--accent-deep)}
.split{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:36px;align-items:start}
.split .section-head{margin-inline:0}
.flow-col{max-width:72ch;margin-inline:0}
.stack-list{display:grid;gap:18px;margin-top:18px}
.stack-list h3{font-size:19px;margin:0}
.stack-list p{margin:4px 0 0;color:var(--muted);font-size:16px}
.steps{margin:8px 0 0;padding:0;list-style:none;counter-reset:step}
.steps li{counter-increment:step;margin-bottom:14px;padding-left:34px;position:relative}
.steps li::before{content:counter(step);position:absolute;left:0;top:2px;width:24px;height:24px;border:var(--ink-thin);border-radius:50%;background:#fff;font-weight:700;font-size:14px;display:flex;align-items:center;justify-content:center;font-variant-numeric:tabular-nums}
.steps li strong{display:block}
.steps li p{color:var(--muted);font-size:16px}
.print-frame{border:var(--ink);border-radius:var(--radius-card);overflow:hidden;background:#fff;margin:0}
.print-frame img{display:block;width:100%;height:auto}
.print-frame figcaption{padding:10px 14px;font-size:14.5px;color:var(--muted);border-top:2px solid var(--line)}
.print-frame figcaption a{color:var(--muted)}
.cards{display:grid;grid-template-columns:repeat(2,1fr);gap:22px}
.cards.stack{grid-template-columns:1fr;gap:14px}
.cards.two{grid-template-columns:repeat(2,1fr)}
.card{background:var(--surface);border:var(--ink);border-radius:var(--radius-card);padding:20px}
.card h3{font-size:19px;margin-bottom:6px}
.card p{color:var(--muted);font-size:16px}
.card.wide-media .card-media{border:var(--ink);border-radius:10px;overflow:hidden;margin-bottom:14px;background:#fff}
.card.wide-media .card-media img{display:block;width:100%;height:auto}
/* tables */
.table-wrap{overflow-x:auto;border:var(--ink);border-radius:var(--radius-card);background:#fff}
table.sheet-table{border-collapse:collapse;width:100%;min-width:560px;font-size:16px}
table.sheet-table caption{text-align:left;font-weight:700;padding:14px 16px;font-family:'Baloo 2',sans-serif;font-size:17px}
table.sheet-table th,table.sheet-table td{border-top:2px solid var(--line);padding:11px 16px;text-align:left;vertical-align:top}
table.sheet-table thead th{border-top:none;background:var(--surface);font-family:'Baloo 2',sans-serif;font-weight:600;white-space:nowrap}
.table-checked{margin-top:10px;font-size:14px;color:var(--muted)}
table.sheet-table tbody th{font-weight:700;white-space:nowrap}
table.sheet-table td a{color:var(--secondary)}
/* --------------------------------------------------------------------- faq */
.faq{margin:14px 0 0;padding:0;list-style:none}
.faq-col{max-width:800px}
.faq details{background:var(--surface);border:var(--ink);border-radius:var(--radius-control);margin-bottom:12px}
.faq summary{cursor:pointer;list-style:none;padding:14px 18px;font-weight:700;min-height:44px;display:flex;align-items:center;gap:10px}
.faq summary::-webkit-details-marker{display:none}
.faq summary::after{content:"";margin-left:auto;width:9px;height:9px;border-right:2.5px solid var(--text);border-bottom:2.5px solid var(--text);transform:translateY(-30%) rotate(45deg);transition:transform .15s;flex:none}
.faq details[open] summary::after{transform:translateY(-30%) rotate(-135deg)}
.faq .faq-a{padding:0 18px 16px;color:var(--text)}
.faq .faq-a a{color:var(--secondary)}
/* ----------------------------------------------------------------- pricing */
.billing-toggle{display:inline-flex;border:var(--ink-thin);border-radius:999px;background:#fff;padding:4px;gap:4px;margin-top:14px}
.billing-toggle label{position:relative;display:inline-flex}
.billing-toggle input{position:absolute;inset:0;opacity:0;cursor:pointer}
.billing-toggle span{display:inline-flex;align-items:center;padding:8px 20px;border-radius:999px;font-weight:700;min-height:40px;color:var(--muted)}
.billing-toggle input:checked+span{background:var(--text);color:#fff}
.billing-toggle input:focus-visible+span{outline:3px solid var(--secondary);outline-offset:2px}
.billing-toggle .save-tag{font-size:13px;background:var(--accent-soft);color:var(--accent-deep);border-radius:999px;padding:1px 8px;margin-left:8px;font-weight:700}
.plans-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:22px;align-items:stretch;margin-top:26px}
.plan-card{background:var(--surface);border:var(--ink);border-radius:var(--radius-card);padding:24px;display:flex;flex-direction:column;gap:0;position:relative}
.plan-card.recommended{background:#fff;box-shadow:0 0 0 3px var(--accent)}
.plan-flag{width:max-content;margin:0 0 12px;background:var(--accent);color:#fff;font-weight:700;font-size:14px;padding:3px 12px;border-radius:6px}
.plan-name{font-family:'Baloo 2',sans-serif;font-weight:700;font-size:21px}
.plan-for{color:var(--muted);font-size:15.5px;margin-top:2px}
.footer-fresh{margin-top:10px;color:var(--muted);font-size:13.5px}
.price-row{display:flex;align-items:baseline;gap:10px;margin-top:16px;flex-wrap:wrap}
.price-big{font-family:'Baloo 2',sans-serif;font-weight:700;font-size:44px;line-height:1;letter-spacing:-0.01em;font-variant-numeric:tabular-nums}
.price-was{color:var(--muted);text-decoration:line-through;font-size:17px;font-variant-numeric:tabular-nums}
.price-unit{color:var(--muted);font-size:15.5px;font-variant-numeric:tabular-nums}
.price-note{color:var(--muted);font-size:14.5px;margin-top:4px;min-height:20px;font-variant-numeric:tabular-nums}
.price-note strong{color:var(--accent-deep)}
.plan-features{list-style:none;margin:16px 0 0;padding:0;flex:1}
.plan-features li{padding:7px 0 7px 26px;position:relative;font-size:15.5px;border-top:2px solid var(--line)}
.plan-features li:first-child{border-top:none}
.plan-features li::before{content:"";position:absolute;left:2px;top:14px;width:8px;height:8px;border-right:2.5px solid var(--accent);border-bottom:2.5px solid var(--accent);transform:rotate(45deg) translateY(-2px)}
.plan-features li.off{color:var(--muted)}
.plan-features li.off::before{border-color:var(--line)}
.plan-cta{margin-top:18px}
.plan-cta .btn-primary,.plan-cta .btn-secondary{width:100%;justify-content:center}
.plan-refund{font-size:13.5px;color:var(--muted);margin-top:8px;text-align:center}
.plan-refund a{color:var(--muted)}
.comparison-band{margin-top:40px}
.visually-hidden{position:absolute;width:1px;height:1px;margin:-1px;clip-path:inset(50%);overflow:hidden;white-space:nowrap}
.plan-card.is-featured{background:#fff;border:2px solid var(--accent)}
.price-billed{color:var(--muted);font-size:14.5px;margin-top:8px;font-variant-numeric:tabular-nums}
.price-save{color:var(--accent-deep);font-weight:700;font-size:14.5px;margin-top:2px}
.toggle-note{font-style:normal;font-size:13px;background:var(--accent-soft);color:var(--accent-deep);border-radius:999px;padding:1px 8px;margin-left:8px;font-weight:700}
.plans-fineprint{margin-top:18px;color:var(--muted);font-size:15px;max-width:72ch}
/* ----------------------------------------------------------------- contact */
.contact-grid{max-width:72ch;margin-inline:auto;padding-block:26px 44px}
.contact-form{background:var(--surface);border:var(--ink);border-radius:var(--radius-card);padding:24px}
.field{margin-top:16px}
.field label{display:block;font-weight:700;margin-bottom:6px}
.field .hint{font-weight:400;color:var(--muted);font-size:14.5px;margin-left:6px}
.field input,.field textarea,.field select{width:100%;background:#fff;border:2px solid var(--text);border-radius:var(--radius-control);padding:10px 14px;font:inherit;color:var(--text)}
.field textarea{min-height:150px;resize:vertical}
.field input:hover,.field textarea:hover,.field select:hover{border-color:var(--accent)}
.field input[aria-invalid="true"],.field textarea[aria-invalid="true"]{border-color:var(--accent)}
.status-line{margin-top:14px;font-weight:700;min-height:24px}
.status-line[data-kind="error"]{color:var(--accent-deep)}
.status-line[data-kind="ok"]{color:#1F6B3A}
.contact-side p{color:var(--muted);font-size:16px}
.field-label{display:block;font:inherit;font-weight:700;font-size:16.5px;margin:0 0 10px;color:var(--text)}
.tool-card textarea{width:100%;background:#fff;border:2px solid var(--text);border-radius:var(--radius-control);padding:10px 14px;font:inherit;font-size:16.5px;color:var(--text);min-height:150px;resize:vertical}
.tool-card textarea:hover{border-color:var(--accent)}
.tool-card textarea:focus-visible{outline:3px solid var(--accent);outline-offset:1px}
/* ------------------------------------------------------------------- legal */
.container-narrow{max-width:820px;margin-inline:auto;padding-inline:clamp(16px,4vw,32px)}
.legal-grid{display:grid;grid-template-columns:minmax(0,250px) minmax(0,1fr);gap:44px;align-items:start;padding-block:8px 0}
.legal-toc{position:sticky;top:16px;font-size:15px}
.legal-toc h2{font-size:16px;margin-bottom:10px}
.legal-toc ol{list-style:none;margin:0;padding:0}
.legal-toc a{display:block;padding:7px 12px;border-radius:8px;text-decoration:none;font-weight:700;color:var(--muted)}
.legal-toc a:hover{background:var(--surface);color:var(--text)}
.legal-body{max-width:72ch;padding:8px 0 56px}
.legal-block{padding:26px 0;scroll-margin-top:16px}
.legal-block h2{font-size:clamp(21px,2.4vw,25px);margin-bottom:4px}
.legal-block p{margin-top:12px}
.doc-list{list-style:disc;margin:14px 0 0;padding-left:1.25em}
.doc-list li{margin-top:10px}
.doc-list li::marker{color:var(--accent)}
.terms-blocks{padding:10px 0 56px;display:grid;gap:10px}
.term-block{padding:20px 0;scroll-margin-top:16px}
.term-block h2{font-size:clamp(21px,2.4vw,25px)}
.term-num{color:var(--accent);margin-right:6px}
.refund-cta{padding-block:14px 10px}
.refund-card{border:var(--ink);border-radius:var(--radius-card);background:var(--surface);padding:26px 28px;display:grid;gap:10px;justify-items:start;max-width:660px}
.refund-card h2{font-size:21px}
.refund-card p{color:var(--muted)}
.refund-card .btn-primary{margin-top:4px}
/* ------------------------------------------------------------------ footer */
.site-footer{background:var(--surface);border-top:var(--ink);padding:36px 0;margin-top:24px}
.footer-cols{display:flex;gap:64px;flex-wrap:wrap}
.footer-cols h3{font-size:16px;margin-bottom:8px}
.footer-cols a{display:block;color:var(--text);text-decoration:underline;text-underline-offset:3px;padding:4px 0;font-size:15px;margin-right:16px}
.footer-cols a:hover{color:var(--accent)}
.footer-note{margin-top:26px;font-size:14px;color:var(--muted);max-width:86ch}
/* ------------------------------------------------------------------- print */
.print-sheet{display:none}
@media print{
  body>*{display:none !important}
  body .print-sheet{display:block !important}
  .print-sheet img{width:100%;height:auto}
}
@media (prefers-reduced-motion:reduce){*{animation-duration:0.01ms!important;transition-duration:0.01ms!important}}
/* ------------------------------------------------------------------ phone */
@media (max-width:900px){
  .tool-row,.split{grid-template-columns:1fr}
  .cards,.plans-grid{grid-template-columns:1fr}
  .cards.two{grid-template-columns:1fr}
  .hero h1,.page-head h1{font-size:32px}
  .tool-card{padding:20px}
  .site-bar{flex-wrap:wrap;gap:12px}
  .site-nav{display:none}
  .nav-cta{margin-left:0}
  .nav-menu{display:block;position:relative;margin-left:auto}
  .site-bar .brand{margin-right:auto}
  .tool-card[data-state="result"] .result{display:block}
  .tool-card[data-state="result"] .result-side{margin-top:14px}
  .legal-grid{grid-template-columns:1fr;gap:22px}
  .legal-toc{position:static}
  .legal-toc ol{display:flex;flex-wrap:wrap;gap:6px}
  .legal-toc a{padding:6px 12px;background:var(--surface);border-radius:999px}
  .legal-toc a:hover{background:var(--surface-deep)}
  .price-big{font-size:40px}
}
@media (max-width:480px){
  .working .chips{gap:6px}
  .result-actions .btn-secondary{flex:1 1 auto;justify-content:center}
  .compare{gap:8px}
}

/* text tool single-line input + example credit (repair) */
.tool-card input[type="text"]{width:100%;background:#fff;border:2px solid var(--text);border-radius:var(--radius-control);padding:10px 14px;font:inherit;font-size:16.5px;color:var(--text);}
.tool-card input[type="text"]:hover{border-color:var(--accent)}
.tool-card input[type="text"]:focus-visible{outline:3px solid var(--accent);outline-offset:1px}
.example-row{margin-top:12px}
.example-credit{margin:6px 0 0;font-size:12.5px;line-height:1.5;color:#6b6257}
.example-credit a{color:inherit}
.home-text-tool{margin-top:56px}
.tool-card [data-primary]:hover,.tool-card [data-choose]:hover{filter:brightness(.93)}
.quiet-link:hover{text-decoration-thickness:2px}
@media (min-width:900px){.result-canvas-wrap canvas{max-height:38vh;width:auto;max-width:100%}}
`;
