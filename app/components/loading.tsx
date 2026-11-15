
"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

type LoadingProps = {
  onComplete: () => void;
  videoSrc?: string | null;
  fallbackSrc?: string;
};

export default function Loading({
  onComplete,
  videoSrc = "/animations/snorlaxanimation.webm",
  fallbackSrc = "/snorlax-sleeping.gif",
}: LoadingProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoReady, setVideoReady] = useState(false);

  useEffect(() => {
  const video = videoRef.current;

  if (!video || !videoSrc) return;

  let cancelled = false;

  const startVideo = async () => {
    try {
      await video.play();
    } catch (error) {
      const playbackError = error as DOMException;

      if (
        !cancelled &&
        playbackError.name !== "AbortError"
      ) {
        console.error("Video autoplay failed:", error);
      }
    }
  };

  startVideo();

  return () => {
    cancelled = true;
    video.pause();
  };
}, [videoSrc]);

  return (
    <main
      className="
        fixed inset-0 z-50
        flex h-dvh w-screen items-center justify-center
        overflow-hidden bg-[#79b75e]
      "
    >
      {/* GIF FALLBACK */}
      {!videoReady && (
        <div
          className="
            absolute inset-0 z-10
            flex items-end justify-center
            px-4 pb-5 sm:pb-8
          "
        >
          <div
            className="
              w-full max-w-145
              border-4 border-[#273b39]
              bg-[#142e36] p-1.25
              shadow-[0_5px_0_#101d26,0_8px_0_rgba(0,0,0,0.2)]
            "
          >
            <div
              className="
                flex flex-col items-center justify-center
                border-[3px] border-[#e6d8b5]
                px-5 py-5 sm:px-8 sm:py-6
              "
            >
              <div
                className="
                  flex w-full items-center justify-between gap-2
                  rounded-2xl border-[#e6d8b5]
                  border-b-2 border-l-2 border-r-2 p-2
                "
              >
                <span className="text-xs font-bold tracking-wider text-[#15A6DD]">
                  ACM THAPAR
                </span>

                <span className="text-xs font-bold tracking-wider text-[#E6D8B5]">
                  Project Mewtoo
                </span>
              </div>

              <Image
                src={fallbackSrc}
                alt="Snorlax sleeping"
                width={128}
                height={128}
                draggable={false}
                unoptimized
                className="
                  mt-3 h-32 w-32 select-none object-contain
                  [image-rendering:pixelated]
                "
              />

              <h1
                className="
                  mt-2 select-none text-center font-black
                  text-[clamp(22px,4vw,36px)]
                  tracking-[-0.06em] text-[#f5edda]
                  [text-shadow:2px_2px_0_#63716a]
                "
              >
                NOW LOADING
                <span className="text-[#15A6DD]">
                  <span className="animate-[pulse_1.5s_infinite_0s]">.</span>
                  <span className="animate-[pulse_1.5s_infinite_0.2s]">.</span>
                  <span className="animate-[pulse_1.5s_infinite_0.4s]">.</span>
                </span>
              </h1>

              <div className="mt-4 flex items-center justify-center gap-4">
                {[0, 1, 2].map((ball) => (
                  <div
                    key={ball}
                    className="
                      h-7 w-7 rounded-full border-2 border-[#18242b]
                      animate-bounce shadow-[0_2px_3px_rgba(0,0,0,0.25)]
                    "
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

      {/* SNORLAX VIDEO */}
      {videoSrc && (
        <video
          ref={videoRef}
          key={videoSrc}
          aria-hidden="true"
          autoPlay
          muted
          playsInline
          preload="auto"
          src={videoSrc}
          onPlaying={() => setVideoReady(true)}
          onEnded={onComplete}
          onError={() => {
            console.error("Loading video could not be played.");
            onComplete();
          }}
          className={`
            absolute inset-0 z-0
            h-full w-full
            transition-opacity duration-700
            ${videoReady ? "opacity-100" : "pointer-events-none opacity-0"}
          `}
        />
      )}
    </main>
  );
}
