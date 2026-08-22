import { FiMoon, FiSun } from 'react-icons/fi'
import { useTheme } from '../context/ThemeContext.jsx'

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()

  return (
    <button
      onClick={toggleTheme}
      aria-label="Toggle dark mode"
      className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-surface text-ink-muted transition-all hover:bg-surface-raised hover:text-ink hover:border-accent/30 active:scale-95"
    >
      {theme === 'dark' ? <FiSun size={15} /> : <FiMoon size={15} />}
    </button>
  )
}
