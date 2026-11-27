import { getAssetUrl } from "@/core/utils/assetUrl";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { LANYARD_PULL_MIN_PX } from "./lanyardPull";
import styles from "./LanyardIntro.module.css";

const Lanyard = lazy(() => import("./Lanyard"));

const CARD_IMAGE_PATH = getAssetUrl("assets/lanyard-photo.webp");
const EXIT_DURATION_MS = 480;

export type LanyardIntroProps = {
  onEnter: () => void;
  onDismissed: () => void;
};

export default function LanyardIntro({ onEnter, onDismissed }: LanyardIntroProps) {
  const [state, setState] = useState<"active" | "exiting">("active");
  const promptRef = useRef<HTMLButtonElement | null>(null);
  const triggeredRef = useRef(false);
  const exitTimerRef = useRef<number>(0);

  const updatePullIndicator = useCallback((progress: number) => {
    const el = promptRef.current;
    if (!el) return;
    el.style.setProperty("--pull-progress", progress.toFixed(3));
    el.dataset.pulling = progress > 0.05 ? "true" : "false";
  }, []);

  const triggerSmoothExit = useCallback(() => {
    if (triggeredRef.current) return;
    triggeredRef.current = true;
    updatePullIndicator(1);
    setState("exiting");
    onEnter();
    const reduced =
      typeof window !== "undefined" && (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
    exitTimerRef.current = window.setTimeout(
      () => {
        onDismissed();
      },
      reduced ? 200 : EXIT_DURATION_MS,
    );
  }, [onEnter, onDismissed, updatePullIndicator]);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current) {
        clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  const handlePullProgress = useCallback(
    (progress: number) => {
      if (triggeredRef.current) return;
      updatePullIndicator(progress);
    },
    [updatePullIndicator],
  );

  useEffect(() => {
    if (state !== "active") {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "Enter" ||
        event.key === " " ||
        event.key === "Escape"
      ) {
        event.preventDefault();
        triggerSmoothExit();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [state, triggerSmoothExit]);

  return (
    <div
      className={styles.overlay}
      data-testid="lanyard-intro"
      data-state={state}
      aria-label="Portfolio loading screen"
    >
      <div className={styles.lanyardStage}>
        <Suspense fallback={null}>
          <Lanyard
            frontImage={CARD_IMAGE_PATH}
            backImage={CARD_IMAGE_PATH}
            finish="holographic"
            orientation="portrait"
            cornerRadius={0.3}
            size={0.58}
            anchor="center"
            strapLength={0.56}
            strapColor="#111111"
            strapWidth={0.65}
            metal="silver"
            gravity={1}
            damping={0.5}
            elasticity={0.5}
            breeze={0.5}
            interactive={state === "active"}
            intro={true}
            pullThreshold={LANYARD_PULL_MIN_PX}
            onPullProgress={handlePullProgress}
            onPullComplete={triggerSmoothExit}
            onUnavailable={triggerSmoothExit}
          />
        </Suspense>
      </div>
      <button
        ref={promptRef}
        type="button"
        className={styles.promptBlock}
        data-pulling="false"
        onClick={triggerSmoothExit}
        aria-label="Pull down to enter or press Enter to enter portfolio"
      >
        <p className={styles.promptText}>Pull down to enter</p>
        <div className={styles.progressTrack} aria-hidden="true">
          <div className={styles.progressFill} />
        </div>
      </button>
    </div>
  );
}
