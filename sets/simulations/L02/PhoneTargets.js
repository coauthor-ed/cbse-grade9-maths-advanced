// Scene controls at phone width. A portrait scene is drawn at 380 and shown at about 354, so a design size of
// 44 lands at 41 px. Added to a scene's CSS, this keeps every scene target at 44 screen px or more.
export const PHONE_TARGETS = `
.sim-dom-root--portrait.sim-dom-root--portrait button,
.sim-dom-root--portrait.sim-dom-root--portrait [role="button"],
.sim-dom-root--portrait.sim-dom-root--portrait [role="radio"],
.sim-dom-root--portrait.sim-dom-root--portrait input[type="range"] { min-height: 48px; min-width: 48px; box-sizing: border-box; }
`;
