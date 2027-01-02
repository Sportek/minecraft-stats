export const CONSENT_STORAGE_KEY = "mcstats_analytics_consent";

// The banner is in the server HTML so it paints at once: this hides it before the first paint for visitors who chose.
export const CONSENT_SCRIPT = `try{if(localStorage.getItem("${CONSENT_STORAGE_KEY}"))document.documentElement.dataset.consent="saved"}catch(e){}`;
