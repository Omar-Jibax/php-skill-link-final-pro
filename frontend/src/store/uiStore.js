import { create } from 'zustand'

export const useUIStore = create((set) => ({
  // Mobile menu state
  isMobileMenuOpen: false,
  toggleMobileMenu: () => set((state) => ({ isMobileMenuOpen: !state.isMobileMenuOpen })),
  closeMobileMenu: () => set({ isMobileMenuOpen: false }),
  
  // Scroll state
  isScrolled: false,
  setScrolled: (value) => set({ isScrolled: value }),
}))

