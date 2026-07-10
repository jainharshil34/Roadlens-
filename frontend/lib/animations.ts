// All spring transitions use one of:
export const SPRING_SOFT   = { type: 'spring', stiffness: 200, damping: 24 };
export const SPRING_MEDIUM = { type: 'spring', stiffness: 280, damping: 28 };
export const SPRING_SNAPPY = { type: 'spring', stiffness: 400, damping: 30 };
export const SPRING_BOUNCY = { type: 'spring', stiffness: 500, damping: 20 };

// Easing curves (tuple literals for framer-motion)
export const EASE_OUT      = [0.25, 0.46, 0.45, 0.94] as const;
export const EASE_SPRING   = [0.34, 1.56, 0.64, 1] as const;
export const EASE_IN_OUT   = [0.4, 0, 0.2, 1] as const;

// Page transition
export const PAGE_TRANSITION = {
  initial:   { opacity: 0, y: 16, filter: 'blur(4px)' },
  animate:   { opacity: 1, y: 0,  filter: 'blur(0px)' },
  exit:      { opacity: 0, y: -8, filter: 'blur(2px)' },
  transition: { duration: 0.35, ease: EASE_OUT }
};

// Stagger container
export const STAGGER = {
  hidden:  {},
  visible: { transition: { staggerChildren: 0.07, delayChildren: 0.1 } }
};

// Stagger item (blur-rise)
export const STAGGER_ITEM = {
  hidden:  { opacity: 0, y: 24, filter: 'blur(4px)' },
  visible: { 
    opacity: 1, 
    y: 0,  
    filter: 'blur(0px)',
    transition: { duration: 0.5, ease: EASE_OUT } 
  }
};
