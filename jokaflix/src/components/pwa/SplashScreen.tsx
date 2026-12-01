"use client";

import * as React from "react";
import BrandMark from "../brand/BrandMark";

// Module state survives App Router navigation and resets on a full document reload.
let splashShownInThisDocument = false;

export default function SplashScreen() {
  const [visible, setVisible] = React.useState(false);
  const [leaving, setLeaving] = React.useState(false);
  const [soundPlayed, setSoundPlayed] = React.useState(false);
  const soundPlayedRef = React.useRef(false);
  const initializedRef = React.useRef(false);

  const playBrandSting = React.useCallback(async () => {
    if (soundPlayedRef.current) return;

    let audio: AudioContext | null = null;
    try {
      const AudioContextClass = window.AudioContext;
      const activeAudio = new AudioContextClass();
      audio = activeAudio;
      if (activeAudio.state === "suspended") await activeAudio.resume();
      if (activeAudio.state !== "running") throw new Error("Audio autoplay is unavailable");

      const master = activeAudio.createGain();
      const warmth = activeAudio.createBiquadFilter();
      const now = activeAudio.currentTime;
      warmth.type = "lowpass";
      warmth.frequency.setValueAtTime(2800, now);
      warmth.Q.value = 0.85;
      master.gain.setValueAtTime(0.0001, now);
      master.gain.exponentialRampToValueAtTime(0.19, now + 0.06);
      master.gain.exponentialRampToValueAtTime(0.07, now + 0.28);
      master.gain.exponentialRampToValueAtTime(0.16, now + 0.42);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 3.35);
      master.connect(warmth);
      warmth.connect(audio.destination);

      [65.41, 130.81, 196, 261.63, 392].forEach((frequency, index) => {
        const oscillator = activeAudio.createOscillator();
        const voiceGain = activeAudio.createGain();
        oscillator.type = index < 2 ? "sine" : "triangle";
        oscillator.frequency.setValueAtTime(frequency, now);
        oscillator.frequency.exponentialRampToValueAtTime(frequency * 1.018, now + 2.8);
        voiceGain.gain.setValueAtTime(0.0001, now);
        const entrance = index === 0 ? 0.035 : 0.34 + index * 0.025;
        voiceGain.gain.exponentialRampToValueAtTime(0.42 / (index + 1), now + entrance);
        voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
        oscillator.connect(voiceGain);
        voiceGain.connect(master);
        oscillator.start(now + (index === 0 ? 0 : 0.28));
        oscillator.stop(now + 3.4);
      });

      soundPlayedRef.current = true;
      setSoundPlayed(true);
      window.setTimeout(() => void audio?.close(), 3600);
    } catch {
      void audio?.close();
    }
  }, []);

  React.useEffect(() => {
    if (!initializedRef.current) {
      if (splashShownInThisDocument) return;
      splashShownInThisDocument = true;
      initializedRef.current = true;
      setVisible(true);
    }

    void playBrandSting();
    const playOnInteraction = () => void playBrandSting();
    window.addEventListener("pointerdown", playOnInteraction, { once: true });
    window.addEventListener("keydown", playOnInteraction, { once: true });

    const exitTimer = window.setTimeout(() => setLeaving(true), 4700);
    const removeTimer = window.setTimeout(() => {
      setVisible(false);
    }, 5350);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(removeTimer);
      window.removeEventListener("pointerdown", playOnInteraction);
      window.removeEventListener("keydown", playOnInteraction);
    };
  }, [playBrandSting]);

  if (!visible) return null;

  return (
    <div className={`jokaflix-splash ${leaving ? "is-leaving" : ""}`} aria-label="Loading JokaFlix" onPointerDown={playBrandSting}>
      <div className="splash-paint-stage" aria-hidden="true">
        <div className="splash-logo-fragments">
          {Array.from({ length: 6 }).map((_, index) => (
            <span key={index} style={{ "--fragment-index": index } as React.CSSProperties}>
              <BrandMark size={260} priority />
            </span>
          ))}
        </div>
        <div className="splash-logo-complete">
          <BrandMark size={260} priority />
        </div>
        <span className="splash-brush-trail" />
      </div>
    </div>
  );
}
