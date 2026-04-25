import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// =============================================================================
// Config
// =============================================================================

/**
 * How long the scroll-to-projects animation takes, in seconds.
 * Increase for a slower, more cinematic feel; decrease to snap there faster.
 */
const SCROLL_CTA_DURATION = 5;

// =============================================================================
// State
// =============================================================================
let ctx = null;
let scrollCta = null;

// =============================================================================
// Lifecycle
// =============================================================================

export function init(locoScroll) {
    const wrapper = document.querySelector('[data-hero-spinning]');
    if (!wrapper) return;

    const spinningContainer = wrapper.querySelector('[data-hero-spinning-container]');
    const flickUpSection    = wrapper.querySelector('[data-hero-flick-up]');
    const sections          = wrapper.querySelectorAll('.spinning-section');

    // Wire up the scroll CTA arrow
    scrollCta = wrapper.querySelector('[data-hero-scroll-cta]');
    if (scrollCta && locoScroll) {
        scrollCta.addEventListener('click', () => {
            // Scroll to the very end of the hero section so the featured
            // projects panel flicks up. Adjust SCROLL_CTA_DURATION above to taste.
            const targetY = wrapper.offsetTop + wrapper.offsetHeight - window.innerHeight;
            locoScroll.scrollTo(targetY, { duration: SCROLL_CTA_DURATION });
        });
    }

    if (!spinningContainer || !sections.length || !flickUpSection) return;

    ctx = gsap.context(() => {
        // The spinningContainer layer covers the section transforms, its y translation
        // is compositor-only, and the flick-up gets its own layer for the slide animation.
        gsap.set([spinningContainer, flickUpSection], { willChange: 'transform', force3D: true });

        const FLICK_THRESHOLD = 0.966;
        let flickFired = false;

        const tl = gsap.timeline({
            scrollTrigger: {
                trigger: wrapper,
                start: 'top top',
                end: 'bottom bottom',
                scrub: true,
                onUpdate: (self) => {
                    if (!flickFired && self.progress >= FLICK_THRESHOLD) {
                        flickFired = true;
                        gsap.to(flickUpSection, { y: 0, ease: 'power2.in', duration: 0.2, force3D: true });
                    } else if (flickFired && self.progress < FLICK_THRESHOLD) {
                        flickFired = false;
                        gsap.to(flickUpSection, { y: '100vh', ease: 'power2.out', duration: 0.2, force3D: true });
                    }
                },
            },
        });

        // Spinning container: y-based so no layout recalculation each frame
        gsap.set(spinningContainer, { y: '80vh' });
        tl.to(spinningContainer, { y: 0, ease: 'none', duration: 0.25, force3D: true }, 0);

        // Spinning sections: batched into one tween per keyframe
        // scrollYProgress [0.65, 0.8, 1.0] => scale [1, 0.9, 1.25]
        tl.to(sections, { scale: 0.9, ease: 'none', duration: 0.15, force3D: true }, 0.65);
        tl.to(sections, { scale: 1.25, ease: 'none', duration: 0.2, force3D: true }, 0.8);

        // scrollYProgress [0.25, 1.0] => rotation [0, 60deg]
        tl.to(sections, { rotation: 60, ease: 'none', duration: 0.75, force3D: true }, 0.25);

        // Flick-up: starts offscreen below via transform to stay off layout
        gsap.set(flickUpSection, { y: '100vh' });

    }, wrapper);
}

export function destroy() {
    if (scrollCta) {
        // Clone-replace to remove the event listener cleanly
        scrollCta.replaceWith(scrollCta.cloneNode(true));
        scrollCta = null;
    }
    if (ctx) {
        ctx.revert();
        ctx = null;
    }
}
