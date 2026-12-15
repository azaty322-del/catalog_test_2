const ease = 'easeInOut' as const;

export const startupMotion = {
  screen: { duration: 3, times: [0, 0.88, 1] },
  frame: { duration: 1.21, delay: 0.22, ease },
  logo: {
    opacity: { duration: 0.76, delay: 0.06, ease },
    scale: { duration: 0.88, delay: 0.06, ease },
  },
  letter: { duration: 0.41, delay: 0.5, ease },
  letterStagger: 0.12,
  message: { duration: 0.76, delay: 1.06, ease },
  tagline: { duration: 0.74, delay: 1.32, ease },
};
