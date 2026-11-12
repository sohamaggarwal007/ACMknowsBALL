'use client';

import React, { useState, useEffect } from 'react';
import Loading from './components/loading';
import { Rajdhani } from 'next/font/google';

const gamingFont = Rajdhani({
  subsets: ['latin'],
  weight: ['600', '700'],
});

// =========================================================================
// POKÉMON CHAMPION LEAGUE - MAIN MENU DASHBOARD
// Ultra-High Fidelity Single-File Next.js (TSX) Component
// =========================================================================

export default function PokemonChampionDashboard() {
  // Live dynamic timers
  const [draftSeconds, setDraftSeconds] = useState(18 * 3600 + 59 * 60 + 31);
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [pokeCoins, setPokeCoins] = useState(2478);
  const [rainbowGems, setRainbowGems] = useState(328);

  const [isLoading, setIsLoading] = useState(true);

  // 10-SECOND AUTOMATIC TIMER: Switches from loading screen to dashboard automatically after 10 seconds
  useEffect(() => {
    const loadTimer = setTimeout(() => {
      setIsLoading(false);
    }, 10000); // 10,000 ms = 10 seconds

    return () => clearTimeout(loadTimer);
  }, []);

  // Countdown timer effect
  useEffect(() => {
    if (isLoading) return;
    const timer = setInterval(() => {
      setDraftSeconds((prev) => (prev > 0 ? prev - 1 : 18 * 3600 + 59 * 60 + 31));
    }, 1000);
    return () => clearInterval(timer);
  }, [isLoading]);

  const formatTimer = (totalSec: number) => {
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${h.toString().padStart(2, '0')}H ${m.toString().padStart(2, '0')}M ${s.toString().padStart(2, '0')}S`;
  };

  // 1. SHOWS THE LOADING SCREEN FIRST (with 10s auto-timer or click to enter)
  if (isLoading) {
    return <Loading onEnterGame={() => setIsLoading(false)} />;
  }

  return (
    <div className={`relative min-h-screen w-full bg-[#030617] text-white ${gamingFont.className} select-none flex items-center justify-center p-0 sm:p-2 md:p-3 overflow-x-hidden`}>
      {/* 
        Main Gaming Container: 
        Proportioned for wide gaming landscape displays (16:9 / 19.5:9), 
        fully responsive with high-gloss gradients, bevels, and glowing neon trims.
      */}
      <div className="relative w-full max-w-[1380px] aspect-[16/8.4] min-h-[680px] bg-gradient-to-b from-[#0a1845] via-[#061133] to-[#02081a] rounded-none sm:rounded-xl border-0 sm:border-2 border-[#1e3c80]/80 shadow-[0_0_60px_rgba(37,99,235,0.3)] flex flex-col justify-between overflow-hidden p-2 sm:p-3 md:p-3.5">
        
        {/* ================================================================= */}
        {/* BACKGROUND AMBIENCE: Futuristic battle arena arcs & Pokéball glow  */}
        {/* ================================================================= */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {/* Ambient elemental glows */}
          <div className="absolute -top-32 left-1/4 w-[600px] h-[600px] bg-sky-500/15 rounded-full blur-[100px]" />
          <div className="absolute top-1/2 -right-40 w-[600px] h-[600px] bg-red-600/15 rounded-full blur-[110px]" />
          <div className="absolute -bottom-32 left-10 w-[400px] h-[400px] bg-amber-500/10 rounded-full blur-[90px]" />

          {/* Concentric velocity trails and Pokéball stadium rings */}
          <svg className="absolute inset-0 w-full h-full opacity-30" viewBox="0 0 1380 720" fill="none">
            <circle cx="120" cy="360" r="380" stroke="#38bdf8" strokeWidth="1" strokeDasharray="4 8" />
            <circle cx="120" cy="360" r="490" stroke="#60a5fa" strokeWidth="1.2" />
            <circle cx="120" cy="360" r="600" stroke="#3b82f6" strokeWidth="0.8" />
            
            <circle cx="1260" cy="360" r="320" stroke="#f43f5e" strokeWidth="1" strokeDasharray="6 6" />
            <circle cx="1260" cy="360" r="460" stroke="#fbbf24" strokeWidth="1.2" />

            <path d="M -50 480 Q 420 440 780 620 T 1420 660" stroke="#38bdf8" strokeWidth="1.2" opacity="0.6" />
            <path d="M -50 140 Q 550 80 1420 290" stroke="#60a5fa" strokeWidth="1" opacity="0.4" />
          </svg>

          {/* Faint holographic Pokéball watermark */}
          <div className="absolute top-20 left-6 w-80 h-80 rounded-full border border-sky-400/10 flex items-center justify-center opacity-15">
            <div className="w-full h-0.5 bg-sky-400/20" />
            <div className="absolute w-24 h-24 rounded-full border-2 border-sky-400/30 flex items-center justify-center bg-[#071330]/40">
              <div className="w-10 h-10 rounded-full border border-sky-400/50" />
            </div>
          </div>
        </div>

        {/* ================================================================= */}
        {/* TOP NAVBAR: Trainer Tools, Free PokéCoins, Events & Trainer ID    */}
        {/* ================================================================= */}
        <header className="relative z-10 flex items-center justify-between gap-1.5 pb-1 border-b border-sky-800/40">
          
          {/* Left Controls & Event Banners */}
          <div className="flex items-center gap-1 sm:gap-1.5">
            
            {/* Share / Battle Code Button */}
            <button 
              onClick={() => setActiveModal('Share Battle Code')}
              className="w-7 h-7 sm:w-8 sm:h-8 bg-gradient-to-b from-[#1d63c4] to-[#0e3b7d] border border-[#3b82f6] rounded flex items-center justify-center shadow hover:brightness-110 active:scale-95 transition"
              title="Share Trainer Code"
            >
              <svg className="w-3.5 h-3.5 text-white" fill="currentColor" viewBox="0 0 24 24">
                <circle cx="18" cy="5" r="3" />
                <circle cx="6" cy="12" r="3" />
                <circle cx="18" cy="19" r="3" />
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" stroke="white" strokeWidth="2.2" />
                <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" stroke="white" strokeWidth="2.2" />
              </svg>
            </button>

            {/* Settings Button */}
            <button 
              onClick={() => setActiveModal('Trainer Settings')}
              className="w-7 h-7 sm:w-8 sm:h-8 bg-gradient-to-b from-[#1d63c4] to-[#0e3b7d] border border-[#3b82f6] rounded flex items-center justify-center shadow hover:brightness-110 active:scale-95 transition"
              title="Settings"
            >
              <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </button>

            {/* Pokédex Info Button */}
            <button 
              onClick={() => setActiveModal('Pokédex Guide')}
              className="w-7 h-7 sm:w-8 sm:h-8 bg-gradient-to-b from-[#1d63c4] to-[#0e3b7d] border border-[#3b82f6] rounded flex items-center justify-center shadow hover:brightness-110 active:scale-95 transition"
              title="Pokédex Guide"
            >
              <div className="w-4 h-4 rounded-full border border-white flex items-center justify-center text-[10px] font-serif font-black italic">
                i
              </div>
            </button>

            {/* FREE POKÉCOINS Button (Green Gaming Capsule) */}
            <button 
              onClick={() => setPokeCoins((c) => c + 30)}
              className="h-7 sm:h-8 px-2 bg-gradient-to-b from-[#10b981] via-[#059669] to-[#047857] border border-[#34d399] rounded flex items-center gap-1.5 shadow-[0_2px_8px_rgba(16,185,129,0.35)] hover:brightness-110 active:scale-95 transition"
            >
              <div className="relative">
                {/* Mini Pokéball Icon */}
                <div className="w-4 h-4 rounded-full bg-red-600 border border-white flex flex-col items-center justify-center overflow-hidden">
                  <div className="w-full h-1.5 bg-red-600" />
                  <div className="w-full h-0.5 bg-black" />
                  <div className="w-full h-1.5 bg-white" />
                  <div className="absolute w-1.5 h-1.5 rounded-full bg-white border border-black" />
                </div>
                <span className="absolute -top-1 -right-1 w-1.5 h-1.5 bg-yellow-300 rounded-full animate-ping" />
              </div>
              <div className="flex flex-col text-left leading-none">
                <span className="text-[8px] font-black text-emerald-100 uppercase tracking-tighter">FREE</span>
                <span className="text-[10px] font-black text-yellow-300 uppercase tracking-tight">COINS</span>
              </div>
            </button>

            {/* Event 1: Red Championship Event (Indigo Plateau) */}
            <div className="h-7 sm:h-8 px-2 bg-gradient-to-r from-[#881337] via-[#dc2626] to-[#b91c1c] border border-red-400/80 rounded flex items-center gap-1.5 shadow">
              <div className="w-4 h-4 bg-black/40 rounded flex items-center justify-center text-[10px]">
                🏆
              </div>
              <div className="flex flex-col leading-none">
                <span className="text-[7px] font-black text-red-200 uppercase tracking-tight">INDIGO PLATEAU</span>
                <span className="text-[9px] font-black text-white tracking-tight">19d 18h 59m</span>
              </div>
              {/* BP Badge */}
              <div className="flex items-center gap-0.5 bg-black/50 px-1 py-0.2 rounded border border-rose-500/60 ml-0.5">
                <span className="w-3 h-3 rounded-full bg-rose-600 text-[7px] font-black flex items-center justify-center text-white">BP</span>
                <span className="text-[9px] font-extrabold text-cyan-300">49,213</span>
              </div>
            </div>

            {/* Event 2: Blue Raid Event (Tera Raid) */}
            <div className="hidden md:flex h-7 sm:h-8 px-2 bg-gradient-to-r from-[#172554] via-[#1e40af] to-[#2563eb] border border-blue-400/80 rounded items-center gap-1.5 shadow">
              <div className="flex flex-col leading-none">
                <div className="flex items-center gap-0.5">
                  <span className="text-[7px] font-black text-sky-200 uppercase bg-blue-950 px-1 rounded">TERA RAID</span>
                  <span className="text-[7px] font-bold text-sky-300">MEWTWO</span>
                </div>
                <span className="text-[9px] font-black text-white tracking-tight">3d 18h 59m</span>
              </div>
              {/* SP / Stardust badge */}
              <div className="flex items-center gap-0.5 bg-black/50 px-1 py-0.2 rounded border border-emerald-500/60 ml-0.5">
                <span className="w-3 h-3 rounded-full bg-emerald-500 text-[7px] font-black flex items-center justify-center text-black">SP</span>
                <span className="text-[9px] font-extrabold text-emerald-300">350</span>
              </div>
            </div>

          </div>

          {/* Right Currencies & Trainer ID */}
          <div className="flex items-center gap-1 sm:gap-1.5">
            
            {/* Rainbow Gems Capsule */}
            <div className="h-7 sm:h-8 px-2 bg-gradient-to-b from-[#0e4875] to-[#07243e] border border-cyan-400 rounded flex items-center gap-1.5 shadow-inner">
              <svg className="w-3.5 h-3.5 text-cyan-300 drop-shadow-[0_0_6px_rgba(6,182,212,0.9)]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2L2 9l10 13 10-13-10-7zm0 2.5l7 5-7 9.5-7-9.5 7-5z" />
              </svg>
              <span className="text-xs font-black text-white tracking-wide">{rainbowGems.toLocaleString()}</span>
            </div>

            {/* PokéCoins Capsule */}
            <div className="h-7 sm:h-8 pl-1 pr-2 bg-gradient-to-b from-[#facc15] via-[#eab308] to-[#ca8a04] border border-yellow-200 rounded flex items-center gap-1.5 shadow">
              <div className="w-5 h-5 rounded bg-zinc-950 border border-yellow-300 flex items-center justify-center shadow-inner">
                {/* Gold PokéCoin Symbol */}
                <div className="w-3.5 h-3.5 rounded-full border border-yellow-400 flex items-center justify-center text-[8px] font-black text-yellow-300">
                  ₽
                </div>
              </div>
              <span className="text-xs font-black text-zinc-950 tracking-tight">{pokeCoins.toLocaleString()}</span>
            </div>

            {/* Trainer Profile Card */}
            <div className="flex items-center gap-1.5 pl-1.5 pr-2 py-0.5 bg-gradient-to-r from-blue-950/90 to-slate-900/90 border border-sky-600/60 rounded-md">
              {/* Master Ball Level 32 Badge */}
              <div className="relative w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-purple-900 border-2 border-emerald-400 flex items-center justify-center shadow-[0_0_8px_rgba(52,211,153,0.8)]">
                <span className="text-[9px] font-black text-emerald-300">32</span>
                <span className="absolute -top-1 -right-0.5 text-[7px] text-yellow-300">★</span>
              </div>

              {/* Trainer Handle & 5 Gym Badges / Stars */}
              <div className="flex flex-col leading-none text-left">
                <span className="text-[10px] sm:text-[11px] font-black text-white tracking-wide uppercase">[CHAMP] ASH</span>
                <div className="flex items-center justify-between gap-1 mt-0.5">
                  <span className="text-[8px] font-bold text-sky-300 uppercase">PALLET TOWN</span>
                  <div className="flex text-[8px] text-yellow-400">
                    ★★★★★
                  </div>
                </div>
              </div>
            </div>

          </div>

        </header>

        {/* ================================================================= */}
        {/* ROW 1: GYM CHALLENGE (Wide), GYM SHOWDOWN, BATTLE FACTORY DRAFT   */}
        {/* ================================================================= */}
        <div className="relative z-10 grid grid-cols-12 gap-2 my-0.5 sm:my-1">
          
          {/* 1. GYM CHALLENGE CARD (Span 6) */}
          <div 
            onClick={() => setActiveModal('Gym Challenge')}
            className="col-span-12 md:col-span-6 group cursor-pointer relative bg-gradient-to-b from-[#193a73] via-[#0d2552] to-[#08183a] rounded-lg border border-sky-500/50 shadow-md hover:border-sky-300 hover:shadow-[0_0_15px_rgba(56,189,248,0.3)] transition-all overflow-hidden flex flex-col justify-between"
          >
            {/* Header: Red Banner */}
            <div className="flex items-center justify-between px-3 py-1 bg-gradient-to-r from-[#dc2626] via-[#ef4444] to-[#b91c1c] text-white shadow">
              <span className="text-xs sm:text-sm font-black italic tracking-wider uppercase">GYM CHALLENGE</span>
              <span className="text-red-200 font-black text-xs tracking-tighter">&gt;&gt;</span>
            </div>

            {/* Content */}
            <div className="p-2 sm:p-2.5 flex items-center justify-between gap-2">
              
              {/* Indigo League Trophy Shield */}
              <div className="relative w-14 h-16 sm:w-16 sm:h-20 flex items-center justify-center">
                <svg className="w-full h-full drop-shadow-[0_4px_10px_rgba(2,132,199,0.5)]" viewBox="0 0 100 120" fill="none">
                  <path d="M50 5 L90 20 L85 85 L50 115 L15 85 L10 20 Z" fill="url(#indigoShield)" stroke="#38bdf8" strokeWidth="4" />
                  {/* Top Pokéball on Crest */}
                  <circle cx="50" cy="22" r="14" fill="#dc2626" stroke="#ffffff" strokeWidth="2.5" />
                  <path d="M36 22 L64 22" stroke="#0f172a" strokeWidth="3" />
                  <circle cx="50" cy="22" r="4" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
                  <defs>
                    <linearGradient id="indigoShield" x1="0" y1="0" x2="100" y2="120">
                      <stop offset="0%" stopColor="#0284c7" />
                      <stop offset="50%" stopColor="#0a1d40" />
                      <stop offset="100%" stopColor="#0369a1" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center pt-5 leading-none">
                  <span className="text-[12px] sm:text-[14px] font-black text-white italic tracking-tighter">INDIGO</span>
                  <span className="text-[8px] font-bold text-sky-300 uppercase">CUP</span>
                </div>
              </div>

              {/* Center: Team Name & 5 Gold Stars */}
              <div className="flex flex-col items-center text-center">
                <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-white tracking-widest drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                  KANTO ELITE
                </h2>
                <div className="flex items-center gap-0.5 text-base sm:text-lg text-yellow-400 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] mt-0.5">
                  ★ ★ ★ ★ ★
                </div>
              </div>

              {/* Right: Badges & Elite Four Progression */}
              <div className="flex flex-col gap-1 text-right">
                <div className="flex items-center justify-end gap-1.5">
                  <span className="text-[10px] sm:text-[11px] font-black text-white tracking-tight">1st · BADGE 7 OF 8</span>
                  <div className="w-4 h-4 rounded bg-emerald-600 border border-emerald-300 flex items-center justify-center text-[8px]">🍃</div>
                </div>
                <div className="flex items-center justify-end gap-1.5">
                  <span className="text-[9px] sm:text-[10px] font-bold text-amber-200">ELITE FOUR FINALS</span>
                  <div className="w-4 h-4 rounded bg-amber-800 border border-amber-400 flex items-center justify-center text-[8px]">🏆</div>
                </div>
                <div className="flex items-center justify-end gap-1.5">
                  <span className="text-[9px] sm:text-[10px] font-bold text-sky-300">VICTORY ROAD</span>
                  <div className="w-4 h-4 rounded bg-sky-800 border border-sky-400 flex items-center justify-center text-[8px]">⚡</div>
                </div>
              </div>

            </div>

            {/* Footer Strip */}
            <div className="bg-[#051126]/90 border-t border-sky-900/40 px-3 py-0.5 text-center">
              <span className="text-[9px] sm:text-[10px] font-extrabold text-sky-200/80 uppercase tracking-wider">
                YOUR JOURNEY TO BECOME THE GREATEST POKÉMON MASTER
              </span>
            </div>
          </div>

          {/* 2. GYM SCENARIO CARD (Span 3) */}
          <div 
            onClick={() => setActiveModal('Rival Gym Scenario')}
            className="col-span-6 md:col-span-3 group cursor-pointer relative bg-gradient-to-b from-[#0e3f77] via-[#092953] to-[#051939] rounded-lg border border-sky-400/50 shadow-md hover:border-sky-300 transition-all overflow-hidden flex flex-col justify-between"
          >
            {/* Header: Cyan Banner */}
            <div className="flex items-center justify-between px-3 py-1 bg-gradient-to-r from-[#0284c7] via-[#0ea5e9] to-[#38bdf8] text-white shadow">
              <span className="text-xs sm:text-sm font-black italic tracking-wider uppercase">RIVAL SHOWDOWN</span>
              <span className="text-sky-100 font-black text-xs">&gt;&gt;</span>
            </div>

            {/* Versus Gym Crests */}
            <div className="p-2 sm:p-2.5 flex items-center justify-around">
              {/* Cerulean Gym (Water) */}
              <div className="flex flex-col items-center">
                <div className="w-12 h-14 sm:w-14 sm:h-16 rounded bg-gradient-to-b from-[#0284c7] to-[#1e3a8a] border-2 border-sky-300 flex flex-col items-center justify-center shadow p-1">
                  <div className="w-5 h-5 rounded-full border border-cyan-200 flex items-center justify-center text-[10px]">
                    💧
                  </div>
                  <span className="text-[8px] font-black text-white mt-1 uppercase tracking-tighter">CERULEAN</span>
                </div>
              </div>

              {/* Bold Glowing V */}
              <span className="text-xl sm:text-2xl font-black italic text-white/95 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                V
              </span>

              {/* Cinnabar Gym (Fire) */}
              <div className="flex flex-col items-center">
                <div className="w-12 h-14 sm:w-14 sm:h-16 rounded bg-gradient-to-b from-[#ea580c] to-[#991b1b] border-2 border-amber-300 flex flex-col items-center justify-center shadow p-1">
                  <div className="w-5 h-5 rounded-full border border-amber-200 flex items-center justify-center text-[10px]">
                    🔥
                  </div>
                  <span className="text-[8px] font-black text-white mt-1 uppercase tracking-tighter">CINNABAR</span>
                </div>
              </div>
            </div>

            {/* Footer Strip */}
            <div className="bg-[#031d42]/90 border-t border-sky-800/40 px-2 py-0.5 text-center">
              <span className="text-[9px] sm:text-[10px] font-black text-sky-300 uppercase tracking-wider">
                REAL-TIME GYM BATTLE SCENARIO
              </span>
            </div>
          </div>

          {/* 3. BATTLE FACTORY POKÉ DRAFT (Span 3) */}
          <div 
            onClick={() => setActiveModal('Battle Factory Draft')}
            className="col-span-6 md:col-span-3 group cursor-pointer relative bg-gradient-to-b from-[#24212a] via-[#15131b] to-[#0a0a0f] rounded-lg border border-orange-500/50 shadow-md hover:border-orange-400 transition-all overflow-hidden flex flex-col justify-between"
          >
            {/* Header: Orange Banner */}
            <div className="flex items-center justify-between px-3 py-1 bg-gradient-to-r from-[#ea580c] via-[#f97316] to-[#fb923c] text-white shadow">
              <span className="text-xs sm:text-sm font-black italic tracking-wider uppercase">POKÉ DRAFT</span>
              <span className="text-orange-100 font-black text-xs">&gt;&gt;</span>
            </div>

            {/* Body */}
            <div className="p-2 sm:p-2.5 flex items-center justify-between gap-1.5">
              
              {/* Draft Logo */}
              <div className="flex flex-col items-center">
                <div className="w-11 h-12 rounded bg-gradient-to-b from-orange-600 to-zinc-900 border border-orange-400 flex flex-col items-center justify-center shadow p-0.5">
                  <span className="text-[7px] text-yellow-300">★ ★</span>
                  <span className="text-[10px] font-black text-white italic tracking-tight">DRAFT</span>
                  <span className="text-[7px] font-bold text-orange-300">FACTORY</span>
                </div>
                <span className="text-[7px] font-extrabold text-zinc-300 uppercase mt-1">MASTER CUP</span>
              </div>

              {/* Medals & Rewards */}
              <div className="flex flex-col gap-1 text-[9px] sm:text-[10px] font-bold">
                {/* 1st */}
                <div className="flex items-center gap-1.5 justify-end">
                  <span className="w-4 h-4 rounded-full bg-yellow-500 text-black font-black text-[8px] flex items-center justify-center shadow">1ST</span>
                  <span className="text-cyan-300 font-black">55 💎</span>
                  <div className="flex items-center gap-0.5 bg-rose-950 px-1 rounded border border-rose-500/40">
                    <span className="text-[7px] text-rose-300 font-black">BP</span>
                    <span className="text-[9px] text-white">450</span>
                  </div>
                </div>
                {/* 2nd */}
                <div className="flex items-center gap-1.5 justify-end">
                  <span className="w-4 h-4 rounded-full bg-slate-300 text-black font-black text-[8px] flex items-center justify-center shadow">2ND</span>
                  <span className="text-cyan-300 font-black">15 💎</span>
                  <div className="flex items-center gap-0.5 bg-rose-950 px-1 rounded border border-rose-500/40">
                    <span className="text-[7px] text-rose-300 font-black">BP</span>
                    <span className="text-[9px] text-white">225</span>
                  </div>
                </div>
                {/* 3rd */}
                <div className="flex items-center gap-1.5 justify-end">
                  <span className="w-4 h-4 rounded-full bg-amber-700 text-white font-black text-[8px] flex items-center justify-center shadow">3RD</span>
                  <span className="text-cyan-300 font-black">5 💎</span>
                  <div className="flex items-center gap-0.5 bg-rose-950 px-1 rounded border border-rose-500/40">
                    <span className="text-[7px] text-rose-300 font-black">BP</span>
                    <span className="text-[9px] text-white">100</span>
                  </div>
                </div>
              </div>

            </div>

            {/* Footer with Live Countdown */}
            <div className="bg-[#09090f]/90 border-t border-zinc-800 px-2 py-0.5 flex items-center justify-center gap-1 text-zinc-300">
              <span className="text-[10px]">🕒</span>
              <span className="text-[9px] sm:text-[10px] font-black tracking-wider text-orange-200">
                {formatTimer(draftSeconds)}
              </span>
            </div>
          </div>

        </div>

        {/* ================================================================= */}
        {/* ROW 2: POKÉMON LIVE ARENA, TRAINER CLUB, TOP EX PICKS              */}
        {/* ================================================================= */}
        <div className="relative z-10 grid grid-cols-12 gap-2 my-0.5 sm:my-1">
          
          {/* 4. POKÉMON LIVE ARENA CARD (Span 6) */}
          <div 
            onClick={() => setActiveModal('Pokémon Live Arena')}
            className="col-span-12 md:col-span-6 group cursor-pointer relative bg-gradient-to-b from-[#123e78] via-[#092550] to-[#051633] rounded-lg border border-cyan-500/50 shadow-md hover:border-cyan-300 transition-all overflow-hidden flex flex-col justify-between"
          >
            {/* Header: Cyan/Blue Banner */}
            <div className="flex items-center justify-between px-3 py-1 bg-gradient-to-r from-[#0284c7] via-[#06b6d4] to-[#38bdf8] text-white shadow">
              <span className="text-xs sm:text-sm font-black italic tracking-wider uppercase">POKÉMON LIVE ARENA</span>
              <span className="text-cyan-100 font-black text-xs">&gt;&gt;</span>
            </div>

            {/* Body */}
            <div className="p-2 sm:p-2.5 flex items-center justify-between gap-2">
              
              {/* PKMN LIVE Slanted Logo with Pokéball */}
              <div className="flex items-center gap-1.5">
                <div className="transform -skew-x-12 bg-gradient-to-r from-red-500 via-sky-500 to-blue-600 px-2 py-1 rounded shadow border border-white/40 flex items-center gap-1">
                  <span className="text-xs sm:text-sm font-black italic text-white tracking-tighter">PKMN</span>
                  <div className="bg-black text-yellow-300 font-black text-[9px] px-1 rounded uppercase">
                    LIVE
                  </div>
                  {/* Mini Pokéball */}
                  <div className="w-3.5 h-3.5 rounded-full bg-red-600 border border-white relative overflow-hidden">
                    <div className="w-full h-1.5 bg-red-600" />
                    <div className="w-full h-0.5 bg-black" />
                    <div className="w-full h-1.5 bg-white" />
                  </div>
                </div>
              </div>

              {/* Master Tier Shield (Tier 15) */}
              <div className="relative w-10 h-12 sm:w-11 sm:h-13 bg-gradient-to-b from-purple-700 to-indigo-900 rounded border-2 border-purple-300 flex flex-col items-center justify-center shadow-lg">
                <span className="text-sm sm:text-base font-black text-white drop-shadow">15</span>
                <span className="text-[6px] font-bold text-purple-200 uppercase">TIER</span>
              </div>

              {/* Battle Progress Slots & Wins */}
              <div className="flex flex-col items-end">
                <span className="text-[10px] sm:text-[11px] font-black text-white tracking-wide">8 BATTLES LEFT</span>
                
                {/* 5 slot blocks */}
                <div className="flex gap-1 my-1">
                  {[1, 2, 3, 4, 5].map((slot) => (
                    <div 
                      key={slot} 
                      className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded border ${
                        slot <= 3 
                          ? 'bg-emerald-500/80 border-emerald-300 shadow-[0_0_5px_rgba(16,185,129,0.8)]' 
                          : 'bg-slate-800/80 border-slate-600'
                      }`} 
                    />
                  ))}
                </div>

                <span className="text-[9px] font-extrabold text-sky-300 tracking-tight">MASTER BALL TIER IN 4 WINS</span>
              </div>

            </div>

            {/* XP Sub-bar */}
            <div className="px-3 py-0.5 bg-[#061734] border-t border-sky-900/40 flex items-center justify-between text-[10px]">
              <div className="flex items-center gap-1">
                <span className="bg-blue-600 px-1 rounded text-[8px] font-black text-white">RANKED</span>
                <span className="text-cyan-300 font-bold">XP 40,426</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="bg-purple-800 px-1 rounded text-[8px] font-black text-white">SEASON</span>
                <span className="text-cyan-300 font-bold">BP 4,824</span>
              </div>
            </div>

            {/* Footer */}
            <div className="bg-[#030e23] px-3 py-0.5 text-center border-t border-sky-950">
              <span className="text-[8px] sm:text-[9px] font-bold text-sky-200/70 uppercase tracking-wider">
                BATTLE AGAINST THE GREATEST POKÉMON TRAINERS IN THE WORLD
              </span>
            </div>
          </div>

          {/* 5. TRAINER CLUB PASS CARD (Span 3) */}
          <div 
            onClick={() => setActiveModal('Trainer Club Pass')}
            className="col-span-6 md:col-span-3 group cursor-pointer relative bg-gradient-to-b from-[#fef08a] via-[#fde047] to-[#eab308] rounded-lg border border-yellow-200 shadow-md hover:brightness-105 transition-all overflow-hidden flex flex-col justify-between text-zinc-900"
          >
            {/* Header: Gold Banner */}
            <div className="flex items-center justify-between px-3 py-1 bg-gradient-to-r from-[#fef9c3] to-[#fde047] border-b border-yellow-300">
              <span className="text-xs sm:text-sm font-black italic tracking-wider uppercase text-amber-950">TRAINER CLUB</span>
              <span className="text-amber-900 font-black text-xs">&gt;&gt;</span>
            </div>

            {/* Body */}
            <div className="p-2 sm:p-2.5 flex items-center justify-between gap-1">
              
              {/* Daily Perks */}
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-1 text-[11px] font-black text-amber-950">
                  <span>500</span>
                  <span>🪙</span>
                </div>
                <div className="flex items-center gap-1 text-[11px] font-black text-cyan-800">
                  <span>100</span>
                  <span>💎</span>
                </div>
                {/* 10 Club Days */}
                <div className="bg-amber-600 text-white rounded px-1.5 py-0.5 leading-none shadow">
                  <div className="text-[12px] font-black">10</div>
                  <div className="text-[7px] font-extrabold uppercase">PASS DAYS</div>
                </div>
              </div>

              {/* VIP Silph Co. Pass */}
              <div className="relative w-16 h-20 bg-gradient-to-b from-yellow-100 to-amber-200 rounded-lg border-2 border-amber-400 p-1 flex flex-col items-center justify-between shadow">
                <span className="text-[6px] font-black text-amber-900 uppercase">SILPH VIP</span>
                {/* Pikachu Silhouette / Lightning */}
                <div className="text-lg">⚡🐭</div>
                <div className="w-full bg-amber-600 text-white text-[7px] font-black text-center rounded py-0.2 tracking-tighter">
                  ELITE TRAINER
                </div>
              </div>

            </div>

            {/* Footer Button */}
            <div className="bg-gradient-to-r from-amber-500 to-yellow-600 px-2 py-0.5 text-center border-t border-amber-300">
              <span className="text-[9px] sm:text-[10px] font-black text-white uppercase tracking-tight">
                BECOME AN ELITE TRAINER PASS MEMBER
              </span>
            </div>
          </div>

          {/* 6. TOP EX PICKS CARD (Span 3) */}
          <div 
            onClick={() => setActiveModal('Top EX Summon Picks')}
            className="col-span-6 md:col-span-3 group cursor-pointer relative bg-gradient-to-b from-[#0284c7] via-[#0369a1] to-[#075985] rounded-lg border border-sky-300/60 shadow-md hover:border-sky-200 transition-all overflow-hidden flex flex-col justify-between"
          >
            {/* Header: Cyan Banner */}
            <div className="flex items-center justify-between px-3 py-1 bg-gradient-to-r from-[#06b6d4] via-[#0ea5e9] to-[#38bdf8] text-white shadow">
              <span className="text-xs sm:text-sm font-black italic tracking-wider uppercase">TOP EX PICKS</span>
              <span className="text-sky-100 font-black text-xs">&gt;&gt;</span>
            </div>

            {/* Body: 4 Fanned Pokémon Cards */}
            <div className="relative p-2 h-20 flex items-center justify-center overflow-hidden">
              
              {/* Card 4 (Greninja EX - Water) */}
              <div className="absolute right-2 w-12 h-16 bg-gradient-to-b from-blue-400 to-blue-700 rounded border border-white/60 p-0.5 shadow flex flex-col justify-between scale-90 translate-x-2">
                <span className="text-[6px] font-black text-white">HP 310</span>
                <span className="text-sm self-center">🐸💧</span>
                <span className="text-[6px] font-extrabold text-white text-center">GRENINJA</span>
              </div>

              {/* Card 3 (Mewtwo EX - Psychic) */}
              <div className="absolute right-6 w-12 h-16 bg-gradient-to-b from-purple-500 to-indigo-800 rounded border border-white/60 p-0.5 shadow flex flex-col justify-between scale-95 translate-x-1">
                <span className="text-[6px] font-black text-white">HP 320</span>
                <span className="text-sm self-center">🔮👽</span>
                <span className="text-[6px] font-extrabold text-white text-center">MEWTWO</span>
              </div>

              {/* Card 2 (Pikachu EX - Electric) */}
              <div className="absolute left-6 w-12 h-16 bg-gradient-to-b from-yellow-300 to-amber-500 rounded border border-white/60 p-0.5 shadow flex flex-col justify-between scale-95 -translate-x-1">
                <span className="text-[6px] font-black text-black">HP 200</span>
                <span className="text-sm self-center">⚡🐭</span>
                <span className="text-[6px] font-extrabold text-black text-center">PIKACHU</span>
              </div>

              {/* Card 1 Front (Charizard EX - Fire - 98) */}
              <div className="relative z-10 w-13 h-17 sm:w-14 sm:h-18 bg-gradient-to-b from-orange-500 via-red-500 to-red-700 rounded-md border-2 border-yellow-300 p-1 shadow-xl flex flex-col justify-between">
                <div className="w-5 h-5 rounded-full bg-emerald-500 border border-white flex items-center justify-center shadow">
                  <span className="text-[8px] font-black text-white">98</span>
                </div>
                <div className="text-center leading-none">
                  <span className="text-sm">🐲🔥</span>
                </div>
                <div className="text-center leading-none">
                  <div className="text-[7.5px] font-black text-white tracking-tight">CHARIZARD</div>
                  <div className="text-[6px] font-bold text-yellow-200">STAGE 2</div>
                </div>
              </div>

            </div>

            {/* Footer with Timer */}
            <div className="bg-[#032a52]/90 border-t border-sky-400/40 px-2 py-0.5 flex items-center justify-center gap-1 text-sky-200">
              <span className="text-[10px]">🕒</span>
              <span className="text-[9px] sm:text-[10px] font-black tracking-wider">
                5D 02H 59M
              </span>
            </div>
          </div>

        </div>

        {/* ================================================================= */}
        {/* ROW 3: CHALLENGES, TEAM (LUCARIO), POKÉ TRADING, POKÉ LAB         */}
        {/* ================================================================= */}
        <div className="relative z-10 grid grid-cols-12 gap-2 mt-0.5 sm:mt-1">
          
          {/* 7. CHALLENGES CARD (Span 3) */}
          <div 
            onClick={() => setActiveModal('Daily Research Challenges')}
            className="col-span-6 md:col-span-3 group cursor-pointer relative bg-gradient-to-b from-[#112d59] to-[#071936] rounded-lg border border-sky-600/50 p-2 sm:p-2.5 shadow hover:border-sky-400 transition flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs sm:text-sm font-black italic text-sky-300 uppercase">CHALLENGES</span>
            </div>

            {/* 4 Research Stats Columns */}
            <div className="grid grid-cols-4 gap-1 my-1 text-center">
              <div>
                <span className="text-[8px] font-bold text-sky-200">DAILY</span>
                <div className="bg-blue-950/90 border border-sky-700/60 rounded py-0.5 text-[9px] font-black text-white mt-0.5">
                  2/5
                </div>
              </div>
              <div>
                <span className="text-[8px] font-bold text-sky-200">WEEKLY</span>
                <div className="bg-blue-950/90 border border-sky-700/60 rounded py-0.5 text-[9px] font-black text-white mt-0.5">
                  2/5
                </div>
              </div>
              <div>
                <span className="text-[8px] font-bold text-sky-200">KANTO</span>
                <div className="bg-blue-950/90 border border-sky-700/60 rounded py-0.5 text-[9px] font-black text-white mt-0.5">
                  2/4
                </div>
              </div>
              <div>
                <span className="text-[8px] font-bold text-sky-200">ARENA</span>
                <div className="bg-blue-950/90 border border-sky-700/60 rounded py-0.5 text-[9px] font-black text-white mt-0.5">
                  1/8
                </div>
              </div>
            </div>

            {/* Pokédex Checklist Badge */}
            <div className="flex items-center justify-end">
              <div className="flex items-center gap-1 bg-sky-950/80 px-1.5 py-0.2 rounded border border-sky-500/40">
                <span className="text-xs">📋</span>
                <span className="text-[9px] font-black text-rose-400">⏱️</span>
              </div>
            </div>
          </div>

          {/* 8. TEAM CARD: LUCARIO (Span 3) */}
          <div 
            onClick={() => setActiveModal('Battle Team Roster')}
            className="col-span-6 md:col-span-3 group cursor-pointer relative bg-gradient-to-b from-[#133263] to-[#071836] rounded-lg border border-sky-600/50 p-2 sm:p-2.5 shadow hover:border-sky-400 transition flex items-center justify-between overflow-hidden"
          >
            {/* Left Info */}
            <div className="flex flex-col z-10">
              <span className="text-xs sm:text-sm font-black italic text-sky-300 uppercase">TEAM ACE</span>
              <span className="text-[8px] sm:text-[9px] font-bold text-sky-200 mt-0.5 uppercase">AURA MASTER</span>
              <span className="text-sm sm:text-base font-black text-white uppercase tracking-tight">LUCARIO</span>
              <span className="inline-block mt-0.5 px-1.5 py-0.2 bg-gradient-to-r from-blue-700 to-indigo-800 border border-sky-400 rounded text-[9px] font-black text-cyan-200 w-max">
                FIGHT / STEEL
              </span>
            </div>

            {/* Right: Lucario Vector Illustration with Aura Glow */}
            <div className="relative -mr-2 -mb-2 w-20 h-24 sm:w-24 sm:h-28 flex items-end justify-center">
              <div className="w-18 h-22 sm:w-20 sm:h-24 rounded-full bg-gradient-to-b from-cyan-500 to-transparent absolute bottom-0 opacity-25 blur" />
              <svg className="w-full h-full drop-shadow-[0_4px_10px_rgba(56,189,248,0.7)]" viewBox="0 0 100 120" fill="none">
                {/* Jackal Ears */}
                <polygon points="32,8 24,40 40,32" fill="#0284c7" />
                <polygon points="68,8 76,40 60,32" fill="#0284c7" />
                <polygon points="30,12 27,34 38,28" fill="#1e293b" />
                <polygon points="70,12 73,34 62,28" fill="#1e293b" />
                
                {/* Head / Mask */}
                <ellipse cx="50" cy="38" rx="17" ry="15" fill="#0284c7" />
                {/* Black bandit mask across eyes */}
                <path d="M33 34 Q50 42 67 34 L66 43 Q50 48 34 43 Z" fill="#0f172a" />
                {/* Red Aura Eyes */}
                <ellipse cx="43" cy="38" rx="3.5" ry="2" fill="#ef4444" />
                <ellipse cx="57" cy="38" rx="3.5" ry="2" fill="#ef4444" />
                <circle cx="43" cy="38" r="1" fill="#ffffff" />
                <circle cx="57" cy="38" r="1" fill="#ffffff" />
                {/* Snout */}
                <polygon points="50,42 45,50 55,50" fill="#0284c7" />
                <circle cx="50" cy="46" r="1.5" fill="#0f172a" />

                {/* Aura dreadlocks behind head */}
                <ellipse cx="32" cy="48" rx="3.5" ry="12" fill="#0f172a" />
                <ellipse cx="68" cy="48" rx="3.5" ry="12" fill="#0f172a" />

                {/* Torso & Cream Fur Chest */}
                <path d="M38 52 L62 52 L70 85 L30 85 Z" fill="#0284c7" />
                <path d="M42 52 L58 52 L65 78 L35 78 Z" fill="#fef08a" />
                {/* Steel Spike on Chest */}
                <polygon points="50,60 46,68 54,68" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="0.8" />
                {/* Blue Torso Base */}
                <path d="M30 82 L70 82 L75 110 L25 110 Z" fill="#0369a1" />
              </svg>
            </div>
          </div>

          {/* 9. POKÉ TRADING MARKET: MEW (Span 3) */}
          <div 
            onClick={() => setActiveModal('GTS Poké Trading Market')}
            className="col-span-6 md:col-span-3 group cursor-pointer relative bg-gradient-to-b from-[#facc15] via-[#eab308] to-[#ca8a04] rounded-lg border border-yellow-200 p-2 sm:p-2.5 shadow hover:brightness-105 transition flex items-center justify-between overflow-hidden text-zinc-950"
          >
            {/* Left Content */}
            <div className="flex flex-col pr-1 z-10 max-w-[55%]">
              <span className="text-xs sm:text-sm font-black italic tracking-wide uppercase">POKÉ TRADING</span>
              <p className="text-[8px] sm:text-[9px] font-bold text-amber-950 leading-tight mt-1">
                Trade Pokémon with trainers worldwide to complete your Dex.
              </p>
            </div>

            {/* Right: Mew Mythical Legend Card */}
            <div className="relative w-15 h-20 sm:w-16 sm:h-22 bg-gradient-to-b from-stone-900 to-zinc-950 rounded border-2 border-yellow-400 p-1 flex flex-col justify-between shadow-xl">
              <div className="flex items-center justify-between">
                <span className="w-4 h-4 rounded-full bg-emerald-500 text-white font-black text-[8px] flex items-center justify-center">95</span>
                <span className="text-[7px] font-black text-amber-300 bg-black/60 px-1 rounded">GEN 1</span>
              </div>
              <div className="text-center text-sm">🐱🔮</div>
              <div className="bg-black/80 rounded py-0.5 text-center leading-none">
                <div className="text-[7.5px] font-black text-white tracking-tighter">MEW EX</div>
                <div className="flex items-center justify-center gap-1 mt-0.5">
                  <span className="text-[7px]">🔮</span>
                  <span className="text-[6px] font-black text-purple-400">PSYCHIC</span>
                </div>
              </div>
            </div>
          </div>

          {/* 10. POKÉ LAB / BASE (Span 3) */}
          <div 
            onClick={() => setActiveModal('Professor Oak Poké Lab')}
            className="col-span-6 md:col-span-3 group cursor-pointer relative bg-gradient-to-b from-[#112f5e] to-[#071936] rounded-lg border border-sky-600/50 p-2 sm:p-2.5 shadow hover:border-sky-400 transition flex items-center justify-between overflow-hidden"
          >
            {/* Left Content */}
            <div className="flex flex-col z-10">
              <span className="text-xs sm:text-sm font-black italic text-sky-300 uppercase">POKÉ LAB</span>
              <div className="text-[9px] text-slate-500 mt-0.5">
                ★ ★ ★ ★ ★
              </div>
              <div className="flex flex-col text-[8px] sm:text-[9px] font-black text-sky-200 gap-0.5 mt-1 tracking-tight">
                <span className="hover:text-white transition">POKÉDEX</span>
                <span className="hover:text-white transition">TRAINING GROUNDS</span>
                <span className="hover:text-white transition">DAY CARE</span>
                <span className="hover:text-white transition">ITEM BAG</span>
              </div>
            </div>

            {/* Right: Isometric 3D Pokémon Battle Stadium */}
            <div className="relative -mr-3 -mb-3 w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center">
              <svg className="w-full h-full drop-shadow-[0_4px_10px_rgba(0,0,0,0.8)]" viewBox="0 0 100 100" fill="none">
                {/* Isometric Stadium Pitch */}
                <polygon points="50,15 90,38 50,62 10,38" fill="#047857" stroke="#34d399" strokeWidth="1.5" />
                {/* Stadium Center Pokéball Circle */}
                <ellipse cx="50" cy="38" rx="14" ry="7" fill="#dc2626" stroke="#ffffff" strokeWidth="0.8" />
                <path d="M36 38 L64 38" stroke="#ffffff" strokeWidth="1" />
                <ellipse cx="50" cy="38" rx="4" ry="2" fill="#ffffff" />
                {/* Stadium Exterior Stands & Floodlight Towers */}
                <polygon points="50,62 90,38 92,48 50,72 8,48 10,38" fill="#1e3a8a" />
                <line x1="88" y1="36" x2="88" y2="20" stroke="#94a3b8" strokeWidth="2" />
                <circle cx="88" cy="18" r="2.5" fill="#facc15" />
                <line x1="12" y1="36" x2="12" y2="20" stroke="#94a3b8" strokeWidth="2" />
                <circle cx="12" cy="18" r="2.5" fill="#facc15" />
              </svg>
            </div>
          </div>

        </div>

        {/* ================================================================= */}
        {/* INTERACTIVE MODAL OVERLAY                                         */}
        {/* ================================================================= */}
        {activeModal && (
          <div className="absolute inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-gradient-to-b from-[#153468] via-[#0d2248] to-[#0a1835] border-2 border-sky-400 rounded-xl max-w-sm w-full p-5 text-center shadow-2xl relative">
              <button 
                onClick={() => setActiveModal(null)}
                className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-red-600 text-white font-black hover:bg-red-500 transition flex items-center justify-center text-xs"
              >
                ✕
              </button>
              
              {/* Animated Pokéball in Modal */}
              <div className="w-12 h-12 rounded-full bg-red-600 border-2 border-white mx-auto flex flex-col items-center justify-center overflow-hidden mb-2 shadow-[0_0_20px_rgba(239,68,68,0.6)] relative">
                <div className="w-full h-1/2 bg-red-600" />
                <div className="w-full h-1 bg-black" />
                <div className="w-full h-1/2 bg-white" />
                <div className="absolute w-4 h-4 rounded-full bg-white border-2 border-black flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-white border border-gray-400" />
                </div>
              </div>
              
              <h3 className="text-xl font-black italic text-white uppercase tracking-wider">
                {activeModal}
              </h3>
              
              <p className="text-sky-200 text-xs mt-2 leading-relaxed">
                Pokémon Champions League module is online! Connect your Pokédex API, live turn-based battle engine, or Pokémon trade network directly to this interface.
              </p>

              <div className="mt-5 flex gap-2 justify-center">
                <button 
                  onClick={() => setActiveModal(null)}
                  className="px-5 py-1.5 bg-gradient-to-r from-emerald-500 to-teal-600 rounded text-white text-xs font-black uppercase tracking-wide hover:brightness-110 active:scale-95 transition shadow-lg"
                >
                  START BATTLE
                </button>
                <button 
                  onClick={() => setActiveModal(null)}
                  className="px-4 py-1.5 bg-slate-800 border border-slate-600 rounded text-slate-300 text-xs font-bold uppercase hover:bg-slate-700 transition"
                >
                  RETURN
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}