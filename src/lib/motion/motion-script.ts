/**
 * Runs inline in <head> before first paint. Sets <html data-motion="reduced">
 * when the visitor prefers reduced motion or the device is low-end
 * (<= 4 CPU cores, <= 3 GB memory, or Data Saver on). CSS and useMotionAllowed
 * both read this attribute, so every animation sees the same decision.
 */
export const MOTION_SCRIPT = `(function(){try{var d=document.documentElement,n=navigator,c=n.connection||{};var low=(n.hardwareConcurrency&&n.hardwareConcurrency<=4)||(n.deviceMemory&&n.deviceMemory<=3)||c.saveData===true;var rm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;d.dataset.motion=(rm||low)?'reduced':'full';d.dataset.js='on';}catch(e){}})();`;
