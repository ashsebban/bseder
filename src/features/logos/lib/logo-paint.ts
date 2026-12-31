export const LOGO_KEY = "beseder.logo-test.v1";

// Runs in <head> before anything is drawn (see appearance-paint.ts), so the old logo and the page don't flash first.
// Only pages with the header can play the opening. logos.css takes the cover away by itself if the app never starts.
export const logoPaintScript = `(function(){try{
var s=JSON.parse(localStorage.getItem(${JSON.stringify(LOGO_KEY)})||"null"),r=document.documentElement;
if(!s||!s.logo)return;
r.setAttribute("data-logo-test","");
if((!s.opening||s.opening==="screen")&&/^\\/(planner|goals|shabbos|shuls|cookbook|shopping|people|mikvahs|chavrusas|settings|admin)(\\/|$)/.test(location.pathname)&&!/^\\/(chavrusas|people)\\/join/.test(location.pathname)&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches)r.setAttribute("data-logo-cover","");
}catch(e){}})()`;
