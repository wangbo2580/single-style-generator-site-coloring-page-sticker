// Words the site's own code writes for a visitor: tool labels, states,
// errors, chrome. Pages pass uiStringsFor(config.language) to client tools
// as props; client components never import site config or content directly.

export type UiStrings = {
  chrome: {
    menuOpen: string;
    menuClose: string;
    signIn: string;
    signOut: string;
    account: string;
    mainNav: string;
    skipToContent: string;
    signInStarting: string;
    tagline: string;
  };
  textTool: {
    cardLabel: string;
    placeholder: string;
    notReady: string;
    ready: string;
    working: string;
    stageSend: string;
    stageDraw: string;
    stageFinish: string;
    resultTitle: string;
    resultNote: string;
    download: string;
    print: string;
    pdf: string;
    paperLetter: string;
    paperA4: string;
    paperLabel: string;
    errorEmpty: string;
    errorAuthTitle: string;
    errorAuth: string;
    errorKeyTitle: string;
    errorKey: string;
    errorQuota: string;
    errorRate: string;
    errorServer: string;
    upgradeCta: string;
    signInCta: string;
    seePlans: string;
    getMore: string;
    remainingOne: string;
    remainingMany: string;
    examplesLabel: string;
    examplesHint: string;
    freeFacts: string;
    progressLabel: string;
    resultAltPrefix: string;
    truncatedNote: string;
    errorQuotaTitle: string;
    errorRateTitle: string;
    errorServerTitle: string;
    errorModerationTitle: string;
    errorModeration: string;
    photoLink: string;
    upgradeMore: string;
    ariaProgress: string;
  };
  home: {
    faqTitle: string;
    tipScene: string;
    tipPhotoLead: string;
    tipPhotoLink: string;
    tipPhotoTail: string;
    stepsFigureCaption: string;
    stepsFigureAlt: string;
    printFigureCaption: string;
    printFigureAlt: string;
    asideFigureCaption: string;
    asideFigureAlt: string;
    useCasesFigureCaption: string;
    useCasesFigureAlt: string;
    tipFigureCaption: string;
    tipFigureAlt: string;
    examples: string[];
  };
  photoTool: {
    choose: string;
    chooseHint: string;
    chooseButton: string;
    engineLoading: string;
    engineIdle: string;
    engineFailed: string;
    notReady: string;
    ready: string;
    working: string;
    stageRead: string;
    stageEdges: string;
    stageLines: string;
    stagePage: string;
    edgePreview: string;
    errorNoPhoto: string;
    errorType: string;
    errorSize: string;
    stylesLabel: string;
    convertAgain: string;
    photoLabel: string;
    artLabel: string;
    compareLabel: string;
    download: string;
    print: string;
    pdf: string;
    share: string;
    shareCopied: string;
    shareFailed: string;
    paperLabel: string;
    paperLetter: string;
    paperA4: string;
    downloadNote: string;
    thumbsLabel: string;
    thumbLoading: string;
    changePhoto: string;
    ariaProgress: string;
    faqFigureCaption: string;
    faqFigureAlt: string;
  };
  pricing: {
    billingMonthly: string;
    billingAnnual: string;
    billedMonthly: string;
    billedYearly: string;
    saveYearly: string;
    perMonth: string;
    thenPrice: string;
    mostPopular: string;
    perPage: string;
    pageWord: string;
    pagesWord: string;
    freeLabel: string;
    currentPlan: string;
    manageBilling: string;
    billingNote: string;
    recommended: string;
    freeCta: string;
    freeNoGens: string;
    featPhoto: string;
    featNoWatermark: string;
    featPrintPdf: string;
    featGensMonthly: string;
    featPersonal: string;
    featCommercial: string;
    featBookExport: string;
    choosePlan: string;
    alreadySubscribed: string;
    refundLink: string;
    checkedLine: string;
    comparedLine: string;
    comingSoon: string;
    soonNote: string;
  };
  account: {
    title: string;
    signedOutLead: string;
    signInCta: string;
    signInNote: string;
    loading: string;
    emailLabel: string;
    planLabel: string;
    freePlan: string;
    usageLabel: string;
    usageOf: string;
    refillsOn: string;
    manageBilling: string;
    signOut: string;
    notConnected: string;
    errorGeneric: string;
    purchaseDone: string;
    purchasePending: string;
    purchaseFailed: string;
    cancelNote: string;
    retry: string;
    renewsOn: string;
    comingSoonLead: string;
    comingSoonBody: string;
    pricingLink: string;
    photoLink: string;
  };
  contact: {
    sending: string;
    sent: string;
    failed: string;
    formTitle: string;
    topicLabel: string;
    topicResult: string;
    topicFeature: string;
    topicBilling: string;
    topicPrivacy: string;
    emailLabel: string;
    emailPlaceholder: string;
    messageLabel: string;
    messagePlaceholder: string;
    sendLabel: string;
    asideTitle: string;
    asideBody: string;
    toolLink: string;
    includeTitle: string;
    includeBody: string;
    linksTitle: string;
    refundLead: string;
    accountLead: string;
  };
  legal: {
    onThisPage: string;
    updatedLine: string;
    backTool: string;
    contactLink: string;
  };
};

const en: UiStrings = {
  chrome: {
    menuOpen: "Open the menu",
    menuClose: "Close the menu",
    signIn: "Sign in",
    signOut: "Sign out",
    account: "Account",
    mainNav: "Main",
    skipToContent: "Skip to content",
    signInStarting: "Starting sign-in…",
    tagline: "Printable coloring pages from your photos and your words. The photo path runs free, right in your browser.",
  },
  textTool: {
    cardLabel: "Describe your coloring page",
    placeholder: "a sailboat on a calm lake with two seagulls",
    notReady: "Write your description",
    ready: "Generate coloring page",
    working: "Drawing your page…",
    stageSend: "Sending your description",
    stageDraw: "Drawing the lines",
    stageFinish: "Preparing your page",
    resultTitle: "Your coloring page",
    resultNote: "Print-ready 8.5×11 in. Line art only — you add the color.",
    download: "Download PNG",
    print: "Print",
    pdf: "Save PDF",
    paperLetter: "Letter 8.5×11",
    paperA4: "A4",
    paperLabel: "Paper size",
    errorEmpty: "Describe what the page should show — a few words are enough.",
    errorAuthTitle: "One more step: your account",
    errorAuth: "Pages from descriptions are drawn in the cloud, and cloud drawing comes with a paid plan. Sign in, or see the plans — the photo tool stays free.",
    errorKeyTitle: "Cloud drawing isn't connected yet",
    errorKey: "The image model isn't linked to this site yet, so descriptions can't be drawn at the moment. The photo converter stays free in your browser meanwhile — and once drawing is connected, every finished page downloads as a PNG.",
    errorQuota: "You've used every page in your plan this month. They refill on your billing date.",
    errorRate: "That's a little too fast for the drawing service. Wait a few seconds and try again.",
    errorServer: "The drawing service didn't answer just now. Nothing was charged — try again.",
    upgradeCta: "Upgrade to Starter",
    signInCta: "Sign in with Google",
    seePlans: "See the plans",
    getMore: "Get more pages",
    remainingOne: "1 page left this month",
    remainingMany: "{n} pages left this month",
    examplesLabel: "Words that draw well",
    examplesHint: "One press fills the box and starts the drawing.",
    freeFacts: "Free: no sign-up, no watermark, and photo conversions never leave your device. Descriptions are drawn on the paid plans.",
    progressLabel: "Drawing",
    resultAltPrefix: "Coloring page of",
    truncatedNote: "Long text draws best as one scene: only the first 500 characters are sent.",
    errorQuotaTitle: "You're out of pages this month",
    errorRateTitle: "A little too fast",
    errorServerTitle: "The drawing service didn't answer",
    errorModerationTitle: "That description can't be drawn",
    errorModeration: "The image model's safety check declined this description. Try rephrasing it — a scene, an object, an animal.",
    photoLink: "Convert a photo instead — free, in your browser",
    upgradeMore: "Upgrade for more pages",
    ariaProgress: "Drawing progress",
  },
  home: {
    faqTitle: "Common questions",
    tipScene: "Name the scene: “a tractor in a cornfield with a barn” beats “farm”.",
    tipPhotoLead: "Prefer a photo?",
    tipPhotoLink: "Convert one free",
    tipPhotoTail: "in your browser.",
    stepsFigureCaption: "A printed page from this tool, coloured in at the table — the PNG prints clean, solid lines.",
    stepsFigureAlt: "A child's hand colouring a printed line-art sheet with a blue crayon, a jar of crayons beside it.",
    printFigureCaption: "Printed pages go straight to work: a class paints through fresh sheets at the art table, the crisp lines taking marker and paint.",
    printFigureAlt: "A teacher watches four children paint at a classroom art table, their finished paintings drying on easels behind them.",
    asideFigureCaption: "The photo path's kind of input: a sharp subject on a plain background traces into clean outlines.",
    asideFigureAlt: "Black-and-white close-up of a white dog's face against a plain background.",
    useCasesFigureCaption: "The extra mile some makers go: printed pages stitched by hand into a small book to sell or give.",
    tipFigureCaption: "The kind of photo the tips point at: one sharp subject filling the frame against a plain red blanket, so every fur edge becomes a line worth colouring.",
    tipFigureAlt: "Close-up photo of a tabby cat's face against a plain red blanket, a single sharp subject with a simple background.",
    useCasesFigureAlt: "A thick, hand-stitched stack of cream-coloured paper bound as a small book.",
    examples: [
      "a tractor in a cornfield with a barn",
      "a dragon reading a book under a tall tree",
      "a sailboat on a calm lake with two seagulls",
    ],
  },
  photoTool: {
    choose: "Choose a photo",
    chooseHint: "JPG, PNG or WebP — this free tool processes your photo on your device and never uploads it.",
    chooseButton: "Choose a photo",
    engineLoading: "Loading the image engine (about 9 MB, once)…",
    engineIdle: "The conversion runs on your device; the image engine (about 9 MB) loads in your browser the first time you convert.",
    engineFailed: "The image engine didn't load. Refresh the page and try again.",
    notReady: "Choose a photo",
    ready: "Convert to coloring page",
    working: "Converting…",
    stageRead: "Reading your photo",
    stageEdges: "Finding the edges",
    stageLines: "Drawing the lines",
    stagePage: "Preparing your page",
    edgePreview: "First look: the edges",
    errorNoPhoto: "Choose a photo to convert — it stays on your device.",
    errorType: "That file isn't a picture we can read. Try a JPG, PNG or WebP.",
    errorSize: "That picture is very large. Try one under 40 MB.",
    stylesLabel: "Outline style",
    convertAgain: "Convert again",
    photoLabel: "Photo",
    artLabel: "Coloring page",
    compareLabel: "Comparison position",
    download: "Download PNG",
    print: "Print",
    pdf: "Save PDF",
    share: "Share",
    shareCopied: "Link copied — it opens this page with your style picked.",
    shareFailed: "Couldn't copy the link on this browser.",
    paperLabel: "Paper size",
    paperLetter: "Letter 8.5×11",
    paperA4: "A4",
    downloadNote: "Downloads are print-ready pages with a drawing margin.",
    thumbsLabel: "Every style, from your photo",
    thumbLoading: "Still drawing…",
    faqFigureCaption: "A photo that traces well: one clear subject, sharp edges, a plain background.",
    faqFigureAlt: "Black-and-white close-up of a white dog's face — the kind of clear photo the converter traces best.",
    changePhoto: "Choose another photo",
    ariaProgress: "Conversion progress",
  },
  pricing: {
    billingMonthly: "Monthly",
    billingAnnual: "Annual",
    billedMonthly: "billed monthly",
    billedYearly: "billed {y} yearly",
    saveYearly: "save {p}%",
    perMonth: "/month",
    thenPrice: "then {p}/month",
    mostPopular: "Most popular",
    perPage: "about {p} per page",
    pageWord: "page",
    pagesWord: "pages",
    freeLabel: "Free",
    currentPlan: "Your current plan",
    manageBilling: "Manage billing",
    billingNote: "Billing is handled by Creem. Cancel any time — your plan stays live until the period you paid for ends.",
    recommended: "Recommended",
    freeCta: "Use the free photo tool",
    freeNoGens: "No cloud pages — the photo tool runs on your device",
    featPhoto: "Unlimited photo conversions in your browser",
    featNoWatermark: "No watermark on downloads",
    featPrintPdf: "Print-ready Letter and A4 pages",
    featGensMonthly: "{n} cloud pages a month",
    featPersonal: "Personal and classroom use",
    featCommercial: "Commercial use, including Amazon KDP",
    featBookExport: "Multi-page print-ready coloring-book PDF",
    choosePlan: "Choose {plan}",
    alreadySubscribed: "Already subscribed?",
    refundLink: "Refund and cancellation policy",
    checkedLine: "Prices as listed on ",
    comparedLine: "Comparison as listed on ",
    comingSoon: "Coming soon",
    soonNote:
      "Plans are not on sale yet — nothing can be bought today. The photo converter is free and runs entirely on your device.",
  },
  account: {
    title: "Account",
    comingSoonLead: "Nothing to manage yet",
    comingSoonBody:
      "Accounts arrive with the paid plans, and the plans are not on sale yet. The free tools need no account — photo conversions run entirely on your device, and nothing about your photos is stored.",
    pricingLink: "See the plans",
    photoLink: "Use the free photo tool",
    signedOutLead: "Sign in to see your plan, your page count this month, and billing.",
    signInCta: "Sign in with Google",
    signInNote: "Sign-in runs through Google. Only your email and Google ID are kept, so your plan and page count can follow you.",
    loading: "Checking your session…",
    emailLabel: "Email",
    planLabel: "Plan",
    freePlan: "Free (photo tool only)",
    usageLabel: "Cloud pages this month",
    usageOf: "{used} of {limit} used",
    refillsOn: "Refills on {date}",
    manageBilling: "Manage billing",
    signOut: "Sign out",
    notConnected: "Sign-in isn't connected on this site yet. The owner links a Google client; until then the photo tool works without an account.",
    errorGeneric: "Couldn't reach the account service. Try again in a moment.",
    purchaseDone: "Thanks — your plan is active. This month's pages are ready.",
    purchasePending: "Finishing your payment — this updates as soon as it confirms.",
    purchaseFailed: "The payment didn't confirm. Nothing is charged twice — check your plan below, or write to the owner.",
    cancelNote: "To cancel, open Manage billing. Your plan stays live until the period you paid for ends.",
    retry: "Try again",
    renewsOn: "Renews on {date}",
  },
  contact: {
    sending: "Sending…",
    sent: "Thanks — your message is stored, and the site owner reads it.",
    failed: "That didn't go through. Try again in a moment.",
    formTitle: "Write to the owner",
    topicLabel: "What is it about?",
    topicResult: "A wrong or broken result",
    topicFeature: "A missing feature or an idea",
    topicBilling: "A billing question",
    topicPrivacy: "Privacy or deleting my data",
    emailLabel: "Your email",
    emailPlaceholder: "you@example.com",
    messageLabel: "Your message",
    messagePlaceholder: "What happened, or what should exist?",
    sendLabel: "Send message",
    includeTitle: "What to include",
    includeBody: "The email on your receipt, the plan name, and what you saw on screen — a description works when there is no screenshot.",
    linksTitle: "You may not need to write",
    refundLead: "Refunds and cancelling a plan",
    accountLead: "Your plan and sign-in",
    asideTitle: "What happens next",
    asideBody: "Your message lands in this site's own database. The owner reads every one, and replies go to the email you give.",
    toolLink: "Just want pages? The photo tool is free and needs no account.",
  },
  legal: {
    onThisPage: "On this page",
    updatedLine: "Updated",
    backTool: "Back to the free coloring page maker",
    contactLink: "Questions about this page? Write to the owner.",
  },
};

export function uiStringsFor(_language?: string | null): UiStrings {
  return en;
}
