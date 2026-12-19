/* Runs before first paint (tiny, blocking on purpose): lets CSS know JavaScript is available,
   so reveal animations and JS-only controls don't flash. */
document.documentElement.classList.add('js');
