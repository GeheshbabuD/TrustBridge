/**
 * Joins class names, skipping falsy values. Accepts strings, arrays and { className: condition } objects.
 *
 *   cn('px-4', isActive && 'bg-primary', { 'opacity-50': disabled }, className)
 *
 * It does not resolve conflicting Tailwind utilities: when a caller's className must override a
 * component default (e.g. a different padding), use Tailwind's important modifier, e.g. `px-8!`.
 */
export function cn(...inputs) {
  const classes = []

  for (const input of inputs) {
    if (!input) continue

    if (typeof input === 'string' || typeof input === 'number') {
      classes.push(input)
    } else if (Array.isArray(input)) {
      const nested = cn(...input)
      if (nested) classes.push(nested)
    } else if (typeof input === 'object') {
      for (const [key, value] of Object.entries(input)) {
        if (value) classes.push(key)
      }
    }
  }

  return classes.join(' ')
}
