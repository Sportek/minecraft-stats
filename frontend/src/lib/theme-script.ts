// Same storage key and default as next-themes: its own script sits in <body>, after the first possible paint.
export const THEME_SCRIPT = `try{var t=localStorage.getItem("theme")||"system";if(t==="system")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";var h=document.documentElement;h.classList.add(t);h.style.colorScheme=t}catch(e){}`;
