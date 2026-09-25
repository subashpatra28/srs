// // src/components/common/BugSquashCaptcha.tsx

// import React, { useState, useRef, useCallback, useEffect } from "react";
// import { FiCheck, FiRotateCcw } from "react-icons/fi";
// import { GiSpiderAlt } from "react-icons/gi";
// import "./BugSquashCaptcha.css";

// interface BugSquashCaptchaProps {
//     onVerify: (verified: boolean) => void;
//     targetSquashes?: number;
//     timeLimitMs?: number;
// }

// interface Position {
//     x: number;
//     y: number;
// }

// const BOX_WIDTH = 320;
// const BOX_HEIGHT = 140;
// const BUG_SIZE = 36;

// const getRandomPosition = (): Position => ({
//     x: Math.random() * (BOX_WIDTH - BUG_SIZE),
//     y: Math.random() * (BOX_HEIGHT - BUG_SIZE),
// });

// const BugSquashCaptcha: React.FC<BugSquashCaptchaProps> = ({
//     onVerify,
//     targetSquashes = 3,
//     timeLimitMs = 8000,
// }) => {
//     const [status, setStatus] = useState<"idle" | "playing" | "success" | "failed">("idle");
//     const [bugPos, setBugPos] = useState<Position>(getRandomPosition());
//     const [squashCount, setSquashCount] = useState<number>(0);
//     const [timeLeft, setTimeLeft] = useState<number>(timeLimitMs);
//     const [isHit, setIsHit] = useState<boolean>(false);

//     const timerRef = useRef<number | null>(null);
//     const startTimeRef = useRef<number>(0);

//     const clearTimer = (): void => {
//         if (timerRef.current !== null) {
//             cancelAnimationFrame(timerRef.current);
//             timerRef.current = null;
//         }
//     };

//     const tick = useCallback((): void => {
//         const elapsed = Date.now() - startTimeRef.current;
//         const remaining = Math.max(timeLimitMs - elapsed, 0);
//         setTimeLeft(remaining);

//         if (remaining <= 0) {
//             setStatus("failed");
//             onVerify(false);
//             clearTimer();
//             return;
//         }
//         timerRef.current = requestAnimationFrame(tick);
//     }, [timeLimitMs, onVerify]);

//     const startGame = (): void => {
//         setStatus("playing");
//         setSquashCount(0);
//         setBugPos(getRandomPosition());
//         setTimeLeft(timeLimitMs);
//         startTimeRef.current = Date.now();
//         clearTimer();
//         timerRef.current = requestAnimationFrame(tick);
//     };

//     const handleBugClick = (): void => {
//         if (status !== "playing") return;

//         setIsHit(true);
//         setTimeout(() => setIsHit(false), 150);

//         const newCount = squashCount + 1;
//         setSquashCount(newCount);

//         if (newCount >= targetSquashes) {
//             setStatus("success");
//             onVerify(true);
//             clearTimer();
//         } else {
//             setBugPos(getRandomPosition());
//         }
//     };

//     const handleReset = (): void => {
//         clearTimer();
//         setStatus("idle");
//         setSquashCount(0);
//         onVerify(false);
//     };

//     useEffect(() => {
//         return () => clearTimer();
//     }, []);

//     const progressPercent = (timeLeft / timeLimitMs) * 100;

//     return (
//         <div className="bug-captcha">
//             <label className="captcha-label">
//                 🐛 Security check — squash {targetSquashes} bugs before time runs out!
//             </label>

//             <div className={`bug-box ${status}`} style={{ height: BOX_HEIGHT }}>
//                 {status === "idle" && (
//                     <div className="bug-overlay">
//                         <button type="button" className="bug-start-btn" onClick={startGame}>
//                             ▶ Start Challenge
//                         </button>
//                     </div>
//                 )}

//                 {status === "success" && (
//                     <div className="bug-overlay success">
//                         <FiCheck size={32} />
//                         <span>All bugs squashed! Verified ✅</span>
//                     </div>
//                 )}

//                 {status === "failed" && (
//                     <div className="bug-overlay failed">
//                         <span>⏱ Time's up! Bugs escaped.</span>
//                         <button type="button" className="bug-retry-btn" onClick={startGame}>
//                             <FiRotateCcw /> Try Again
//                         </button>
//                     </div>
//                 )}

//                 {status === "playing" && (
//                     <>
//                         <div
//                             className={`bug-icon ${isHit ? "hit" : ""}`}
//                             style={{ left: bugPos.x, top: bugPos.y }}
//                             onClick={handleBugClick}
//                         >
//                             <GiSpiderAlt size={BUG_SIZE} />
//                         </div>

//                         <div className="bug-hud">
//                             <span className="bug-count">
//                                 🎯 {squashCount}/{targetSquashes}
//                             </span>
//                             <div className="bug-timer-track">
//                                 <div
//                                     className="bug-timer-fill"
//                                     style={{ width: `${progressPercent}%` }}
//                                 />
//                             </div>
//                         </div>
//                     </>
//                 )}
//             </div>

//             {status === "idle" && (
//                 <p className="bug-hint">Click Start, then tap the bug as fast as you can!</p>
//             )}
//         </div>
//     );
// };

// export default BugSquashCaptcha;