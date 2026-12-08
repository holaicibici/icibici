export const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

export const TACTILE_SPRING = {
  type: "spring",
  stiffness: 400,
  damping: 30,
  mass: 0.8,
} as const;

export const MAGNETIC_SPRING = {
  stiffness: 150,
  damping: 15,
  mass: 0.1,
} as const;

export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.25,
} as const;
