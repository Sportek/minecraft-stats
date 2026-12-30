// Email clients read no CSS variables: these mirror the ones of frontend/src/app/globals.css
// (tests/unit/card_mails.spec.ts keeps the brand colours in step).
const NEUTRAL = {
  page: '#eef2f8',
  card: '#ffffff',
  line: '#dce1ea',
  heading: '#10141c',
  text: '#2b3443',
  muted: '#5b6678',
}

const BUTTONS = {
  green: { face: '#2f8f2c', highlight: '#7cd05f', shade: '#1c5c1d', text: '#ffffff' },
  stone: { face: '#c6cbd3', highlight: '#f1f3f6', shade: '#868d99', text: '#10141c' },
}

const PRODUCTION = {
  ...NEUTRAL,
  logo: 'logo.png',
  navy: '#03205c',
  buttons: {
    ...BUTTONS,
    brand: { face: '#0086e0', highlight: '#66c2ff', shade: '#005c99', text: '#ffffff' },
  },
}

const STAGING = {
  ...NEUTRAL,
  logo: 'logo-staging.png',
  navy: '#3b2300',
  buttons: {
    ...BUTTONS,
    brand: { face: '#b36b00', highlight: '#ffc266', shade: '#7a4900', text: '#ffffff' },
  },
}

export const emailTheme = (websiteUrl: string) =>
  new URL(websiteUrl).hostname.startsWith('staging.') ? STAGING : PRODUCTION
