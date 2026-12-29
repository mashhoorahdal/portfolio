// When a card fades in on scroll. On phones a flick outruns the fade and shows
// empty gaps, so cards there start well before they reach the screen.
const onPhone = window.matchMedia('(max-width: 639px)').matches;

export const revealWhen = (margin) => ({
  once: true,
  margin: onPhone ? '1200px 0px' : margin,
});
