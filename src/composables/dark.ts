export const isDark = useDark()
export const toggleDark = useToggle(isDark)

interface ViewTransition {
  ready: Promise<void>
}

/**
 * Toggles dark mode with a circular clip-path animation expanding outward
 * from the clicked button coordinates (falls back to instant toggle if unsupported).
 */
export function toggleDarkWithAnimation(event?: MouseEvent) {
  const doc = document as Document & {
    startViewTransition?: (callback: () => void | Promise<void>) => ViewTransition
  }

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (!doc.startViewTransition || prefersReducedMotion) {
    toggleDark()
    return
  }

  const x = event?.clientX ?? window.innerWidth / 2
  const y = event?.clientY ?? window.innerHeight / 2
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  )

  const transition = doc.startViewTransition(async() => {
    toggleDark()
    await nextTick()
  })

  transition.ready.then(() => {
    document.documentElement.animate(
      {
        clipPath: [
          `circle(0px at ${x}px ${y}px)`,
          `circle(${endRadius}px at ${x}px ${y}px)`,
        ],
      },
      {
        duration: 500,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        pseudoElement: '::view-transition-new(root)',
      },
    )
  })
}
