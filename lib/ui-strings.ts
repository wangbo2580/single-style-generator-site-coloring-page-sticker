// The words the site's own code writes for a visitor: tool labels, button
// states, progress lines, errors, form strings. Pages pass
// uiStringsFor(config.language) into client tools as props — a client
// component never invents these strings itself, and never imports
// lib/site-config. Page copy (headlines, section bodies, FAQ) lives in
// content/*.json and is rendered from there.
//
// The site ships in English only; uiStringsFor returns the single voice.

const en = {
  chrome: {
    skip: "Skip to content",
    menu: "Menu",
    closeMenu: "Close",
    updatedLabel: "Site last updated",
  },
  sheet: {
    resultCaption: "Your coloring page — A4 at 300 DPI, prints at full size",
    downloadPng: "Download PNG",
    downloadPdf: "Download PDF",
    print: "Print",
    compareAria: "Compare original photo with line art",
    compareBefore: "Before",
    compareAfter: "Line art",
  },
  photo: {
    paperTab: "Free · runs on your device",
    choose: "Choose photo",
    dropHint: "or drop a photo here · JPG, PNG, WebP",
    lineStyleLabel: "Line style",
    convertReady: "Convert my photo",
    convertNotReady: "Choose a photo first",
    errNoPhoto: "Choose a photo above first — the convert button unlocks once one is in.",
    convertWorking: "Converting…",
    stageLoad: "Reading the photo…",
    stageEdges: "Finding the edges…",
    stageLines: "Cleaning the lines…",
    stageSheet: "Building the A4 page…",
    chipLoaded: "Photo loaded",
    chipEdges: "Edges found",
    chipLines: "Lines cleaned",
    chipSheet: "Page built",
    replace: "Choose a different photo",
    startOver: "Start over",
    errUnsupported: "That file isn't a photo we can read. Choose a JPG, PNG or WebP image.",
    errTooLarge: "That image is very large. Choose one under 40 MB.",
    tryExample: "Try a sample photo",
    errSample: "The sample photo could not be loaded. Try one of your own photos.",
    errDecode: "The photo couldn't be read. Try a different image.",
  },
  text: {
    paperTab: "Drawn in the cloud · paid plans",
    label: "Describe your coloring page",
    tryExample: "Try a sample prompt",
    examplePrompt:
      "A child on a big swing up in the air over a garden wall, a tall tree and flowers below, thick black outlines, one whole page scene",
    exampleCredit: "Sample prompt: “The Swing” from A Child’s Garden of Verses by Robert Louis Stevenson,",
    exampleCreditSource: "Wikisource (public domain)",
    startReady: "Generate my coloring page",
    startNotReady: "Write a description first",
    startWorking: "Drawing…",
    // The text tool carries its own result caption: the photo tool's sheet
    // caption already states the print spec once on pages that show both
    // tools, so this one says what to do with a cloud-drawn page instead.
    resultCaption: "Drawn from your description — download it, or rewrite the description and draw another",
    stageSend: "Sending your description…",
    stageDraw: "Drawing the page… usually 20–60 seconds",
    remaining: "cloud pages left this month",
    notConnectedTitle: "Cloud drawing isn't connected yet",
    notConnectedBody:
      "The text generator draws on this site's server, and its drawing service isn't hooked up yet — this is the site's free launch. The photo converter is free right now and runs entirely on your own device.",
    photoToolCta: "Open the free photo converter",
    planSoonTitle: "Cloud drawing opens with the paid plans",
    planSoonBody:
      "Plans aren't open yet during the free launch. When they open, the Creator plan draws 200 cloud pages a month and the Seller plan draws 800 with commercial use rights.",
    errModeration: "That description can't be drawn. Try rewording it — a scene, an animal, a place.",
    errProvider: "The drawing service didn't answer. Try again in a moment.",
    errRateLimited: "Too many pages at once. Wait a minute and try again.",
    errQuota: "This month's cloud pages are used up. New pages arrive with the next month.",
    errInvalid: "Write a short description of what the page should show.",
    retry: "Try again",
  },
  refund: {
    cardTitle: "Refund requests",
    cardBody: "Refund requests go through the contact form, and we answer each one personally.",
  },
  contact: {
    name: "Your name",
    namePlaceholder: "Alex Rivera",
    email: "Email",
    emailPlaceholder: "you@example.com",
    topic: "What is it about",
    topicResult: "A result that looks wrong",
    topicBilling: "Billing and plans",
    topicPrivacy: "Privacy and deletion",
    topicOther: "Something else",
    message: "Your message",
    messagePlaceholder: "Tell us what happened, and what you expected instead.",
    send: "Send a message",
    sending: "Sending…",
    sent: "Thanks — your message is saved and we'll reply within two working days.",
    errEmail: "Add the email you want a reply at.",
    errRequired: "Write your message first.",
    errRate: "The form just got a lot of messages. Try again in a little while.",
    errGeneric: "The message didn't go through. Try again in a moment.",
  },
  pricing: {
    comingSoon: "Coming soon",
    monthly: "Monthly",
    yearly: "Yearly",
    perMonth: "/month",
    billedYearly: "billed yearly",
    twoMonthsFree: "2 months free",
    saveLine: "2 months free compared with monthly",
    freeForever: "free forever",
  },
};

export type UiStrings = typeof en;

export function uiStringsFor(_language?: string): UiStrings {
  return en;
}

export default uiStringsFor;
