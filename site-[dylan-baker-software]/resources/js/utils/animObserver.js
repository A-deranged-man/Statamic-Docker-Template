// =============================================================================
// Shared entrance animation observer (used by blog & profile partials)
// =============================================================================
let observer = null;

export function init() {
    if (observer) {
        observer.disconnect();
        observer = null;
    }

    const elements = [...document.querySelectorAll('[data-anim]')];
    if (!elements.length) return;

    // Capture this specific observer instance in the RAF closure so that if
    // destroy() is called and a new observer created before the RAF fires,
    // this RAF recognises it is stale and exits without touching the new state.
    const thisObs = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                const el = entry.target;
                el.style.animationDelay = el.dataset.animDelay ?? '0s';
                el.classList.add('anim-ready');
                thisObs.unobserve(el);
            });
        },
        { threshold: 0.1 }
    );
    observer = thisObs;

    requestAnimationFrame(() => {
        if (observer !== thisObs) return; // stale: a newer init has taken over
        const vh = window.innerHeight;
        elements.forEach((el) => {
            const { top, bottom } = el.getBoundingClientRect();
            if (top < vh && bottom > 0) {
                // In viewport - animate immediately
                el.style.animationDelay = el.dataset.animDelay ?? '0s';
                el.classList.add('anim-ready');
            } else {
                // Below fold - animate on scroll
                thisObs.observe(el);
            }
        });
    });
}

export function destroy() {
    if (observer) {
        observer.disconnect();
        observer = null;
    }
}
