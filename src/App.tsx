import { useEffect, useRef, useState } from "react";
import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm";
const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const LIP_POINTS = [0,13,14,17,61,78,80,81,82,87,88,95,146,178,181,185,191,267,291,308,310,311,312,317,318,324,375,402,405,409,415];

export default function App() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const modelRef = useRef<FaceLandmarker | null>(null);
  const rafRef = useRef<number | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [faceFound, setFaceFound] = useState(false);
  const [mouthRatio, setMouthRatio] = useState<number | null>(null);
  const [status, setStatus] = useState("Camera stopped");
  const [error, setError] = useState("");
  const [modelReady, setModelReady] = useState(false);
  const [text, setText] = useState("Hello. I need help.");
  const [language, setLanguage] = useState("en-IN");

  const stopCamera = () => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
    setFaceFound(false);
    setMouthRatio(null);
    setStatus("Camera stopped");
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx && canvasRef.current) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
  };

  useEffect(() => () => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    modelRef.current?.close();
  }, []);

  const startCamera = async () => {
    setError("");
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera API unavailable. Open this site over HTTPS in a supported browser.");
      }
      setStatus("Loading face model…");
      if (!modelRef.current) {
        const vision = await FilesetResolver.forVisionTasks(WASM_URL);
        modelRef.current = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: "GPU" },
          runningMode: "VIDEO",
          numFaces: 1
        });
      }
      setModelReady(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } }
      });
      streamRef.current = stream;
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();
      setCameraOn(true);
      setStatus("Camera active — position your face in the frame");
      let previousTime = -1;
      const canvas = canvasRef.current!;
      const ctx = canvas.getContext("2d")!;
      const loop = () => {
        const v = videoRef.current;
        if (!v || !modelRef.current || v.readyState < 2) {
          rafRef.current = requestAnimationFrame(loop);
          return;
        }
        if (v.currentTime !== previousTime) {
          previousTime = v.currentTime;
          const result = modelRef.current.detectForVideo(v, performance.now());
          canvas.width = v.videoWidth || 640;
          canvas.height = v.videoHeight || 480;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          const face = result.faceLandmarks?.[0];
          if (face) {
            setFaceFound(true);
            const upper = face[13], lower = face[14], left = face[78], right = face[308];
            const width = Math.hypot(right.x-left.x, right.y-left.y);
            setMouthRatio(width > 0 ? Math.hypot(lower.x-upper.x, lower.y-upper.y)/width : 0);
            ctx.fillStyle = "#8af0cd";
            for (const i of LIP_POINTS) {
              const p = face[i];
              if (!p) continue;
              ctx.beginPath();
              ctx.arc(p.x*canvas.width, p.y*canvas.height, 3, 0, Math.PI*2);
              ctx.fill();
            }
          } else {
            setFaceFound(false);
            setMouthRatio(null);
          }
        }
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    } catch (e) {
      stopCamera();
      setError(e instanceof Error ? e.message : String(e));
      setStatus("Could not start camera");
    }
  };

  const speak = () => {
    if (!("speechSynthesis" in window)) {
      setError("Text-to-Speech is not supported by this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language;
    window.speechSynthesis.speak(utterance);
  };

  return <main className="shell">
    <header className="topbar"><div className="mark">TS</div><div><b>THEO <span>SILENT VOICE</span></b><small>Camera-based assistive communication research</small></div><code>v0.1</code></header>
    <section className="hero"><p className="eyebrow">PHASE 1 · VISUAL INPUT PROTOTYPE</p><h1>Communication,<br/><em>without sound.</em></h1><p>Track facial landmarks and test spoken output. This prototype does not yet decode silent words.</p></section>
    <section className="layout">
      <div className="panel">
        <div className="panelhead"><b>CAMERA INPUT</b><span className={cameraOn ? "live" : ""}>{status}</span></div>
        <div className="frame">
          <video ref={videoRef} playsInline muted className={cameraOn ? "visible" : "hidden"} />
          <canvas ref={canvasRef} />
          {!cameraOn && <div className="placeholder"><strong>◎</strong><b>Camera preview</b><small>Allow camera access to begin</small></div>}
        </div>
        <div className="actions">{!cameraOn ? <button onClick={startCamera}>Start camera</button> : <button className="secondary" onClick={stopCamera}>Stop camera</button>}<small>Video is processed in the browser; it is not uploaded or saved by this app.</small></div>
      </div>
      <aside className="panel stats"><p className="eyebrow">LIVE ANALYSIS</p><div><small>Face tracking</small><b className={faceFound ? "good" : ""}>{faceFound ? "Detected" : "Not detected"}</b></div><div><small>Mouth opening ratio</small><b>{mouthRatio === null ? "—" : mouthRatio.toFixed(3)}</b></div><div><small>Vision model</small><b>{modelReady ? "Ready" : "Not loaded"}</b></div><p className="notice">Landmarks are geometric measurements, not recognised words. A trained sequence classifier is a later milestone.</p></aside>
    </section>
    <section className="panel speech"><p className="eyebrow">SPEECH OUTPUT TEST</p><h2>Text to voice</h2><textarea value={text} onChange={e=>setText(e.target.value)} rows={3}/><div className="actions"><select value={language} onChange={e=>setLanguage(e.target.value)}><option value="en-IN">English (India)</option><option value="hi-IN">हिन्दी</option></select><button onClick={speak}>▶ Speak</button></div><small>Uses voices installed on your browser or device. Availability varies.</small></section>
    {error && <div className="error" role="alert">{error}</div>}
    <footer>THEO Silent Voice · Experimental prototype · Local-first · Consent-based · No medical claims</footer>
  </main>;
}