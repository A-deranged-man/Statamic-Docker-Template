// =============================================================================
// Nav - hamburger toggle
// =============================================================================
let hamburger = null;
let panel = null;
let closeOnNavigate = null;
function open() {
    panel.hidden = false;
    hamburger.setAttribute('aria-expanded', 'true');
    hamburger.classList.add('is-open');
}
function close() {
    panel.hidden = true;
    hamburger.setAttribute('aria-expanded', 'false');
    hamburger.classList.remove('is-open');
}
function toggle() {
    panel.hidden ? open() : close();
}
let closeOnOutside = null;
export function init() {
    hamburger = document.getElementById('nav-hamburger');
    panel     = document.getElementById('nav-mobile-panel');
    if (!hamburger || !panel) return;
    hamburger.addEventListener('click', toggle);
    // Close when a link inside the panel is followed
    closeOnNavigate = () => close();
    panel.querySelectorAll('a').forEach(a => a.addEventListener('click', closeOnNavigate));
    // Close when tapping outside the nav
    closeOnOutside = (e) => {
        if (!panel.hidden && !panel.contains(e.target) && !hamburger.contains(e.target)) {
            close();
        }
    };
    document.addEventListener('pointerdown', closeOnOutside);
}
export function destroy() {
    if (hamburger) hamburger.removeEventListener('click', toggle);
    if (panel) panel.querySelectorAll('a').forEach(a => a.removeEventListener('click', closeOnNavigate));
    if (closeOnOutside) document.removeEventListener('pointerdown', closeOnOutside);
    hamburger = null;
    panel = null;
    closeOnOutside = null;
}
