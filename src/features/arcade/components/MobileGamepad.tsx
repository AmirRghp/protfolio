import { useCallback, useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";
import {
  GAME_CONTROL_PROFILES,
  pressKey,
  releaseKey,
  type GameControlProfile,
} from "@/features/arcade/utils/arcadeData";
import styles from "./MobileGamepad.module.css";

export { GAME_CONTROL_PROFILES, type GameControlProfile };

export type MobileGamepadProps = {
  activeGameId: string;
  onSelectMenu: () => void;
  onTogglePause?: () => void;
  isPlaying?: boolean;
};

type DpadButtonDef = {
  id: string;
  label: string;
  ariaLabel: string;
  key: string;
  code: string;
  className: string;
};

const DPAD_BUTTONS: DpadButtonDef[] = [
  {
    id: "dpad-up",
    label: "▲",
    ariaLabel: "D-Pad Up",
    key: "ArrowUp",
    code: "ArrowUp",
    className: styles.dpadUp,
  },
  {
    id: "dpad-left",
    label: "◀",
    ariaLabel: "D-Pad Left",
    key: "ArrowLeft",
    code: "ArrowLeft",
    className: styles.dpadLeft,
  },
  {
    id: "dpad-right",
    label: "▶",
    ariaLabel: "D-Pad Right",
    key: "ArrowRight",
    code: "ArrowRight",
    className: styles.dpadRight,
  },
  {
    id: "dpad-down",
    label: "▼",
    ariaLabel: "D-Pad Down",
    key: "ArrowDown",
    code: "ArrowDown",
    className: styles.dpadDown,
  },
];

export default function MobileGamepad({
  activeGameId,
  onSelectMenu,
  onTogglePause,
  isPlaying = true,
}: MobileGamepadProps) {
  const profile: GameControlProfile =
    GAME_CONTROL_PROFILES[activeGameId] ?? GAME_CONTROL_PROFILES.tetris;

  const activeKeysRef = useRef<Map<string, { key: string; code?: string }>>(new Map());
  const buttonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const dpadContainerRef = useRef<HTMLDivElement>(null);
  const dpadBoundsRef = useRef<DOMRect | null>(null);
  const dpadPointerRef = useRef<{ pointerId: number; activeId: string | null } | null>(null);

  const registerButtonRef = useCallback((id: string) => {
    return (el: HTMLButtonElement | null) => {
      if (el) {
        buttonRefs.current.set(id, el);
      } else {
        buttonRefs.current.delete(id);
      }
    };
  }, []);

  const setDomPressed = useCallback((id: string, pressed: boolean) => {
    const el = buttonRefs.current.get(id);
    if (!el) return;
    if (pressed) {
      el.setAttribute("data-pressed", "true");
    } else {
      el.removeAttribute("data-pressed");
    }
  }, []);

  // Release any held keys when switching games or unmounting
  useEffect(() => {
    const activeMap = activeKeysRef.current;
    const refs = buttonRefs.current;
    return () => {
      activeMap.forEach(({ key, code }, id) => {
        releaseKey(key, code);
        refs.get(id)?.removeAttribute("data-pressed");
      });
      activeMap.clear();
      dpadPointerRef.current = null;
      dpadBoundsRef.current = null;
    };
  }, [activeGameId]);

  const handlePress = useCallback(
    (id: string, key: string, code?: string) => {
      if (activeKeysRef.current.has(id)) return;
      activeKeysRef.current.set(id, { key, code });
      setDomPressed(id, true);
      pressKey(key, code);
    },
    [setDomPressed],
  );

  const handleRelease = useCallback(
    (id: string, key: string, code?: string) => {
      if (!activeKeysRef.current.has(id)) return;
      activeKeysRef.current.delete(id);
      setDomPressed(id, false);
      releaseKey(key, code);
    },
    [setDomPressed],
  );

  const resolveDpadButtonFromPoint = useCallback(
    (clientX: number, clientY: number, fallbackTarget?: EventTarget | null): DpadButtonDef | null => {
      const bounds = dpadBoundsRef.current;
      if (bounds && bounds.width > 0 && bounds.height > 0) {
        const nx = (clientX - bounds.left) / bounds.width - 0.5;
        const ny = (clientY - bounds.top) / bounds.height - 0.5;
        if (Math.hypot(nx, ny) >= 0.08) {
          const targetId =
            Math.abs(nx) >= Math.abs(ny)
              ? nx < 0
                ? "dpad-left"
                : "dpad-right"
              : ny < 0
                ? "dpad-up"
                : "dpad-down";
          return DPAD_BUTTONS.find((b) => b.id === targetId) ?? null;
        }
      }
      if (fallbackTarget instanceof Element) {
        const btnEl = fallbackTarget.closest("[data-dpad]");
        const id = btnEl?.getAttribute("data-dpad");
        if (id) {
          return DPAD_BUTTONS.find((b) => b.id === id) ?? null;
        }
      }
      return null;
    },
    [],
  );

  const handleDpadPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      const container = dpadContainerRef.current;
      if (container) {
        dpadBoundsRef.current = container.getBoundingClientRect();
        container.setPointerCapture?.(e.pointerId);
      }
      const btn = resolveDpadButtonFromPoint(e.clientX, e.clientY, e.target);
      dpadPointerRef.current = { pointerId: e.pointerId, activeId: btn?.id ?? null };
      if (btn) {
        handlePress(btn.id, btn.key, btn.code);
      }
    },
    [handlePress, resolveDpadButtonFromPoint],
  );

  const handleDpadPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const tracked = dpadPointerRef.current;
      if (!tracked || tracked.pointerId !== e.pointerId) return;
      const nextBtn = resolveDpadButtonFromPoint(e.clientX, e.clientY);
      const nextId = nextBtn?.id ?? null;
      if (nextId === tracked.activeId) return;
      if (tracked.activeId) {
        const prevBtn = DPAD_BUTTONS.find((b) => b.id === tracked.activeId);
        if (prevBtn) handleRelease(prevBtn.id, prevBtn.key, prevBtn.code);
      }
      tracked.activeId = nextId;
      if (nextBtn) {
        handlePress(nextBtn.id, nextBtn.key, nextBtn.code);
      }
    },
    [handlePress, handleRelease, resolveDpadButtonFromPoint],
  );

  const handleDpadPointerEnd = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const tracked = dpadPointerRef.current;
      if (!tracked || tracked.pointerId !== e.pointerId) return;
      if (tracked.activeId) {
        const prevBtn = DPAD_BUTTONS.find((b) => b.id === tracked.activeId);
        if (prevBtn) handleRelease(prevBtn.id, prevBtn.key, prevBtn.code);
      }
      dpadPointerRef.current = null;
      const container = dpadContainerRef.current;
      if (container?.hasPointerCapture?.(e.pointerId)) {
        container.releasePointerCapture?.(e.pointerId);
      }
    },
    [handleRelease],
  );

  const handlePauseClick = useCallback(() => {
    if (isPlaying) {
      pressKey("p", "KeyP");
      releaseKey("p", "KeyP");
    }
    if (onTogglePause) {
      onTogglePause();
    }
  }, [isPlaying, onTogglePause]);

  const primaryAction = profile.actions[0] ?? {
    id: "reflex-primary",
    label: "ACTION",
    key: " ",
    code: "Space",
  };

  return (
    <div
      className={styles.gamepadChassis}
      role="group"
      aria-label="Handheld arcade touch controller"
      data-game-id={activeGameId}
    >
      {/* Decorative hardware screw heads in corners */}
      <span className={`${styles.screw} ${styles.screwTopLeft}`} aria-hidden="true" />
      <span className={`${styles.screw} ${styles.screwTopRight}`} aria-hidden="true" />
      <span className={`${styles.screw} ${styles.screwBottomLeft}`} aria-hidden="true" />
      <span className={`${styles.screw} ${styles.screwBottomRight}`} aria-hidden="true" />

      <div className={styles.controlsRow}>
        {/* Left Zone: Molded 4-Way Cross D-Pad or Tactile Thumb Rocker Pad */}
        <div className={styles.leftZone}>
          {profile.showDpad ? (
            <div
              ref={dpadContainerRef}
              className={styles.dpadContainer}
              role="group"
              aria-label="Directional Pad"
              onPointerDown={handleDpadPointerDown}
              onPointerMove={handleDpadPointerMove}
              onPointerUp={handleDpadPointerEnd}
              onPointerCancel={handleDpadPointerEnd}
              onLostPointerCapture={handleDpadPointerEnd}
            >
              <div className={styles.dpadCrossBacking} aria-hidden="true" />
              {DPAD_BUTTONS.map((btn) => (
                <button
                  key={btn.id}
                  ref={registerButtonRef(btn.id)}
                  type="button"
                  aria-label={btn.ariaLabel}
                  data-dpad={btn.id}
                  className={`${styles.dpadBtn} ${btn.className}`}
                >
                  <span className={styles.dpadGlyph}>{btn.label}</span>
                </button>
              ))}
              <div className={styles.dpadCenter} aria-hidden="true">
                <span className={styles.dpadPivotIndentation} />
              </div>
            </div>
          ) : (
            <div className={styles.reflexDeck} aria-label="Direct action mode">
              <button
                ref={registerButtonRef("thumb-disc")}
                type="button"
                className={styles.thumbPadDisc}
                aria-label={`Thumb pad ${primaryAction.label}`}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                  handlePress("thumb-disc", primaryAction.key, primaryAction.code);
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  handleRelease("thumb-disc", primaryAction.key, primaryAction.code);
                }}
                onPointerCancel={() =>
                  handleRelease("thumb-disc", primaryAction.key, primaryAction.code)
                }
                onPointerLeave={() =>
                  handleRelease("thumb-disc", primaryAction.key, primaryAction.code)
                }
              >
                <span className={styles.thumbPadRing}>
                  <span className={styles.thumbPadCenterDot} />
                </span>
              </button>
              <span className={styles.reflexHint}>TOUCH PAD</span>
            </div>
          )}
        </div>

        {/* Center Zone: Silicone Angled MENU (SELECT) & PAUSE (START) Buttons */}
        <div className={styles.centerZone}>
          <div className={styles.systemButtons}>
            <div className={styles.sysBtnSlot}>
              <button
                type="button"
                className={styles.sysBtn}
                onClick={onSelectMenu}
                aria-label="Return to arcade game menu"
              >
                <span className={styles.sysPillCap} />
                <span className={styles.sysBtnLabel}>MENU</span>
              </button>
            </div>

            <div className={styles.sysBtnSlot}>
              <button
                type="button"
                className={styles.sysBtn}
                onPointerDown={(e) => {
                  e.preventDefault();
                  handlePauseClick();
                }}
                onClick={(e) => {
                  // Keyboard activation fallback (detail === 0)
                  if (e.detail === 0) {
                    handlePauseClick();
                  }
                }}
                aria-label="Pause or resume game"
              >
                <span className={styles.sysPillCap} />
                <span className={styles.sysBtnLabel}>PAUSE</span>
              </button>
            </div>
          </div>

          {/* Machined Speaker Perforation Array */}
          <div className={styles.speakerGrille} aria-hidden="true">
            {Array.from({ length: 12 }).map((_, idx) => (
              <span key={idx} className={styles.speakerHole} />
            ))}
          </div>
        </div>

        {/* Right Zone: Contextual Tactile Action Buttons */}
        <div className={styles.rightZone}>
          <div
            className={styles.actionCluster}
            data-count={profile.actions.length}
            role="group"
            aria-label="Action Buttons"
          >
            {profile.actions.map((action, idx) => (
              <div key={action.id} className={styles.actionSocket}>
                <button
                  ref={registerButtonRef(action.id)}
                  type="button"
                  aria-label={action.label}
                  data-action-id={action.id}
                  data-color={action.color ?? "cyan"}
                  className={styles.actionBtn}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.currentTarget.setPointerCapture?.(e.pointerId);
                    handlePress(action.id, action.key, action.code);
                  }}
                  onPointerUp={(e) => {
                    e.preventDefault();
                    handleRelease(action.id, action.key, action.code);
                  }}
                  onPointerCancel={() => handleRelease(action.id, action.key, action.code)}
                  onPointerLeave={() => handleRelease(action.id, action.key, action.code)}
                >
                  <span className={styles.actionBtnText}>{action.label}</span>
                </button>
                <span className={styles.actionSilkscreen} aria-hidden="true">
                  {idx === 0 ? "A" : idx === 1 ? "B" : "C"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.bottomBar} aria-hidden="true">
        <span>MODEL DMG-05 · TACTILE SHELL</span>
        <span>STEREO SOUND</span>
      </div>
    </div>
  );
}
