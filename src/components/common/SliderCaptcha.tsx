// src/components/common/SliderCaptcha.tsx

import React, { useState, useRef, useCallback, useEffect } from "react";
import { FiCheck, FiRotateCcw } from "react-icons/fi";
import "./SliderCaptcha.css";

interface SliderCaptchaProps {
    onVerify: (verified: boolean) => void;
}

const TRACK_WIDTH = 320;
const PIECE_WIDTH = 44;
const TOLERANCE = 8;

const getRandomTarget = (): number => {
    const min = 130;
    const max = TRACK_WIDTH - PIECE_WIDTH - 10;
    return Math.floor(Math.random() * (max - min) + min);
};

const SliderCaptcha: React.FC<SliderCaptchaProps> = ({ onVerify }) => {
    const [target, setTarget] = useState<number>(getRandomTarget());
    const [status, setStatus] = useState<"idle" | "dragging" | "success" | "error">("idle");

    // Refs drive the actual pixel position — avoids re-render per pixel moved
    const pieceRef = useRef<HTMLDivElement>(null);
    const fillRef = useRef<HTMLDivElement>(null);
    const currentXRef = useRef<number>(0);
    const startClientXRef = useRef<number>(0);
    const startPosRef = useRef<number>(0);
    const rafIdRef = useRef<number | null>(null);
    const maxX = TRACK_WIDTH - PIECE_WIDTH;

    const paint = useCallback((x: number): void => {
        if (pieceRef.current) {
            pieceRef.current.style.transform = `translateX(${x}px)`;
        }
        if (fillRef.current) {
            fillRef.current.style.width = `${x + PIECE_WIDTH / 2}px`;
        }
    }, []);

    const handlePointerDown = (e: React.PointerEvent): void => {
        if (status === "success") return;
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        setStatus("dragging");
        startClientXRef.current = e.clientX;
        startPosRef.current = currentXRef.current;
    };

    const handlePointerMove = useCallback(
        (e: PointerEvent): void => {
            if (status !== "dragging") return;

            if (rafIdRef.current !== null) return; // already scheduled this frame

            rafIdRef.current = requestAnimationFrame(() => {
                const delta = e.clientX - startClientXRef.current;
                let newX = startPosRef.current + delta;
                newX = Math.max(0, Math.min(newX, maxX));
                currentXRef.current = newX;
                paint(newX);
                rafIdRef.current = null;
            });
        },
        [status, maxX, paint]
    );

    const handlePointerUp = useCallback((): void => {
        if (status !== "dragging") return;

        const finalX = currentXRef.current;
        const success = Math.abs(finalX - target) <= TOLERANCE;

        if (success) {
            currentXRef.current = target;
            paint(target);
            setStatus("success");
            onVerify(true);
        } else {
            setStatus("error");
            onVerify(false);
            setTimeout(() => {
                currentXRef.current = 0;
                paint(0);
                setStatus("idle");
            }, 500);
        }
    }, [status, target, onVerify, paint]);

    useEffect(() => {
        window.addEventListener("pointermove", handlePointerMove);
        window.addEventListener("pointerup", handlePointerUp);
        return () => {
            window.removeEventListener("pointermove", handlePointerMove);
            window.removeEventListener("pointerup", handlePointerUp);
            if (rafIdRef.current !== null) cancelAnimationFrame(rafIdRef.current);
        };
    }, [handlePointerMove, handlePointerUp]);

    const handleReset = (): void => {
        setTarget(getRandomTarget());
        currentXRef.current = 0;
        paint(0);
        setStatus("idle");
        onVerify(false);
    };

    return (
        <div className="slider-captcha">
            <label className="captcha-label">
                🔒 Security check — slide the piece to complete the puzzle
            </label>

            <div className={`captcha-track ${status}`}>
                <div className="captcha-target" style={{ left: `${target}px` }} />
                <div ref={fillRef} className="captcha-fill" />
                <span className="captcha-track-text">
                    {status === "success" ? "Verified! 🎉" : "Slide to fit the gap →"}
                </span>

                <div
                    ref={pieceRef}
                    className={`captcha-piece ${status}`}
                    onPointerDown={handlePointerDown}
                >
                    {status === "success" ? <FiCheck /> : "🧩"}
                </div>
            </div>

            {status === "error" && (
                <div className="captcha-error-msg">Not quite — try again!</div>
            )}

            {status !== "success" && (
                <button type="button" className="captcha-refresh" onClick={handleReset}>
                    <FiRotateCcw /> Refresh puzzle
                </button>
            )}
        </div>
    );
};

export default SliderCaptcha;