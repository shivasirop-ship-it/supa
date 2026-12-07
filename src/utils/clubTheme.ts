import { createContext, useContext } from 'react';

export type ClubThemeId =
  | 'obsidian'
  | 'parchment'
  | 'emerald'
  | 'sovereign'
  | 'strategist'
  | 'atelier'
  | 'apple'
  | 'chesscom';

export interface ClubThemeTokens {
  id: ClubThemeId;
  name: string;
  tagline: string;
  isLight: boolean;
  swatches: [string, string, string];
  metaThemeColor: string;
  bodyBgHex: string;
  bodyInkHex: string;
  particleRgb: [number, number, number];
  particleCoreRgba: string;
  // Shell & Header
  shellClass: string;
  headerClass: string;
  brandClass: string;
  navActiveClass: string;
  navInactiveClass: string;
  navUnderlineClass: string;
  headerHairlineClass: string;
  soundBtnOffClass: string;
  soundBtnOnClass: string;
  userChipClass: string;
  logoutBtnClass: string;
  loginBtnClass: string;
  popoverClass: string;
  mobileDrawerClass: string;
  mobileBarClass: string;
  // Nav Dots, Mobile & Switcher
  dotActiveClass: string;
  dotAdminClass: string;
  mobileNavActiveClass: string;
  mobileNavInactiveClass: string;
  mobileDrawerActiveClass: string;
  switcherSelectedClass: string;
  switcherUnselectedClass: string;
  switcherCheckClass: string;
  // Tab Shell, Banners, Sub-tab Bars & Panels (used across ALL tabs)
  pageShellClass: string;
  pageBannerClass: string;
  tabStripClass: string;
  tabFadeFromClass: string;
  tabPillActiveClass: string;
  tabActiveTextClass: string;
  tabInactiveTextClass: string;
  panelClass: string;
  panelAltClass: string;
  badgeClass: string;
  inputClass: string;
  // Introduction & Shared Surfaces
  heroBackdropStyle: string;
  sectionDividerClass: string;
  surfacePrimaryClass: string;
  surfaceMutedClass: string;
  cardClass: string;
  cardAltClass: string;
  headingClass: string;
  bodyTextClass: string;
  mutedTextClass: string;
  accentTextClass: string;
  accentBorderClass: string;
  primaryCtaClass: string;
  secondaryCtaClass: string;
  footerClass: string;
  newsStripClass: string;
  arenaFrameClass: string;
}

export const CLUB_THEMES: Record<ClubThemeId, ClubThemeTokens> = {
  obsidian: {
    id: 'obsidian',
    name: 'Obsidian Gold',
    tagline: 'Signature midnight arena & imperial gold',
    isLight: false,
    swatches: ['#08080a', '#d4af37', '#E63946'],
    metaThemeColor: '#08080a',
    bodyBgHex: '#08080a',
    bodyInkHex: '#f5f2eb',
    particleRgb: [212, 175, 55],
    particleCoreRgba: 'rgba(255, 240, 185, 0.92)',
    shellClass: 'min-h-screen bg-[#08080a] text-[#f5f2eb] transition-colors duration-300',
    headerClass: 'sticky top-0 z-[55] border-b border-[#FCA5A5]/20 bg-[#100B10]/95 backdrop-blur-md transition-colors duration-300',
    brandClass: 'text-[#E63946] hover:text-[#FCA5A5]',
    navActiveClass: 'text-white',
    navInactiveClass: 'text-[#D4D4D8]/75 hover:text-white',
    navUnderlineClass:
      'bg-gradient-to-r from-[#E63946] via-[#FCA5A5] to-[#E63946] shadow-[0_0_10px_rgba(230,57,70,0.65)]',
    headerHairlineClass:
      'bg-gradient-to-r from-[#E63946] via-[#f5dc82] to-[#d4af37]',
    soundBtnOffClass: 'border-[#FCA5A5]/20 bg-[#21131C]/80 text-[#D4D4D8] hover:border-[#d4af37]/45',
    soundBtnOnClass:
      'border-[#E63946]/65 bg-[#21131C] text-[#FCA5A5] shadow-[0_0_16px_rgba(230,57,70,0.24)]',
    userChipClass: 'border-[#FCA5A5]/25 bg-[#21131C] text-[#D4D4D8]',
    logoutBtnClass:
      'border-[#E63946]/45 bg-[#21131C] text-[#FCA5A5] hover:border-[#FCA5A5] hover:text-white',
    loginBtnClass:
      'bg-gradient-to-r from-[#E63946] to-[#be123c] text-white shadow-[0_4px_18px_rgba(230,57,70,0.38)] hover:from-[#f04754] hover:to-[#E63946]',
    popoverClass:
      'border border-[#FCA5A5]/25 bg-[#100B10]/98 text-[#f5f2eb] shadow-[0_24px_60px_rgba(0,0,0,0.8)]',
    mobileDrawerClass: 'border-t border-[#FCA5A5]/15 bg-[#100B10]',
    mobileBarClass:
      'border-t border-[#FCA5A5]/20 bg-[#100B10]/95 text-[#D4D4D8]',
    dotActiveClass: 'bg-[#E63946] shadow-[0_0_10px_rgba(230,57,70,0.8)]',
    dotAdminClass: 'bg-[#d4af37] shadow-[0_0_10px_rgba(212,175,55,0.85)]',
    mobileNavActiveClass: 'border border-[#E63946]/45 bg-[#21131C] text-[#FCA5A5]',
    mobileNavInactiveClass: 'text-[#D4D4D8]/75 hover:text-white',
    mobileDrawerActiveClass: 'border border-[#d4af37]/45 bg-white/10 text-white',
    switcherSelectedClass: 'border-[#d4af37]/75 bg-white/10 text-white',
    switcherUnselectedClass: 'border-white/10 bg-black/25 text-white/75 hover:border-white/25',
    switcherCheckClass: 'bg-[#d4af37] text-[#08080a]',
    pageShellClass: 'min-h-screen bg-[#08080a] text-[#f5f2eb] transition-colors duration-300',
    pageBannerClass: 'border-b border-[#d4af37]/25 bg-gradient-to-b from-[#13100c] via-[#0d0b0a] to-[#08080a] px-5 pt-10 pb-8 sm:px-8',
    tabStripClass: 'rounded-2xl border border-[#d4af37]/30 bg-[#12100c] p-1.5 shadow-inner',
    tabFadeFromClass: 'from-[#12100c]',
    tabPillActiveClass: 'bg-gradient-to-r from-[#d4af37] to-[#f0cb65] shadow-[0_4px_18px_rgba(212,175,55,0.35)]',
    tabActiveTextClass: 'text-[#08080a]',
    tabInactiveTextClass: 'text-[#d4ccb8] hover:text-white',
    panelClass: 'border-[#d4af37]/25 bg-[#100f0c] text-[#f5f2eb] shadow-[0_18px_50px_rgba(0,0,0,0.45)]',
    panelAltClass: 'border-white/10 bg-[#14130f] text-[#f5f2eb]',
    badgeClass: 'border-[#d4af37]/40 bg-[#d4af37]/15 text-[#f8e6a0]',
    inputClass: 'border-white/15 bg-[#151410] text-white placeholder:text-neutral-500 focus:border-[#d4af37]',
    heroBackdropStyle:
      'bg-[radial-gradient(ellipse_70%_55%_at_50%_40%,rgba(212,175,55,0.12),transparent_70%)]',
    sectionDividerClass: 'border-[#d4af37]/15',
    surfacePrimaryClass: 'bg-[#08080a] text-[#f5f2eb]',
    surfaceMutedClass: 'bg-[#0b0a08] text-[#f5f2eb]',
    cardClass: 'border-[#d4af37]/25 bg-[#11100d]/95 text-[#f5f2eb]',
    cardAltClass: 'border-white/10 bg-[#12110e]',
    headingClass: 'text-[#f8f5ee]',
    bodyTextClass: 'text-[#d6d0c4]',
    mutedTextClass: 'text-[#beb6a4]',
    accentTextClass: 'text-[#d4af37]',
    accentBorderClass: 'border-[#d4af37]/35',
    primaryCtaClass:
      'bg-gradient-to-r from-[#c79a26] via-[#f0cb65] to-[#d4af37] text-[#08080a] shadow-[0_12px_32px_rgba(212,175,55,0.28)] hover:shadow-[0_16px_40px_rgba(212,175,55,0.4)]',
    secondaryCtaClass:
      'border-[#d4af37]/35 bg-[#12110e]/80 text-[#f5dc82] hover:border-[#d4af37] hover:bg-[#1b1810]',
    footerClass: 'border-t border-[#d4af37]/15 bg-[#060607] text-[#b8b0a0]',
    newsStripClass:
      'border-b border-[#d4af37]/30 bg-gradient-to-r from-[#1a0d12] via-[#13100b] to-[#1a0d12] text-[#f5f2eb]',
    arenaFrameClass: '',
  },
  parchment: {
    id: 'parchment',
    name: 'Royal Parchment',
    tagline: 'Sunlit Oxford vellum, espresso ink & burgundy',
    isLight: true,
    swatches: ['#f4ecdc', '#9a6b16', '#9f1d2c'],
    metaThemeColor: '#f4ecdc',
    bodyBgHex: '#f4ecdc',
    bodyInkHex: '#1f1810',
    particleRgb: [154, 107, 22],
    particleCoreRgba: 'rgba(159, 29, 44, 0.72)',
    shellClass: 'min-h-screen bg-[#f4ecdc] text-[#1f1810] transition-colors duration-300',
    headerClass: 'sticky top-0 z-[55] border-b border-[#9a6b16]/25 bg-[#fbf6ea]/95 backdrop-blur-md shadow-xs transition-colors duration-300',
    brandClass: 'text-[#9f1d2c] hover:text-[#7a1420]',
    navActiveClass: 'text-[#1f1810] font-bold',
    navInactiveClass: 'text-[#5b4d3c] hover:text-[#1f1810]',
    navUnderlineClass:
      'bg-gradient-to-r from-[#9f1d2c] via-[#b8861b] to-[#9f1d2c] shadow-[0_2px_10px_rgba(159,29,44,0.28)]',
    headerHairlineClass:
      'bg-gradient-to-r from-[#9f1d2c] via-[#c6932b] to-[#9a6b16]',
    soundBtnOffClass: 'border-[#9a6b16]/30 bg-[#f2e8d4] text-[#433728] hover:border-[#9f1d2c]/50',
    soundBtnOnClass:
      'border-[#9f1d2c]/55 bg-[#f9efe0] text-[#8a1825] shadow-xs',
    userChipClass: 'border-[#9a6b16]/30 bg-[#efe4ce] text-[#2c2216]',
    logoutBtnClass:
      'border-[#9f1d2c]/45 bg-[#f9eaec] text-[#8a1825] hover:bg-[#9f1d2c] hover:text-white',
    loginBtnClass:
      'bg-gradient-to-r from-[#9f1d2c] to-[#7a1420] text-[#fff9f0] shadow-[0_4px_16px_rgba(159,29,44,0.28)] hover:from-[#b42435] hover:to-[#9f1d2c]',
    popoverClass:
      'border border-[#9a6b16]/30 bg-[#fcf8ef] text-[#1f1810] shadow-[0_20px_50px_rgba(45,32,12,0.2)]',
    mobileDrawerClass: 'border-t border-[#9a6b16]/20 bg-[#fbf6ea]',
    mobileBarClass:
      'border-t border-[#9a6b16]/25 bg-[#fbf6ea]/95 text-[#4a3e30]',
    dotActiveClass: 'bg-[#9f1d2c] shadow-[0_0_8px_rgba(159,29,44,0.55)]',
    dotAdminClass: 'bg-[#9a6b16] shadow-[0_0_8px_rgba(154,107,22,0.55)]',
    mobileNavActiveClass: 'border border-[#9f1d2c]/45 bg-[#f2e5ce] text-[#9f1d2c]',
    mobileNavInactiveClass: 'text-[#5b4d3c] hover:text-[#1f1810]',
    mobileDrawerActiveClass: 'border border-[#9f1d2c]/45 bg-[#f2e5ce] text-[#1f1810]',
    switcherSelectedClass: 'border-[#9f1d2c] bg-[#f4e8d1] text-[#1f1810]',
    switcherUnselectedClass: 'border-[#9a6b16]/25 bg-[#fbf6ea] text-[#4a3d2e] hover:border-[#9a6b16]/55',
    switcherCheckClass: 'bg-[#9f1d2c] text-white',
    pageShellClass: 'min-h-screen bg-[#f4ecdc] text-[#1f1810] transition-colors duration-300',
    pageBannerClass: 'border-b border-[#9a6b16]/25 bg-gradient-to-b from-[#efe3cb] via-[#f4ecdc] to-[#f4ecdc] px-5 pt-10 pb-8 sm:px-8',
    tabStripClass: 'rounded-2xl border border-[#9a6b16]/30 bg-[#efe4ce] p-1.5 shadow-inner',
    tabFadeFromClass: 'from-[#efe4ce]',
    tabPillActiveClass: 'bg-gradient-to-r from-[#9f1d2c] to-[#7a1420] shadow-[0_4px_14px_rgba(159,29,44,0.28)]',
    tabActiveTextClass: 'text-[#fff9f0]',
    tabInactiveTextClass: 'text-[#4a3d2e] hover:text-[#1f1810]',
    panelClass: 'border-[#9a6b16]/30 bg-[#fcf8ef] text-[#1f1810] shadow-[0_14px_38px_rgba(52,36,14,0.1)]',
    panelAltClass: 'border-[#9a6b16]/20 bg-[#f2e7d2] text-[#1f1810]',
    badgeClass: 'border-[#9f1d2c]/40 bg-[#f9eaec] text-[#8a1825]',
    inputClass: 'border-[#9a6b16]/30 bg-white text-[#1f1810] placeholder:text-[#7c6a56] focus:border-[#9f1d2c]',
    heroBackdropStyle:
      'bg-[radial-gradient(ellipse_75%_60%_at_50%_40%,rgba(154,107,22,0.16),transparent_72%)]',
    sectionDividerClass: 'border-[#9a6b16]/20',
    surfacePrimaryClass: 'bg-[#f4ecdc] text-[#1f1810]',
    surfaceMutedClass: 'bg-[#ece1cb] text-[#1f1810]',
    cardClass:
      'border-[#9a6b16]/28 bg-[#fcf8ef] text-[#1f1810] shadow-[0_12px_34px_rgba(68,48,18,0.08)]',
    cardAltClass: 'border-[#9a6b16]/20 bg-[#f2e7d2] text-[#1f1810]',
    headingClass: 'text-[#1b140d]',
    bodyTextClass: 'text-[#3d3124]',
    mutedTextClass: 'text-[#655645]',
    accentTextClass: 'text-[#92620f]',
    accentBorderClass: 'border-[#9a6b16]/35',
    primaryCtaClass:
      'bg-gradient-to-r from-[#9f1d2c] via-[#b82738] to-[#8a1825] text-[#fffaf2] shadow-[0_10px_28px_rgba(159,29,44,0.26)] hover:shadow-[0_14px_34px_rgba(159,29,44,0.36)]',
    secondaryCtaClass:
      'border-[#9a6b16]/45 bg-[#faf4e6] text-[#7c510a] hover:border-[#9a6b16] hover:bg-[#f2e6cf]',
    footerClass: 'border-t border-[#9a6b16]/25 bg-[#e9ddc5] text-[#4a3d2e]',
    newsStripClass:
      'border-b border-[#9a6b16]/30 bg-gradient-to-r from-[#efe3cb] via-[#f7eedc] to-[#efe3cb] text-[#241b11]',
    arenaFrameClass: '',
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald Library',
    tagline: 'Oxford velvet emerald, antique brass & jade',
    isLight: false,
    swatches: ['#051611', '#34d399', '#e2be69'],
    metaThemeColor: '#051611',
    bodyBgHex: '#051611',
    bodyInkHex: '#eef6f1',
    particleRgb: [62, 207, 142],
    particleCoreRgba: 'rgba(226, 190, 105, 0.92)',
    shellClass: 'min-h-screen bg-[#051611] text-[#eef6f1] transition-colors duration-300',
    headerClass: 'sticky top-0 z-[55] border-b border-[#34d399]/22 bg-[#061c15]/95 backdrop-blur-md transition-colors duration-300',
    brandClass: 'text-[#e2be69] hover:text-[#6ee7b7]',
    navActiveClass: 'text-[#ffffff]',
    navInactiveClass: 'text-[#a7d7c5]/80 hover:text-white',
    navUnderlineClass:
      'bg-gradient-to-r from-[#10b981] via-[#e2be69] to-[#34d399] shadow-[0_0_12px_rgba(52,211,153,0.65)]',
    headerHairlineClass:
      'bg-gradient-to-r from-[#10b981] via-[#e2be69] to-[#34d399]',
    soundBtnOffClass: 'border-[#34d399]/25 bg-[#09241b] text-[#bfe8d7] hover:border-[#6ee7b7]/50',
    soundBtnOnClass:
      'border-[#34d399]/60 bg-[#0b2b20] text-[#6ee7b7] shadow-[0_0_16px_rgba(52,211,153,0.22)]',
    userChipClass: 'border-[#e2be69]/30 bg-[#09241b] text-[#d6efe4]',
    logoutBtnClass:
      'border-[#34d399]/40 bg-[#09241b] text-[#a7f3d0] hover:border-[#6ee7b7] hover:text-white',
    loginBtnClass:
      'bg-gradient-to-r from-[#10b981] to-[#059669] text-[#03140e] font-bold shadow-[0_4px_18px_rgba(16,185,129,0.35)] hover:from-[#34d399] hover:to-[#10b981]',
    popoverClass:
      'border border-[#34d399]/30 bg-[#071f17]/98 text-[#eef6f1] shadow-[0_24px_60px_rgba(0,0,0,0.82)]',
    mobileDrawerClass: 'border-t border-[#34d399]/20 bg-[#061c15]',
    mobileBarClass:
      'border-t border-[#34d399]/22 bg-[#061c15]/95 text-[#bfe8d7]',
    dotActiveClass: 'bg-[#34d399] shadow-[0_0_10px_rgba(52,211,153,0.8)]',
    dotAdminClass: 'bg-[#e2be69] shadow-[0_0_10px_rgba(226,190,105,0.85)]',
    mobileNavActiveClass: 'border border-[#34d399]/50 bg-[#0a291e] text-[#6ee7b7]',
    mobileNavInactiveClass: 'text-[#a7d7c5]/75 hover:text-white',
    mobileDrawerActiveClass: 'border border-[#34d399]/55 bg-[#0b2b20] text-[#eef6f1]',
    switcherSelectedClass: 'border-[#34d399]/80 bg-[#0c2d22] text-white',
    switcherUnselectedClass: 'border-white/10 bg-black/25 text-white/75 hover:border-[#34d399]/40',
    switcherCheckClass: 'bg-[#34d399] text-[#04140e]',
    pageShellClass: 'min-h-screen bg-[#051611] text-[#eef6f1] transition-colors duration-300',
    pageBannerClass: 'border-b border-[#34d399]/25 bg-gradient-to-b from-[#09241b] via-[#061b14] to-[#051611] px-5 pt-10 pb-8 sm:px-8',
    tabStripClass: 'rounded-2xl border border-[#34d399]/30 bg-[#072017] p-1.5 shadow-inner',
    tabFadeFromClass: 'from-[#072017]',
    tabPillActiveClass: 'bg-gradient-to-r from-[#10b981] to-[#34d399] shadow-[0_4px_18px_rgba(52,211,153,0.3)]',
    tabActiveTextClass: 'text-[#04140e]',
    tabInactiveTextClass: 'text-[#a7d7c5] hover:text-white',
    panelClass: 'border-[#34d399]/25 bg-[#082018] text-[#eef6f1] shadow-[0_18px_50px_rgba(2,20,14,0.55)]',
    panelAltClass: 'border-[#e2be69]/20 bg-[#0a261d] text-[#eef6f1]',
    badgeClass: 'border-[#34d399]/40 bg-[#10b981]/15 text-[#a7f3d0]',
    inputClass: 'border-[#34d399]/25 bg-[#051611] text-[#eef6f1] placeholder:text-[#74a595] focus:border-[#34d399]',
    heroBackdropStyle:
      'bg-[radial-gradient(ellipse_70%_55%_at_50%_40%,rgba(52,211,153,0.14),transparent_70%)]',
    sectionDividerClass: 'border-[#34d399]/18',
    surfacePrimaryClass: 'bg-[#051611] text-[#eef6f1]',
    surfaceMutedClass: 'bg-[#071e17] text-[#eef6f1]',
    cardClass: 'border-[#34d399]/25 bg-[#09221a]/95 text-[#eef6f1]',
    cardAltClass: 'border-[#e2be69]/20 bg-[#0a261d]',
    headingClass: 'text-[#f2faf5]',
    bodyTextClass: 'text-[#c9e3d7]',
    mutedTextClass: 'text-[#97bfb0]',
    accentTextClass: 'text-[#e2be69]',
    accentBorderClass: 'border-[#34d399]/35',
    primaryCtaClass:
      'bg-gradient-to-r from-[#d4af37] via-[#f0d386] to-[#34d399] text-[#04140e] shadow-[0_12px_32px_rgba(52,211,153,0.24)] hover:shadow-[0_16px_40px_rgba(52,211,153,0.36)]',
    secondaryCtaClass:
      'border-[#34d399]/40 bg-[#082219]/90 text-[#a7f3d0] hover:border-[#6ee7b7] hover:bg-[#0d3024]',
    footerClass: 'border-t border-[#34d399]/18 bg-[#04110d] text-[#97bfb0]',
    newsStripClass:
      'border-b border-[#34d399]/30 bg-gradient-to-r from-[#072018] via-[#0c261c] to-[#072018] text-[#eef6f1]',
    arenaFrameClass: '',
  },
  sovereign: {
    id: 'sovereign',
    name: 'Sovereign Power',
    tagline: '48 Laws: deep royal blue, crimson velvet & gold',
    isLight: false,
    swatches: ['#060d20', '#dc2626', '#d4af37'],
    metaThemeColor: '#060d20',
    bodyBgHex: '#060d20',
    bodyInkHex: '#f7f1e3',
    particleRgb: [220, 38, 38],
    particleCoreRgba: 'rgba(248, 230, 160, 0.94)',
    shellClass:
      'min-h-screen bg-gradient-to-b from-[#060d20] via-[#09132e] to-[#120714] text-[#f7f1e3] transition-colors duration-300',
    headerClass:
      'sticky top-0 z-[55] border-b border-[#dc2626]/30 bg-[#081128]/95 backdrop-blur-md shadow-[0_8px_28px_rgba(6,13,32,0.8)] transition-colors duration-300',
    brandClass: 'text-[#d4af37] hover:text-[#fca5a5]',
    navActiveClass: 'text-[#fbe393]',
    navInactiveClass: 'text-[#cbd5e1]/80 hover:text-white',
    navUnderlineClass:
      'bg-gradient-to-r from-[#dc2626] via-[#f8e6a0] to-[#d4af37] shadow-[0_0_12px_rgba(220,38,38,0.75)]',
    headerHairlineClass:
      'bg-gradient-to-r from-[#dc2626] via-[#f8e6a0] to-[#1d4ed8]',
    soundBtnOffClass: 'border-[#d4af37]/30 bg-[#0e1b3d]/85 text-[#e2e8f0] hover:border-[#d4af37]/60',
    soundBtnOnClass:
      'border-[#dc2626]/70 bg-[#2a0c18] text-[#fbe393] shadow-[0_0_18px_rgba(220,38,38,0.28)]',
    userChipClass: 'border-[#d4af37]/35 bg-[#0c1736] text-[#f3e8d2]',
    logoutBtnClass:
      'border-[#dc2626]/50 bg-[#260b16] text-[#fca5a5] hover:border-[#f8e6a0] hover:text-white',
    loginBtnClass:
      'bg-gradient-to-r from-[#b91c1c] via-[#dc2626] to-[#d4af37] text-white font-bold shadow-[0_4px_20px_rgba(185,28,28,0.42)] hover:brightness-110',
    popoverClass:
      'border border-[#d4af37]/35 bg-[#08122b]/98 text-[#f7f1e3] shadow-[0_24px_60px_rgba(0,0,0,0.85)]',
    mobileDrawerClass: 'border-t border-[#dc2626]/25 bg-[#081128]',
    mobileBarClass:
      'border-t border-[#d4af37]/25 bg-[#081128]/95 text-[#e2e8f0]',
    dotActiveClass: 'bg-[#dc2626] shadow-[0_0_10px_rgba(220,38,38,0.8)]',
    dotAdminClass: 'bg-[#d4af37] shadow-[0_0_10px_rgba(212,175,55,0.85)]',
    mobileNavActiveClass: 'border border-[#dc2626]/55 bg-[#220a16] text-[#fbe393]',
    mobileNavInactiveClass: 'text-[#cbd5e1]/75 hover:text-white',
    mobileDrawerActiveClass: 'border border-[#d4af37]/50 bg-[#0f1d42] text-[#fbe393]',
    switcherSelectedClass: 'border-[#d4af37]/80 bg-[#101f44] text-white',
    switcherUnselectedClass: 'border-white/10 bg-black/25 text-white/75 hover:border-[#d4af37]/40',
    switcherCheckClass: 'bg-[#dc2626] text-white',
    pageShellClass: 'min-h-screen bg-gradient-to-b from-[#060d20] via-[#09132e] to-[#120714] text-[#f7f1e3] transition-colors duration-300',
    pageBannerClass: 'border-b border-[#dc2626]/30 bg-gradient-to-b from-[#170914] via-[#0b1533] to-[#060d20] px-5 pt-10 pb-8 sm:px-8',
    tabStripClass: 'rounded-2xl border border-[#d4af37]/30 bg-[#08122b] p-1.5 shadow-inner',
    tabFadeFromClass: 'from-[#08122b]',
    tabPillActiveClass: 'bg-gradient-to-r from-[#b91c1c] via-[#dc2626] to-[#d4af37] shadow-[0_4px_18px_rgba(220,38,38,0.38)]',
    tabActiveTextClass: 'text-white',
    tabInactiveTextClass: 'text-[#cbd5e1] hover:text-white',
    panelClass: 'border-[#d4af37]/30 bg-gradient-to-br from-[#0b1635] via-[#0f152e] to-[#200a14] text-[#f7f1e3] shadow-[0_18px_50px_rgba(3,7,22,0.65)]',
    panelAltClass: 'border-[#dc2626]/25 bg-[#0c1736] text-[#f7f1e3]',
    badgeClass: 'border-[#dc2626]/45 bg-[#2a0c18] text-[#fbe393]',
    inputClass: 'border-[#d4af37]/25 bg-[#071024] text-[#f7f1e3] placeholder:text-slate-500 focus:border-[#d4af37]',
    heroBackdropStyle:
      'bg-[radial-gradient(ellipse_75%_60%_at_50%_38%,rgba(185,28,28,0.22),rgba(29,78,216,0.14)_50%,transparent_75%)]',
    sectionDividerClass: 'border-[#d4af37]/25',
    surfacePrimaryClass: 'bg-[#060d20] text-[#f7f1e3]',
    surfaceMutedClass: 'bg-[#0b1533] text-[#f7f1e3]',
    cardClass:
      'border-[#d4af37]/30 bg-gradient-to-br from-[#0b1635]/95 via-[#101630]/95 to-[#220a14]/95 text-[#f7f1e3] shadow-[0_14px_38px_rgba(3,7,22,0.6)]',
    cardAltClass: 'border-[#dc2626]/25 bg-[#0d193a]',
    headingClass: 'text-[#fbe393]',
    bodyTextClass: 'text-[#e2dccf]',
    mutedTextClass: 'text-[#a5b4cf]',
    accentTextClass: 'text-[#d4af37]',
    accentBorderClass: 'border-[#dc2626]/45',
    primaryCtaClass:
      'bg-gradient-to-r from-[#b91c1c] via-[#d4af37] to-[#1e3a8a] text-white font-bold shadow-[0_12px_32px_rgba(185,28,28,0.34)] hover:shadow-[0_16px_40px_rgba(212,175,55,0.42)]',
    secondaryCtaClass:
      'border-[#d4af37]/45 bg-[#0b1738]/90 text-[#fbe393] hover:border-[#dc2626] hover:bg-[#230b16]',
    footerClass: 'border-t border-[#dc2626]/25 bg-[#050a1a] text-[#a5b4cf]',
    newsStripClass:
      'border-b border-[#d4af37]/35 bg-gradient-to-r from-[#240914] via-[#0b1838] to-[#240914] text-[#f7f1e3]',
    arenaFrameClass: '',
  },
  strategist: {
    id: 'strategist',
    name: 'Iron Tactician',
    tagline: 'Matte war-room iron, scarlet crimson & bone parchment',
    isLight: false,
    swatches: ['#141110', '#c81e1e', '#e8dcc2'],
    metaThemeColor: '#141110',
    bodyBgHex: '#141110',
    bodyInkHex: '#f1e9d8',
    particleRgb: [200, 30, 30],
    particleCoreRgba: 'rgba(241, 233, 216, 0.9)',
    shellClass:
      'min-h-screen bg-gradient-to-b from-[#141110] via-[#191312] to-[#210d0e] text-[#f1e9d8] transition-colors duration-300',
    headerClass:
      'sticky top-0 z-[55] border-b border-[#c81e1e]/35 bg-[#120e0e]/95 backdrop-blur-md shadow-[0_8px_28px_rgba(10,6,6,0.85)] transition-colors duration-300',
    brandClass: 'text-[#e8dcc2] hover:text-[#f87171]',
    navActiveClass: 'text-[#f4e6c8]',
    navInactiveClass: 'text-[#c9beab]/80 hover:text-[#f1e9d8]',
    navUnderlineClass:
      'bg-gradient-to-r from-[#b91c1c] via-[#e8dcc2] to-[#c99c45] shadow-[0_0_12px_rgba(200,30,30,0.72)]',
    headerHairlineClass:
      'bg-gradient-to-r from-[#b91c1c] via-[#e8dcc2] to-[#c99c45]',
    soundBtnOffClass: 'border-[#e8dcc2]/25 bg-[#1f1716]/90 text-[#e8dcc2] hover:border-[#c81e1e]/60',
    soundBtnOnClass:
      'border-[#c81e1e]/75 bg-[#330d10] text-[#f4e6c8] shadow-[0_0_18px_rgba(200,30,30,0.28)]',
    userChipClass: 'border-[#c99c45]/35 bg-[#1c1514] text-[#f1e9d8]',
    logoutBtnClass:
      'border-[#c81e1e]/55 bg-[#2c0b0e] text-[#fca5a5] hover:border-[#e8dcc2] hover:text-white',
    loginBtnClass:
      'bg-gradient-to-r from-[#991b1b] via-[#c81e1e] to-[#7f1d1d] text-[#faf3e3] font-bold shadow-[0_4px_20px_rgba(185,28,28,0.42)] hover:brightness-110',
    popoverClass:
      'border border-[#e8dcc2]/30 bg-[#171211]/98 text-[#f1e9d8] shadow-[0_24px_60px_rgba(0,0,0,0.88)]',
    mobileDrawerClass: 'border-t border-[#c81e1e]/30 bg-[#141110]',
    mobileBarClass:
      'border-t border-[#e8dcc2]/20 bg-[#141110]/95 text-[#d8cdba]',
    dotActiveClass: 'bg-[#c81e1e] shadow-[0_0_10px_rgba(200,30,30,0.8)]',
    dotAdminClass: 'bg-[#e8dcc2] shadow-[0_0_10px_rgba(232,220,194,0.8)]',
    mobileNavActiveClass: 'border border-[#c81e1e]/55 bg-[#2a0e10] text-[#f4e6c8]',
    mobileNavInactiveClass: 'text-[#c9beab]/75 hover:text-white',
    mobileDrawerActiveClass: 'border border-[#c81e1e]/55 bg-[#290c0e] text-[#f4e6c8]',
    switcherSelectedClass: 'border-[#c81e1e]/80 bg-[#2a1213] text-[#faf3e3]',
    switcherUnselectedClass: 'border-white/10 bg-black/25 text-white/75 hover:border-[#e8dcc2]/40',
    switcherCheckClass: 'bg-[#c81e1e] text-white',
    pageShellClass: 'min-h-screen bg-gradient-to-b from-[#141110] via-[#191312] to-[#210d0e] text-[#f1e9d8] transition-colors duration-300',
    pageBannerClass: 'border-b border-[#c81e1e]/35 bg-gradient-to-b from-[#230e10] via-[#191312] to-[#141110] px-5 pt-10 pb-8 sm:px-8',
    tabStripClass: 'rounded-2xl border border-[#e8dcc2]/25 bg-[#1b1514] p-1.5 shadow-inner',
    tabFadeFromClass: 'from-[#1b1514]',
    tabPillActiveClass: 'bg-gradient-to-r from-[#991b1b] via-[#c81e1e] to-[#c99c45] shadow-[0_4px_18px_rgba(200,30,30,0.38)]',
    tabActiveTextClass: 'text-[#faf3e3]',
    tabInactiveTextClass: 'text-[#c9beab] hover:text-white',
    panelClass: 'border-[#e8dcc2]/25 bg-gradient-to-br from-[#1b1614] via-[#181312] to-[#260d0f] text-[#f1e9d8] shadow-[0_18px_50px_rgba(8,5,5,0.68)]',
    panelAltClass: 'border-[#c81e1e]/28 bg-[#201716] text-[#f1e9d8]',
    badgeClass: 'border-[#c81e1e]/45 bg-[#2c0b0e] text-[#f4e6c8]',
    inputClass: 'border-[#e8dcc2]/20 bg-[#120e0e] text-[#f1e9d8] placeholder:text-[#8f8474] focus:border-[#c81e1e]',
    heroBackdropStyle:
      'bg-[radial-gradient(ellipse_75%_60%_at_50%_38%,rgba(185,28,28,0.24),rgba(201,156,69,0.1)_55%,transparent_76%)]',
    sectionDividerClass: 'border-[#e8dcc2]/20',
    surfacePrimaryClass: 'bg-[#141110] text-[#f1e9d8]',
    surfaceMutedClass: 'bg-[#1b1514] text-[#f1e9d8]',
    cardClass:
      'border-[#e8dcc2]/25 bg-gradient-to-br from-[#1b1614]/95 via-[#181312]/95 to-[#290c0e]/95 text-[#f1e9d8] shadow-[0_14px_38px_rgba(8,5,5,0.68)]',
    cardAltClass: 'border-[#c81e1e]/28 bg-[#201716]',
    headingClass: 'text-[#f4e6c8]',
    bodyTextClass: 'text-[#ded5c2]',
    mutedTextClass: 'text-[#b5aa97]',
    accentTextClass: 'text-[#c99c45]',
    accentBorderClass: 'border-[#c81e1e]/45',
    primaryCtaClass:
      'bg-gradient-to-r from-[#991b1b] via-[#c81e1e] to-[#c99c45] text-[#faf3e3] font-bold shadow-[0_12px_32px_rgba(185,28,28,0.36)] hover:shadow-[0_16px_40px_rgba(200,30,30,0.45)]',
    secondaryCtaClass:
      'border-[#e8dcc2]/40 bg-[#1e1716]/90 text-[#f4e6c8] hover:border-[#c81e1e] hover:bg-[#2c0d10]',
    footerClass: 'border-t border-[#c81e1e]/28 bg-[#0f0c0b] text-[#b5aa97]',
    newsStripClass:
      'border-b border-[#c99c45]/30 bg-gradient-to-r from-[#2c0b0e] via-[#1c1615] to-[#2c0b0e] text-[#f1e9d8]',
    arenaFrameClass: '',
  },
  atelier: {
    id: 'atelier',
    name: 'Bronze Atelier',
    tagline: 'Burnished copper-bronze, dark walnut & Renaissance ivory',
    isLight: false,
    swatches: ['#140f0a', '#d97706', '#f3e5cc'],
    metaThemeColor: '#140f0a',
    bodyBgHex: '#140f0a',
    bodyInkHex: '#f4ead8',
    particleRgb: [217, 119, 6],
    particleCoreRgba: 'rgba(246, 213, 148, 0.92)',
    shellClass:
      'min-h-screen bg-gradient-to-b from-[#140f0a] via-[#1d140c] to-[#0f1c20] text-[#f4ead8] transition-colors duration-300',
    headerClass:
      'sticky top-0 z-[55] border-b border-[#d97706]/32 bg-[#130e09]/95 backdrop-blur-md shadow-[0_8px_28px_rgba(10,7,4,0.84)] transition-colors duration-300',
    brandClass: 'text-[#e59a3c] hover:text-[#f6d594]',
    navActiveClass: 'text-[#f6d594]',
    navInactiveClass: 'text-[#cdbda6]/80 hover:text-[#f4ead8]',
    navUnderlineClass:
      'bg-gradient-to-r from-[#b45309] via-[#f6d594] to-[#0f766e] shadow-[0_0_12px_rgba(217,119,6,0.7)]',
    headerHairlineClass:
      'bg-gradient-to-r from-[#92400e] via-[#f6d594] to-[#115e59]',
    soundBtnOffClass: 'border-[#d97706]/30 bg-[#22180f]/90 text-[#f3e5cc] hover:border-[#f6d594]/50',
    soundBtnOnClass:
      'border-[#d97706]/75 bg-[#33200c] text-[#f6d594] shadow-[0_0_18px_rgba(217,119,6,0.28)]',
    userChipClass: 'border-[#d97706]/35 bg-[#20160d] text-[#f4ead8]',
    logoutBtnClass:
      'border-[#b45309]/55 bg-[#2b1a0b] text-[#fdba74] hover:border-[#f6d594] hover:text-white',
    loginBtnClass:
      'bg-gradient-to-r from-[#92400e] via-[#d97706] to-[#b45309] text-[#fff8ec] font-bold shadow-[0_4px_20px_rgba(217,119,6,0.4)] hover:brightness-110',
    popoverClass:
      'border border-[#d97706]/35 bg-[#19120b]/98 text-[#f4ead8] shadow-[0_24px_60px_rgba(0,0,0,0.88)]',
    mobileDrawerClass: 'border-t border-[#d97706]/25 bg-[#140f0a]',
    mobileBarClass:
      'border-t border-[#d97706]/25 bg-[#140f0a]/95 text-[#dfd0b8]',
    dotActiveClass: 'bg-[#d97706] shadow-[0_0_10px_rgba(217,119,6,0.8)]',
    dotAdminClass: 'bg-[#f6d594] shadow-[0_0_10px_rgba(246,213,148,0.85)]',
    mobileNavActiveClass: 'border border-[#d97706]/50 bg-[#281a0c] text-[#f6d594]',
    mobileNavInactiveClass: 'text-[#cdbda6]/75 hover:text-white',
    mobileDrawerActiveClass: 'border border-[#d97706]/55 bg-[#2b1b0d] text-[#f6d594]',
    switcherSelectedClass: 'border-[#d97706]/80 bg-[#2c1c0d] text-[#fff8ec]',
    switcherUnselectedClass: 'border-white/10 bg-black/25 text-white/75 hover:border-[#d97706]/45',
    switcherCheckClass: 'bg-[#d97706] text-white',
    pageShellClass: 'min-h-screen bg-gradient-to-b from-[#140f0a] via-[#1d140c] to-[#0f1c20] text-[#f4ead8] transition-colors duration-300',
    pageBannerClass: 'border-b border-[#d97706]/32 bg-gradient-to-b from-[#24170b] via-[#1a130c] to-[#140f0a] px-5 pt-10 pb-8 sm:px-8',
    tabStripClass: 'rounded-2xl border border-[#d97706]/30 bg-[#1b140d] p-1.5 shadow-inner',
    tabFadeFromClass: 'from-[#1b140d]',
    tabPillActiveClass: 'bg-gradient-to-r from-[#b45309] via-[#d97706] to-[#0f766e] shadow-[0_4px_18px_rgba(217,119,6,0.35)]',
    tabActiveTextClass: 'text-[#fff8ec]',
    tabInactiveTextClass: 'text-[#d9c8b0] hover:text-white',
    panelClass: 'border-[#d97706]/30 bg-gradient-to-br from-[#1e160e] via-[#18120c] to-[#102024] text-[#f4ead8] shadow-[0_18px_50px_rgba(8,6,3,0.68)]',
    panelAltClass: 'border-[#d97706]/25 bg-[#211810] text-[#f4ead8]',
    badgeClass: 'border-[#d97706]/45 bg-[#2d1c0c] text-[#f6d594]',
    inputClass: 'border-[#d97706]/28 bg-[#120d08] text-[#f4ead8] placeholder:text-[#9c8c77] focus:border-[#d97706]',
    heroBackdropStyle:
      'bg-[radial-gradient(ellipse_75%_60%_at_50%_38%,rgba(217,119,6,0.22),rgba(15,118,110,0.14)_56%,transparent_76%)]',
    sectionDividerClass: 'border-[#d97706]/22',
    surfacePrimaryClass: 'bg-[#140f0a] text-[#f4ead8]',
    surfaceMutedClass: 'bg-[#1c150e] text-[#f4ead8]',
    cardClass:
      'border-[#d97706]/30 bg-gradient-to-br from-[#1e160e]/95 via-[#18120c]/95 to-[#102024]/95 text-[#f4ead8] shadow-[0_14px_38px_rgba(8,6,3,0.68)]',
    cardAltClass: 'border-[#d97706]/26 bg-[#231910]',
    headingClass: 'text-[#f6d594]',
    bodyTextClass: 'text-[#e3d7c3]',
    mutedTextClass: 'text-[#bcae98]',
    accentTextClass: 'text-[#e59a3c]',
    accentBorderClass: 'border-[#d97706]/45',
    primaryCtaClass:
      'bg-gradient-to-r from-[#92400e] via-[#d97706] to-[#0f766e] text-[#fff8ec] font-bold shadow-[0_12px_32px_rgba(217,119,6,0.34)] hover:shadow-[0_16px_40px_rgba(217,119,6,0.45)]',
    secondaryCtaClass:
      'border-[#d97706]/45 bg-[#21170e]/90 text-[#f6d594] hover:border-[#f6d594] hover:bg-[#2d1e10]',
    footerClass: 'border-t border-[#d97706]/24 bg-[#100c08] text-[#bcae98]',
    newsStripClass:
      'border-b border-[#d97706]/35 bg-gradient-to-r from-[#2b1a0b] via-[#1c150e] to-[#0f2326] text-[#f4ead8]',
    arenaFrameClass: '',
  },
  apple: {
    id: 'apple',
    name: 'Apple Minimal',
    tagline: 'Pure black & white Cupertino minimalism',
    isLight: true,
    swatches: ['#ffffff', '#f5f5f7', '#000000'],
    metaThemeColor: '#ffffff',
    bodyBgHex: '#ffffff',
    bodyInkHex: '#1d1d1f',
    particleRgb: [29, 29, 31],
    particleCoreRgba: 'rgba(0, 0, 0, 0.72)',
    shellClass: 'min-h-screen bg-[#ffffff] text-[#1d1d1f] transition-colors duration-300',
    headerClass:
      'sticky top-0 z-[55] border-b border-[#d2d2d7] bg-[#ffffff]/90 backdrop-blur-xl transition-colors duration-300',
    brandClass: 'text-[#000000] hover:text-[#424245]',
    navActiveClass: 'text-[#000000] font-semibold',
    navInactiveClass: 'text-[#6e6e73] hover:text-[#000000]',
    navUnderlineClass: 'bg-[#000000] shadow-none',
    headerHairlineClass: 'bg-gradient-to-r from-[#000000] via-[#52525b] to-[#000000]',
    soundBtnOffClass:
      'border-[#d2d2d7] bg-[#f5f5f7] text-[#1d1d1f] hover:border-[#86868b] hover:bg-[#e8e8ed]',
    soundBtnOnClass:
      'border-[#000000] bg-[#000000] text-[#ffffff] shadow-[0_6px_16px_rgba(0,0,0,0.12)]',
    userChipClass: 'border-[#d2d2d7] bg-[#f5f5f7] text-[#1d1d1f]',
    logoutBtnClass:
      'border-[#d2d2d7] bg-[#ffffff] text-[#1d1d1f] hover:border-[#000000] hover:bg-[#000000] hover:text-[#ffffff]',
    loginBtnClass:
      'bg-[#000000] text-[#ffffff] font-semibold shadow-sm hover:bg-[#1d1d1f]',
    popoverClass:
      'border border-[#d2d2d7] bg-[#ffffff]/98 text-[#1d1d1f] shadow-[0_24px_60px_rgba(0,0,0,0.14)]',
    mobileDrawerClass: 'border-t border-[#d2d2d7] bg-[#ffffff]',
    mobileBarClass:
      'border-t border-[#d2d2d7] bg-[#ffffff]/95 text-[#6e6e73]',
    dotActiveClass: 'bg-[#000000]',
    dotAdminClass: 'bg-[#1d1d1f]',
    mobileNavActiveClass: 'border border-[#000000]/20 bg-[#f5f5f7] text-[#000000]',
    mobileNavInactiveClass: 'text-[#6e6e73] hover:text-[#000000]',
    mobileDrawerActiveClass: 'border border-[#000000] bg-[#000000] text-[#ffffff]',
    switcherSelectedClass: 'border-[#000000] bg-[#f5f5f7] text-[#000000]',
    switcherUnselectedClass: 'border-[#d2d2d7] bg-[#ffffff] text-[#424245] hover:border-[#86868b]',
    switcherCheckClass: 'bg-[#000000] text-[#ffffff]',
    pageShellClass: 'min-h-screen bg-[#f5f5f7] text-[#1d1d1f] transition-colors duration-300',
    pageBannerClass:
      'border-b border-[#d2d2d7] bg-[#ffffff] px-5 pt-10 pb-8 sm:px-8',
    tabStripClass: 'rounded-2xl border border-[#d2d2d7] bg-[#f5f5f7] p-1.5',
    tabFadeFromClass: 'from-[#f5f5f7]',
    tabPillActiveClass: 'bg-[#000000] shadow-xs',
    tabActiveTextClass: 'text-[#ffffff]',
    tabInactiveTextClass: 'text-[#515154] hover:text-[#000000]',
    panelClass:
      'border-[#d2d2d7] bg-[#ffffff] text-[#1d1d1f] shadow-[0_8px_30px_rgba(0,0,0,0.04)]',
    panelAltClass: 'border-[#e5e5ea] bg-[#f5f5f7] text-[#1d1d1f]',
    badgeClass: 'border-[#000000]/15 bg-[#f5f5f7] text-[#1d1d1f]',
    inputClass:
      'border-[#d2d2d7] bg-[#ffffff] text-[#1d1d1f] placeholder:text-[#86868b] focus:border-[#000000]',
    heroBackdropStyle:
      'bg-[radial-gradient(ellipse_75%_60%_at_50%_40%,rgba(0,0,0,0.045),transparent_72%)]',
    sectionDividerClass: 'border-[#d2d2d7]',
    surfacePrimaryClass: 'bg-[#ffffff] text-[#1d1d1f]',
    surfaceMutedClass: 'bg-[#f5f5f7] text-[#1d1d1f]',
    cardClass:
      'border-[#d2d2d7] bg-[#ffffff] text-[#1d1d1f] shadow-[0_6px_24px_rgba(0,0,0,0.04)]',
    cardAltClass: 'border-[#e5e5ea] bg-[#f5f5f7] text-[#1d1d1f]',
    headingClass: 'text-[#1d1d1f]',
    bodyTextClass: 'text-[#424245]',
    mutedTextClass: 'text-[#6e6e73]',
    accentTextClass: 'text-[#000000]',
    accentBorderClass: 'border-[#d2d2d7]',
    primaryCtaClass:
      'bg-[#000000] text-[#ffffff] font-semibold shadow-[0_8px_22px_rgba(0,0,0,0.14)] hover:bg-[#1d1d1f]',
    secondaryCtaClass:
      'border-[#d2d2d7] bg-[#ffffff] text-[#1d1d1f] hover:border-[#000000] hover:bg-[#f5f5f7]',
    footerClass: 'border-t border-[#d2d2d7] bg-[#f5f5f7] text-[#6e6e73]',
    newsStripClass:
      'border-b border-[#d2d2d7] bg-[#f5f5f7] text-[#1d1d1f]',
    arenaFrameClass: '',
  },
  chesscom: {
    id: 'chesscom',
    name: 'Chess.com Arena',
    tagline: 'Tournament board charcoal, sage green & ivory cream',
    isLight: false,
    swatches: ['#302e2b', '#81b64c', '#eeeed2'],
    metaThemeColor: '#302e2b',
    bodyBgHex: '#302e2b',
    bodyInkHex: '#ffffff',
    particleRgb: [129, 182, 76],
    particleCoreRgba: 'rgba(238, 238, 210, 0.94)',
    shellClass: 'min-h-screen bg-[#302e2b] text-[#ffffff] transition-colors duration-300',
    headerClass:
      'sticky top-0 z-[55] border-b border-white/10 bg-[#262522]/96 backdrop-blur-md shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition-colors duration-300',
    brandClass: 'text-[#81b64c] hover:text-[#a3d160]',
    navActiveClass: 'text-[#ffffff]',
    navInactiveClass: 'text-[#c3c2be] hover:text-[#ffffff]',
    navUnderlineClass:
      'bg-gradient-to-r from-[#81b64c] via-[#eeeed2] to-[#81b64c] shadow-[0_0_10px_rgba(129,182,76,0.7)]',
    headerHairlineClass:
      'bg-gradient-to-r from-[#5d8a32] via-[#81b64c] to-[#eeeed2]',
    soundBtnOffClass:
      'border-white/12 bg-[#302e2b] text-[#dad8d3] hover:border-[#81b64c]/60',
    soundBtnOnClass:
      'border-[#81b64c] bg-[#364428] text-[#d9f99d] shadow-[0_0_16px_rgba(129,182,76,0.28)]',
    userChipClass: 'border-[#81b64c]/35 bg-[#302e2b] text-[#eeeed2]',
    logoutBtnClass:
      'border-white/15 bg-[#302e2b] text-[#eeeed2] hover:border-[#81b64c] hover:bg-[#3c3a36]',
    loginBtnClass:
      'bg-[#81b64c] text-[#ffffff] font-bold shadow-[0_3px_0_#537a2e] hover:bg-[#95cc5e]',
    popoverClass:
      'border border-white/15 bg-[#262522]/98 text-[#ffffff] shadow-[0_24px_60px_rgba(0,0,0,0.75)]',
    mobileDrawerClass: 'border-t border-white/10 bg-[#262522]',
    mobileBarClass:
      'border-t border-white/10 bg-[#262522]/96 text-[#c3c2be]',
    dotActiveClass: 'bg-[#81b64c] shadow-[0_0_10px_rgba(129,182,76,0.85)]',
    dotAdminClass: 'bg-[#eeeed2] shadow-[0_0_10px_rgba(238,238,210,0.85)]',
    mobileNavActiveClass: 'border border-[#81b64c]/60 bg-[#364428] text-[#eeeed2]',
    mobileNavInactiveClass: 'text-[#c3c2be] hover:text-white',
    mobileDrawerActiveClass: 'border border-[#81b64c]/70 bg-[#364428] text-[#ffffff]',
    switcherSelectedClass: 'border-[#81b64c] bg-[#364428] text-white',
    switcherUnselectedClass: 'border-white/10 bg-[#1f1e1b] text-[#dad8d3] hover:border-[#81b64c]/55',
    switcherCheckClass: 'bg-[#81b64c] text-white',
    pageShellClass: 'min-h-screen bg-[#302e2b] text-[#ffffff] transition-colors duration-300',
    pageBannerClass:
      'border-b border-white/10 bg-gradient-to-b from-[#262522] via-[#2b2926] to-[#302e2b] px-5 pt-10 pb-8 sm:px-8',
    tabStripClass: 'rounded-2xl border border-white/10 bg-[#21201d] p-1.5 shadow-inner',
    tabFadeFromClass: 'from-[#21201d]',
    tabPillActiveClass: 'bg-[#81b64c] shadow-[0_3px_0_#537a2e]',
    tabActiveTextClass: 'text-white',
    tabInactiveTextClass: 'text-[#c3c2be] hover:text-white',
    panelClass: 'border-white/10 bg-[#262522] text-white shadow-[0_14px_38px_rgba(0,0,0,0.42)]',
    panelAltClass: 'border-white/10 bg-[#1f1e1b] text-white',
    badgeClass: 'border-[#81b64c]/45 bg-[#364428] text-[#eeeed2]',
    inputClass:
      'border-white/15 bg-[#1f1e1b] text-white placeholder:text-[#989690] focus:border-[#81b64c]',
    heroBackdropStyle:
      'bg-[radial-gradient(ellipse_75%_60%_at_50%_40%,rgba(129,182,76,0.16),transparent_72%)]',
    sectionDividerClass: 'border-white/10',
    surfacePrimaryClass: 'bg-[#302e2b] text-[#ffffff]',
    surfaceMutedClass: 'bg-[#262522] text-[#ffffff]',
    cardClass:
      'border-white/10 bg-[#262522] text-[#ffffff] shadow-[0_14px_34px_rgba(0,0,0,0.38)]',
    cardAltClass: 'border-white/10 bg-[#1f1e1b] text-[#ffffff]',
    headingClass: 'text-[#ffffff]',
    bodyTextClass: 'text-[#dad8d3]',
    mutedTextClass: 'text-[#a5a39d]',
    accentTextClass: 'text-[#a3d160]',
    accentBorderClass: 'border-[#81b64c]/45',
    primaryCtaClass:
      'bg-[#81b64c] text-[#ffffff] font-bold shadow-[0_4px_0_#537a2e,0_12px_28px_rgba(0,0,0,0.35)] hover:bg-[#95cc5e]',
    secondaryCtaClass:
      'border-white/15 bg-[#262522] text-[#eeeed2] hover:border-[#81b64c] hover:bg-[#383632]',
    footerClass: 'border-t border-white/10 bg-[#21201d] text-[#a5a39d]',
    newsStripClass:
      'border-b border-white/10 bg-gradient-to-r from-[#21201d] via-[#2b2a26] to-[#21201d] text-[#ffffff]',
    arenaFrameClass: '',
  },
};

export type TimeOfDayPhase = 'morning' | 'afternoon' | 'dusk' | 'midnight';

export interface TimeLightingProfile {
  phase: TimeOfDayPhase;
  label: string;
  subtitle: string;
  overlayGradientDark: string;
  overlayGradientLight: string;
  accentHex: string;
}

export function getTimeOfDayLighting(date: Date = new Date()): TimeLightingProfile {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) {
    return {
      phase: 'morning',
      label: 'Morning Dawn',
      subtitle: 'Warm amber sunrise glow',
      accentHex: '#f59e0b',
      overlayGradientDark:
        'radial-gradient(ellipse 85% 55% at 22% 8%, rgba(251, 191, 36, 0.14) 0%, transparent 64%), radial-gradient(ellipse 70% 50% at 85% 18%, rgba(244, 114, 182, 0.08) 0%, transparent 62%)',
      overlayGradientLight:
        'radial-gradient(ellipse 85% 55% at 20% 5%, rgba(245, 158, 11, 0.16) 0%, transparent 65%), radial-gradient(ellipse 75% 55% at 85% 15%, rgba(251, 146, 60, 0.1) 0%, transparent 62%)',
    };
  }
  if (hour >= 12 && hour < 17) {
    return {
      phase: 'afternoon',
      label: 'Afternoon Clarity',
      subtitle: 'Crisp sunlit arena spotlight',
      accentHex: '#38bdf8',
      overlayGradientDark:
        'radial-gradient(ellipse 85% 55% at 50% 0%, rgba(56, 189, 248, 0.11) 0%, transparent 65%), radial-gradient(ellipse 75% 55% at 80% 75%, rgba(212, 175, 55, 0.08) 0%, transparent 65%)',
      overlayGradientLight:
        'radial-gradient(ellipse 85% 55% at 50% 0%, rgba(56, 189, 248, 0.11) 0%, transparent 65%), radial-gradient(ellipse 70% 50% at 15% 80%, rgba(212, 175, 55, 0.11) 0%, transparent 65%)',
    };
  }
  if (hour >= 17 && hour < 21) {
    return {
      phase: 'dusk',
      label: 'Golden Dusk',
      subtitle: 'Rich copper sunset wash',
      accentHex: '#fb7185',
      overlayGradientDark:
        'radial-gradient(ellipse 85% 55% at 78% 10%, rgba(251, 113, 133, 0.14) 0%, transparent 64%), radial-gradient(ellipse 75% 55% at 18% 82%, rgba(217, 119, 6, 0.13) 0%, transparent 65%)',
      overlayGradientLight:
        'radial-gradient(ellipse 85% 55% at 78% 10%, rgba(244, 63, 94, 0.11) 0%, transparent 64%), radial-gradient(ellipse 75% 55% at 22% 85%, rgba(217, 119, 6, 0.14) 0%, transparent 65%)',
    };
  }
  return {
    phase: 'midnight',
    label: 'Midnight Velvet',
    subtitle: 'Deep nocturnal indigo aura',
    accentHex: '#818cf8',
    overlayGradientDark:
      'radial-gradient(ellipse 80% 55% at 50% 6%, rgba(99, 102, 241, 0.14) 0%, transparent 65%), radial-gradient(ellipse 70% 55% at 80% 85%, rgba(168, 85, 247, 0.1) 0%, transparent 65%)',
    overlayGradientLight:
      'radial-gradient(ellipse 80% 55% at 50% 6%, rgba(99, 102, 241, 0.09) 0%, transparent 65%), radial-gradient(ellipse 75% 55% at 82% 85%, rgba(154, 107, 22, 0.12) 0%, transparent 65%)',
  };
}

export interface ClubThemeContextValue {
  themeId: ClubThemeId;
  theme: ClubThemeTokens;
  setThemeId: (id: ClubThemeId) => void;
  autoLightingEnabled: boolean;
  setAutoLightingEnabled: (enabled: boolean) => void;
  timeLighting: TimeLightingProfile;
}

export const ClubThemeContext = createContext<ClubThemeContextValue>({
  themeId: 'obsidian',
  theme: CLUB_THEMES.obsidian,
  setThemeId: () => {},
  autoLightingEnabled: true,
  setAutoLightingEnabled: () => {},
  timeLighting: getTimeOfDayLighting(),
});

export function useClubTheme(): ClubThemeContextValue {
  return useContext(ClubThemeContext);
}
