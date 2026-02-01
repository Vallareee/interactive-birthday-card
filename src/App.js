import { useEffect, useRef, useState } from "react";
import PixelAnimator from "./PixelAnimator";
import Confetti from "./Confetti";

import cake1 from "./assets/cake1.png";
import cake2 from "./assets/cake2.png";
import cake3 from "./assets/cake3.png";

import cake100 from "./assets/100.png";
import cake80 from "./assets/80.png";
import cake60 from "./assets/60.png";
import cake40 from "./assets/40.png";
import cake20 from "./assets/20.png";

import birthdayText from "./assets/birthdaytext.png";
import birthdaySong from "./assets/bdayaudo.mp3";

import "./App.css";

export default function App() {
  /* ------------------ refs ------------------ */
  const audioRef = useRef(null);
  const micStreamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const rafRef = useRef(null);

  /* ------------------ state ------------------ */
  const [staticFrame, setStaticFrame] = useState(null);
  const [candleBlownOut, setCandleBlownOut] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [showPopup, setShowPopup] = useState(false);

  /* ------------------ helpers ------------------ */
  const pickStaticFrame = (rms) => {
    if (rms >= 0.18) return cake20;
    if (rms >= 0.13) return cake40;
    if (rms >= 0.09) return cake60;
    if (rms >= 0.05) return cake80;
    if (rms >= 0.02) return cake100;
    return null;
  };

  /* ------------------ mic logic ------------------ */
  const startMicMonitoring = async () => {
    if (micStreamRef.current || candleBlownOut) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;

      const AudioContext = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      await audioCtx.resume();

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;

      source.connect(analyser);
      analyserRef.current = analyser;

      const data = new Float32Array(analyser.fftSize);

      const loop = () => {
        analyser.getFloatTimeDomainData(data);

        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          sum += data[i] * data[i];
        }

        const rms = Math.sqrt(sum / data.length);
        const chosen = pickStaticFrame(rms);

        setStaticFrame((prev) => {
          if (prev === cake20) return prev; // 🔒 lock final frame
          if (prev === chosen) return prev;
          return chosen;
        });

        rafRef.current = requestAnimationFrame(loop);
      };

      rafRef.current = requestAnimationFrame(loop);
    } catch (err) {
      console.warn("Mic access failed:", err);
    }
  };

  const stopMicMonitoring = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;

    if (analyserRef.current) analyserRef.current.disconnect();
    analyserRef.current = null;

    if (audioCtxRef.current) audioCtxRef.current.close();
    audioCtxRef.current = null;

    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
  };

  /* ------------------ candle out trigger ------------------ */
  useEffect(() => {
    if (staticFrame === cake20 && !candleBlownOut) {
      setCandleBlownOut(true);
      stopMicMonitoring();
      setCelebrating(true);
    }
  }, [staticFrame, candleBlownOut]);

  /* ------------------ handlers ------------------ */
  const handleCakeClick = async () => {
    try {
      await audioRef.current.play(); // 🎵 start music
    } catch {
      console.log("Audio blocked until interaction");
    }

    startMicMonitoring(); // 🎤 ask for mic permission
  };

  /* ------------------ render ------------------ */
  return (
    <div className="App">
      <audio ref={audioRef} src={birthdaySong} loop />

      <div className="layout">
        <img
          src={birthdayText}
          alt="Happy Birthday"
          className="birthdayText"
          draggable={false}
        />

        <div className="cakeLoop">
          <div className="cakeFrame">
            {staticFrame ? (
              <PixelAnimator
                className="cake"
                frames={[staticFrame]}
                fps={3}
                scale={1}
                mode="img"
                onClick={handleCakeClick}
              />
            ) : (
              <PixelAnimator
                className="cake"
                frames={[cake1, cake2, cake3]}
                fps={3}
                scale={1}
                mode="img"
                onClick={handleCakeClick}
              />
            )}
          </div>
        </div>
      </div>

      {celebrating && (
        <Confetti
          pieces={48}
          duration={8000}
          onDone={() => {
            setCelebrating(false);
            setShowPopup(true); // 🎉 popup immediately after confetti
          }}
        />
      )}

      {showPopup && (
        <div
          className="popup-overlay"
          onClick={() => setShowPopup(false)}
          role="dialog"
        >
          <div className="popup-card">
            <img
              src={require("./assets/yourImage.png")}
              alt="Surprise"
              draggable={false}
            />
            <p className="popup-text">
              Happy Birthday dear friend 💖<br />
              May your year be as sweet as this cake🎂🎀✨<br />
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
