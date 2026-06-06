// animations.js - Animation utilities using Anime.js
// This script provides helper functions for UI animations such as card hover effects,
// skeleton placeholders during async loading, and subtle page‑in transitions.
// It is loaded via a CDN script tag (see index.html) which exposes the global `anime` object.

(function () {
  const Animations = {
    /**
     * Apply a smooth hover animation to a given card element.
     * @param {HTMLElement} card - The card DOM element.
     */
    applyCardHover(card) {
      if (!card) return;
      // Ensure we don't attach duplicate listeners
      const cleanup = () => {
        card.removeEventListener('mouseenter', onEnter);
        card.removeEventListener('mouseleave', onLeave);
      };
      const onEnter = () => {
        anime({
          targets: card,
          scale: 1.03,
          translateY: -4,
          duration: 180,
          easing: 'easeOutQuad'
        });
      };
      const onLeave = () => {
        anime({
          targets: card,
          scale: 1,
          translateY: 0,
          duration: 180,
          easing: 'easeOutQuad'
        });
      };
      card.addEventListener('mouseenter', onEnter);
      card.addEventListener('mouseleave', onLeave);
      // Store cleanup for potential future use (e.g., when removing the card)
      card._animationCleanup = cleanup;
    },

    /**
     * Render a set of skeleton placeholder cards while data loads.
     * @param {HTMLElement} container - The parent element to receive skeletons.
     * @param {number} count - Number of placeholder cards to generate.
     */
    showSkeleton(container, count = 5) {
      if (!container) return;
      container.innerHTML = '';
      for (let i = 0; i < count; i++) {
        const placeholder = document.createElement('div');
        placeholder.className = 'skeleton card mb-3';
        // Basic shape – height matches typical card height
        placeholder.style.height = '120px';
        placeholder.style.borderRadius = '6px';
        container.appendChild(placeholder);
      }
    },

    /**
     * Animate a container's entrance (fade‑in + upward slide).
     * @param {HTMLElement} root - The element to animate.
     */
    animatePageIn(root) {
      if (!root) return;
      // Reset any previous inline styles that could interfere
      root.style.opacity = '0';
      anime({
        targets: root,
        opacity: [0, 1],
        translateY: [20, 0],
        duration: 500,
        easing: 'easeOutCubic'
      });
    },

    /**
     * Micro‑animation for button clicks (quick scale pulse).
     * @param {HTMLElement} btn - The button element.
     */
    animateButton(btn) {
      if (!btn) return;
      anime({
        targets: btn,
        scale: [1, 0.95, 1],
        duration: 200,
        easing: 'easeInOutQuad'
      });
    },

    /**
     * Animate modal closing with fade‑out and upward slide.
     * @param {HTMLElement} modal - The modal element.
     * @param {Function} done - Callback after animation completes.
     */
    animateModalOut(modal, done) {
      if (!modal) {
        if (typeof done === 'function') done();
        return;
      }
      anime({
        targets: modal,
        opacity: [1, 0],
        translateY: [0, -20],
        duration: 300,
        easing: 'easeInQuad',
        complete: function () {
          if (typeof done === 'function') done();
        }
      });
    }
  };

  // Expose globally – UI.js expects `window.Animations`
  if (typeof window !== 'undefined') {
    window.Animations = Animations;
  }
})();

