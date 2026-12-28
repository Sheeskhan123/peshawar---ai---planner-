import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion';
import { ArrowUpRight, Compass, Menu, Moon, Sun, X } from 'lucide-react';
import React, { useState } from 'react';
import type { ThemeMode } from '../hooks/useTheme';

interface FloatingNavProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onPlanClick: () => void;
}

const NAV_ITEMS = [
  { label: 'Destinations', href: '#hero' },
  { label: 'Studio', href: '#planner' },
  { label: 'Compare', href: '#compare' },
  { label: 'Timeline', href: '#timeline' },
  { label: 'Approve', href: '#approve' },
];

export const FloatingNav: React.FC<FloatingNavProps> = ({
  theme,
  onToggleTheme,
  onPlanClick,
}) => {
  const { scrollY } = useScroll();
  const [isCompact, setIsCompact] = useState(false);
  const [desktopExpanded, setDesktopExpanded] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useMotionValueEvent(scrollY, 'change', (latest) => {
    const compact = latest > 130;
    setIsCompact(compact);
    if (!compact) {
      setDesktopExpanded(false);
    }
  });

  const showDesktopLinks = !isCompact || desktopExpanded;

  const handleLinkClick = (href: string) => {
    setMobileMenuOpen(false);
    const el = document.querySelector(href);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <motion.header
        initial={{ y: -24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="fixed top-4 left-0 right-0 z-50 flex justify-center px-4 pointer-events-none"
      >
        <motion.nav
          layout
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          aria-label="Primary navigation"
          className="pointer-events-auto glass-pill shadow-pill rounded-full px-2.5 py-2 flex items-center gap-2 sm:gap-3 max-w-full"
        >
          {/* Original Peshawar Brand Emblem */}
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('#hero');
            }}
            className="flex items-center gap-2.5 pl-1 pr-2 group"
          >
            <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-800 to-emerald-600 text-warmWhite shadow-sm">
              <Compass className="h-4 w-4 transition-transform duration-500 group-hover:rotate-45" />
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[var(--bg-surface)]" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
              Peshawar <span className="text-emerald-600 dark:text-emerald-400">AI</span>
            </span>
          </a>

          {/* Desktop Navigation Links */}
          {showDesktopLinks && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
              className="hidden md:flex items-center gap-1"
            >
              <span className="h-4 w-px bg-[var(--border-subtle)] mx-1" />
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLinkClick(item.href);
                  }}
                  className="px-3 py-1.5 rounded-full text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors whitespace-nowrap"
                >
                  {item.label}
                </a>
              ))}
            </motion.div>
          )}

          {/* Compact Scroll Expand Dots (Desktop only when compact) */}
          {isCompact && (
            <button
              type="button"
              onClick={() => setDesktopExpanded((v) => !v)}
              aria-label={desktopExpanded ? 'Collapse navigation links' : 'Expand navigation links'}
              className="hidden md:flex items-center gap-1 px-2.5 py-2 rounded-full hover:bg-[var(--bg-subtle)] transition-colors"
            >
              {[0, 1, 2].map((dot) => (
                <motion.span
                  key={dot}
                  animate={{ y: [0, -2.5, 0] }}
                  transition={{
                    duration: 1.4,
                    repeat: Infinity,
                    delay: dot * 0.16,
                    ease: 'easeInOut',
                  }}
                  className={`h-1.5 w-1.5 rounded-full ${
                    dot === 2
                      ? 'bg-emerald-600 dark:bg-emerald-400'
                      : 'bg-[var(--text-muted)]'
                  }`}
                />
              ))}
            </button>
          )}

          {/* Plan My Day CTA */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.02, y: -1 }}
            whileTap={{ scale: 0.97 }}
            onClick={onPlanClick}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-warmWhite dark:text-obsidian px-3.5 py-1.5 text-[13px] font-semibold tracking-tight shadow-sm transition-colors whitespace-nowrap"
          >
            <span>Plan My Day</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </motion.button>

          {/* Theme Toggle */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            aria-pressed={theme === 'dark'}
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-emerald-600/40 transition-colors"
          >
            <AnimatePresence mode="wait" initial={false}>
              {theme === 'light' ? (
                <motion.span
                  key="sun"
                  initial={{ rotate: -45, opacity: 0, scale: 0.7 }}
                  animate={{ rotate: 0, opacity: 1, scale: 1 }}
                  exit={{ rotate: 45, opacity: 0, scale: 0.7 }}
                  transition={{ duration: 0.2 }}
                >
                  <Moon className="h-4 w-4 text-emerald-800" />
                </motion.span>
              ) : (
                <motion.span
                  key="moon"
                  initial={{ rotate: -45, opacity: 0, scale: 0.7 }}
                  animate={{ rotate: 0, opacity: 1, scale: 1 }}
                  exit={{ rotate: 45, opacity: 0, scale: 0.7 }}
                  transition={{ duration: 0.2 }}
                >
                  <Sun className="h-4 w-4 text-emerald-300" />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle mobile menu"
            className="md:hidden flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </motion.nav>
      </motion.header>

      {/* Mobile Floating Glass Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-20 left-4 right-4 z-40 md:hidden glass-pill rounded-3xl p-4 shadow-card"
          >
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLinkClick(item.href);
                  }}
                  className="flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
                >
                  <span>{item.label}</span>
                  <ArrowUpRight className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                </a>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
