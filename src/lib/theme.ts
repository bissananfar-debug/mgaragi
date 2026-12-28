export const THEME_KEY = 'garagi-theme';

/** Runs in <head> before the page is painted, so a dark page never flashes white. */
export const THEME_SCRIPT = `try{if(localStorage.getItem('${THEME_KEY}')==='dark')document.documentElement.classList.add('dark')}catch(e){}`;
