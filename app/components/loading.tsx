"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

type LoadingProps = {
  videoSrc?: string | null;
  fallbackSrc?: string;
  onEnterGame?: () => void;
};

export default function Loading({
  videoSrc = "/animations/snorlaxanimation.webm",
  fallbackSrc = "/snorlax-sleeping.gif",
  onEnterGame,
}: LoadingProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoReady, setVideoReady] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoSrc) return;

    const startVideo = async () => {
      try {
        await video.play();
      } catch (error) {
        console.error("Video autoplay failed:", error);
      }
    };

    video.load();

    if (video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
      startVideo();
    }

    return () => {
      video.pause();
    };
  }, [videoSrc]);

  return (
    <main className="fixed inset-0 z-50 flex h-dvh w-screen items-center justify-center overflow-hidden bg-[#79b75e]">
      
      {/* GIF FALLBACK BOX 
          NOTE: Change 'max-w-md' here to 'max-w-lg', 'max-w-xl', or 'max-w-2xl' 
          if you want to make the loading box wider! 
      */}
      {!videoReady && (
        <div className="absolute inset-0 z-10 flex items-center justify-center p-4">
          <div className="w-full max-w-xl border-4 border-[#273b39] bg-[#142e36] p-1.25 shadow-[0_5px_0_#101d26,0_8px_0_rgba(0,0,0,0.2)]">
            <div className="flex flex-col items-center justify-center border-[3px] border-[#e6d8b5] px-5 py-4 sm:px-6 sm:py-5">
              <div className="flex w-full items-center justify-between gap-2 rounded-2xl border-[#e6d8b5] border-b-2 border-l-2 border-r-2 p-2">
                <span className="text-xs font-bold tracking-wider text-[#15A6DD]">
                  ACM THAPAR
                </span>
                <span className="text-xs font-bold tracking-wider text-[#E6D8B5]">
                  ACM Knows Ball
                </span>
              </div>

              <Image
                src={fallbackSrc}
                alt=""
                width={110}
                height={110}
                draggable={false}
                unoptimized
                className="mt-2 h-24 w-24 sm:h-28 sm:w-28 select-none object-contain [image-rendering:pixelated]"
              />

              <h1 className="mt-2 select-none text-center font-black text-[clamp(20px,3vw,32px)] tracking-[-0.06em] text-[#f5edda] [text-shadow:2px_2px_0_#63716a]">
                NOW LOADING
                <span className="text-[#15A6DD]">
                  <span className="animate-[pulse_1.5s_infinite_0s]">.</span>
                  <span className="animate-[pulse_1.5s_infinite_0.2s]">.</span>
                  <span className="animate-[pulse_1.5s_infinite_0.4s]">.</span>
                </span>
              </h1>

              <div className="mt-3 flex items-center justify-center gap-4">
                {[0, 1, 2].map((ball) => (
                  <div
                    key={ball}
                    className="h-6 w-6 rounded-full border-2 border-[#18242b] animate-bounce shadow-[0_2px_3px_rgba(0,0,0,0.25)]"
                    style={{
                      backgroundImage:
                        "radial-gradient(circle, white 0 18%, #18242b 19% 29%, transparent 30%), linear-gradient(to bottom, #e84343 0 46%, #18242b 46% 54%, white 54% 100%)",
                      animationDelay: `${ball * 150}ms`,
                      animationDuration: "700ms",
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WEBM BACKGROUND VIDEO */}
      {videoSrc && (
        <video
          ref={videoRef}
          key={videoSrc}
          aria-hidden="true"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          src={videoSrc}
          onPlaying={() => setVideoReady(true)}
          onError={() => setVideoReady(false)}
          className={`absolute inset-0 z-0 h-full w-full transition-opacity duration-700 ${
            videoReady ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        />
      )}

      {/* ENTER GAME BUTTON */}
      {onEnterGame && (
        <div className="absolute bottom-8 right-8 z-50 pointer-events-auto">
          <button
            onClick={onEnterGame}
            className="bg-[#142e36] hover:bg-[#1e434f] text-[#f5edda] font-black px-6 py-3 border-4 border-[#273b39] shadow-[0_4px_0_#101d26] active:translate-y-1 transition-all cursor-pointer tracking-wider text-sm uppercase"
          >
            ENTER GAME ➔
          </button>
        </div>
      )}
    </main>
  );
}