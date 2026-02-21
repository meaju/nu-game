import { useState, useEffect, useCallback, useRef } from "react";

const TIMER_MAX = 15;

function generateQuestion() {
  const ops = ["+", "-", "×", "÷"];
  const op = ops[Math.floor(Math.random() * ops.length)];
  let a, b, answer;

  if (op === "+") { a = Math.floor(Math.random() * 50) + 1; b = Math.floor(Math.random() * 50) + 1; answer = a + b; }
  else if (op === "-") { a = Math.floor(Math.random() * 50) + 10; b = Math.floor(Math.random() * a) + 1; answer = a - b; }
  else if (op === "×") { a = Math.floor(Math.random() * 12) + 2; b = Math.floor(Math.random() * 12) + 2; answer = a * b; }
  else { b = Math.floor(Math.random() * 11) + 2; answer = Math.floor(Math.random() * 10) + 2; a = b * answer; }

  const wrongs = new Set();
  while (wrongs.size < 3) {
    const delta = Math.floor(Math.random() * 15) + 1;
    const wrong = Math.random() < 0.5 ? answer + delta : Math.max(1, answer - delta);
    if (wrong !== answer) wrongs.add(wrong);
  }
  const options = [...wrongs, answer].sort(() => Math.random() - 0.5);
  return { question: `${a} ${op} ${b}`, answer, options };
}

function formatScore(s) { return s.toString().padStart(4, "0"); }

export default function MathBlitz() {
  const [screen, setScreen] = useState("menu"); // menu | game | dead | board
  const [question, setQuestion] = useState(null);
  const [timeLeft, setTimeLeft] = useState(TIMER_MAX);
  const [totalScore, setTotalScore] = useState(0);
  const [flash, setFlash] = useState(null); // "correct" | "wrong"
  const [playerName, setPlayerName] = useState("");
  const [leaderboard, setLeaderboard] = useState([]);
  const [nameInput, setNameInput] = useState("");
  const [scoreSaved, setScoreSaved] = useState(false);
  const timerRef = useRef(null);
  const activeRef = useRef(false);

  const loadBoard = useCallback(async () => {
    try {
      const res = await window.storage.get("leaderboard", true);
      if (res) setLeaderboard(JSON.parse(res.value));
    } catch {}
  }, []);

  useEffect(() => { loadBoard(); }, [loadBoard]);

  const nextQuestion = useCallback(() => {
    setQuestion(generateQuestion());
    setTimeLeft(TIMER_MAX);
  }, []);

  const endGame = useCallback(() => {
    activeRef.current = false;
    clearInterval(timerRef.current);
    setScreen("dead");
    setScoreSaved(false);
  }, []);

  useEffect(() => {
    if (screen !== "game") return;
    activeRef.current = true;
    nextQuestion();
  }, [screen]);

  useEffect(() => {
    if (!question || screen !== "game") return;
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { clearInterval(timerRef.current); if (activeRef.current) endGame(); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [question]);

  const handleAnswer = (opt) => {
    if (!activeRef.current) return;
    if (opt === question.answer) {
      setTotalScore(s => s + timeLeft);
      setFlash("correct");
      setTimeout(() => { setFlash(null); nextQuestion(); }, 300);
    } else {
      setFlash("wrong");
      setTimeout(() => { setFlash(null); endGame(); }, 400);
    }
  };

  const saveScore = async () => {
    if (!nameInput.trim()) return;
    const name = nameInput.trim().slice(0, 12);
    setPlayerName(name);
    const entry = { name, score: totalScore, date: new Date().toLocaleDateString() };
    const newBoard = [...leaderboard, entry].sort((a, b) => b.score - a.score).slice(0, 10);
    setLeaderboard(newBoard);
    try { await window.storage.set("leaderboard", JSON.stringify(newBoard), true); } catch {}
    setScoreSaved(true);
  };

  const timerPct = (timeLeft / TIMER_MAX) * 100;
  const timerColor = timeLeft > 8 ? "#00ff88" : timeLeft > 4 ? "#ffcc00" : "#ff3355";

  return (
    <div style={{ minHeight: "100vh", background: "#0a0a0f", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Courier New', monospace", padding: "20px" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Black+Ops+One&family=Share+Tech+Mono&display=swap');
        * { box-sizing: border-box; }
        .btn-ans {
          background: transparent;
          border: 2px solid #333;
          color: #eee;
          font-family: 'Share Tech Mono', monospace;
          font-size: 1.6rem;
          padding: 18px;
          border-radius: 6px;
          cursor: pointer;
          transition: all 0.12s;
          position: relative;
          overflow: hidden;
        }
        .btn-ans:hover {
          border-color: #00ff88;
          color: #00ff88;
          background: rgba(0,255,136,0.07);
          transform: scale(1.04);
          box-shadow: 0 0 18px rgba(0,255,136,0.25);
        }
        .btn-ans:active { transform: scale(0.97); }
        .pulse { animation: pulse 0.3s ease; }
        @keyframes pulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.06)} }
        .shake { animation: shake 0.35s ease; }
        @keyframes shake { 0%,100%{transform:translateX(0)} 20%{transform:translateX(-8px)} 40%{transform:translateX(8px)} 60%{transform:translateX(-6px)} 80%{transform:translateX(6px)} }
        .fade-in { animation: fadeIn 0.4s ease forwards; }
        @keyframes fadeIn { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
        .scanline::after {
          content:''; position:fixed; top:0; left:0; right:0; bottom:0;
          background: repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.08) 2px, rgba(0,0,0,0.08) 4px);
          pointer-events:none; z-index:999;
        }
        .glow { text-shadow: 0 0 20px currentColor, 0 0 40px currentColor; }
        input.name-in {
          background: transparent; border: none; border-bottom: 2px solid #00ff88;
          color: #00ff88; font-family: 'Share Tech Mono', monospace; font-size: 1.2rem;
          padding: 8px 4px; outline: none; width: 200px; text-align: center; text-transform: uppercase;
        }
      `}</style>

      <div className="scanline" />

      {/* MENU */}
      {screen === "menu" && (
        <div className="fade-in" style={{ textAlign: "center", maxWidth: 440 }}>
          <div style={{ fontSize: "0.7rem", color: "#555", letterSpacing: "0.3em", marginBottom: 8 }}>MATH</div>
          <h1 style={{ fontFamily: "'Black Ops One', sans-serif", fontSize: "5rem", color: "#00ff88", margin: 0, lineHeight: 1, textShadow: "0 0 30px rgba(0,255,136,0.5)" }}>BLITZ</h1>
          <div style={{ color: "#555", fontSize: "0.75rem", letterSpacing: "0.2em", marginBottom: 40 }}>ARITHMETIC SURVIVAL</div>
          <div style={{ background: "#111", border: "1px solid #222", borderRadius: 8, padding: "20px 24px", marginBottom: 32, textAlign: "left" }}>
            {[["⚡", "Answer fast — score = seconds left"],["➕", "All 4 operations: + − × ÷"],["💀", "Wrong answer = instant death"],["🔥", "Scores stack — how high can you go?"]].map(([icon, txt]) => (
              <div key={txt} style={{ color: "#888", fontSize: "0.85rem", marginBottom: 10, display: "flex", gap: 10 }}>
                <span>{icon}</span><span>{txt}</span>
              </div>
            ))}
          </div>
          <button onClick={() => setScreen("game")} style={{ background: "#00ff88", color: "#0a0a0f", border: "none", fontFamily: "'Black Ops One', sans-serif", fontSize: "1.3rem", padding: "16px 48px", borderRadius: 6, cursor: "pointer", letterSpacing: "0.1em", boxShadow: "0 0 30px rgba(0,255,136,0.4)", transition: "all 0.15s" }}
            onMouseEnter={e => e.target.style.boxShadow = "0 0 50px rgba(0,255,136,0.7)"}
            onMouseLeave={e => e.target.style.boxShadow = "0 0 30px rgba(0,255,136,0.4)"}>
            START
          </button>
          <div style={{ marginTop: 20 }}>
            <button onClick={() => { loadBoard(); setScreen("board"); }} style={{ background: "transparent", border: "1px solid #333", color: "#555", fontFamily: "'Share Tech Mono', monospace", fontSize: "0.8rem", padding: "8px 24px", borderRadius: 4, cursor: "pointer", letterSpacing: "0.1em" }}>LEADERBOARD</button>
          </div>
        </div>
      )}

      {/* GAME */}
      {screen === "game" && question && (
        <div style={{ width: "100%", maxWidth: 460, textAlign: "center" }}>
          {/* Header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
            <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "0.75rem", color: "#555", letterSpacing: "0.15em" }}>SCORE</div>
            <div style={{ fontFamily: "'Black Ops One', sans-serif", fontSize: "1.8rem", color: "#00ff88", textShadow: "0 0 15px rgba(0,255,136,0.5)" }}>{formatScore(totalScore)}</div>
          </div>

          {/* Timer bar */}
          <div style={{ background: "#111", borderRadius: 4, height: 6, marginBottom: 8, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${timerPct}%`, background: timerColor, transition: "width 1s linear, background 0.5s", boxShadow: `0 0 10px ${timerColor}` }} />
          </div>
          <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: "0.8rem", color: timerColor, textAlign: "right", marginBottom: 32, transition: "color 0.5s" }}>{timeLeft}s</div>

          {/* Question */}
          <div className={flash === "correct" ? "pulse" : flash === "wrong" ? "shake" : ""}
            style={{ background: "#111", border: `2px solid ${flash === "correct" ? "#00ff88" : flash === "wrong" ? "#ff3355" : "#1e1e2e"}`, borderRadius: 10, padding: "28px 20px", marginBottom: 28, transition: "border-color 0.15s" }}>
            <div style={{ fontFamily: "'Black Ops One', sans-serif", fontSize: "2.8rem", color: flash === "correct" ? "#00ff88" : flash === "wrong" ? "#ff3355" : "#ffffff", transition: "color 0.15s", letterSpacing: "0.05em" }}>
              {question.question} = <span style={{ color: "#555" }}>?</span>
            </div>
          </div>

          {/* Options */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {question.options.map((opt, i) => (
              <button key={i} className="btn-ans" onClick={() => handleAnswer(opt)}>{opt}</button>
            ))}
          </div>
        </div>
      )}

      {/* DEAD */}
      {screen === "dead" && (
        <div className="fade-in" style={{ textAlign: "center", maxWidth: 420 }}>
          <div style={{ fontFamily: "'Black Ops One', sans-serif", fontSize: "3.5rem", color: "#ff3355", textShadow: "0 0 30px rgba(255,51,85,0.6)", marginBottom: 8 }}>DEAD</div>
          <div style={{ color: "#555", fontSize: "0.75rem", letterSpacing: "0.2em", marginBottom: 32 }}>GAME OVER</div>
          <div style={{ background: "#111", border: "1px solid #1e1e2e", borderRadius: 10, padding: "24px", marginBottom: 28 }}>
            <div style={{ color: "#555", fontSize: "0.7rem", letterSpacing: "0.2em", marginBottom: 6 }}>FINAL SCORE</div>
            <div style={{ fontFamily: "'Black Ops One', sans-serif", fontSize: "4rem", color: "#00ff88", textShadow: "0 0 25px rgba(0,255,136,0.5)" }}>{totalScore}</div>
          </div>

          {!scoreSaved ? (
            <div style={{ marginBottom: 28 }}>
              <div style={{ color: "#666", fontSize: "0.8rem", letterSpacing: "0.15em", marginBottom: 12 }}>ENTER YOUR NAME</div>
              <input className="name-in" value={nameInput} onChange={e => setNameInput(e.target.value.toUpperCase())} onKeyDown={e => e.key === "Enter" && saveScore()} placeholder="PLAYER" maxLength={12} autoFocus />
              <br /><br />
              <button onClick={saveScore} style={{ background: "#00ff88", color: "#0a0a0f", border: "none", fontFamily: "'Black Ops One', sans-serif", fontSize: "1rem", padding: "12px 36px", borderRadius: 6, cursor: "pointer" }}>SAVE TO BOARD</button>
            </div>
          ) : (
            <div style={{ color: "#00ff88", fontSize: "0.85rem", marginBottom: 28, letterSpacing: "0.15em" }}>✓ SCORE SAVED</div>
          )}

          <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
            <button onClick={() => { setTotalScore(0); setScreen("game"); }} style={{ background: "#ff3355", color: "#fff", border: "none", fontFamily: "'Black Ops One', sans-serif", fontSize: "1rem", padding: "12px 28px", borderRadius: 6, cursor: "pointer" }}>RETRY</button>
            <button onClick={() => { loadBoard(); setScreen("board"); }} style={{ background: "transparent", border: "1px solid #333", color: "#888", fontFamily: "'Share Tech Mono', monospace", fontSize: "0.85rem", padding: "12px 24px", borderRadius: 6, cursor: "pointer" }}>BOARD</button>
            <button onClick={() => setScreen("menu")} style={{ background: "transparent", border: "1px solid #222", color: "#555", fontFamily: "'Share Tech Mono', monospace", fontSize: "0.85rem", padding: "12px 24px", borderRadius: 6, cursor: "pointer" }}>MENU</button>
          </div>
        </div>
      )}

      {/* LEADERBOARD */}
      {screen === "board" && (
        <div className="fade-in" style={{ width: "100%", maxWidth: 420 }}>
          <div style={{ textAlign: "center", marginBottom: 28 }}>
            <div style={{ fontFamily: "'Black Ops One', sans-serif", fontSize: "2.2rem", color: "#ffcc00", textShadow: "0 0 20px rgba(255,204,0,0.4)" }}>LEADERBOARD</div>
            <div style={{ color: "#555", fontSize: "0.7rem", letterSpacing: "0.2em" }}>GLOBAL TOP 10</div>
          </div>
          <div style={{ background: "#0d0d15", border: "1px solid #1a1a2a", borderRadius: 10, overflow: "hidden", marginBottom: 24 }}>
            {leaderboard.length === 0 ? (
              <div style={{ padding: 40, textAlign: "center", color: "#333", fontSize: "0.85rem", letterSpacing: "0.1em" }}>NO SCORES YET</div>
            ) : leaderboard.map((entry, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: i < leaderboard.length - 1 ? "1px solid #111" : "none", background: i === 0 ? "rgba(255,204,0,0.05)" : "transparent" }}>
                <div style={{ fontFamily: "'Black Ops One', sans-serif", fontSize: "1.1rem", color: i === 0 ? "#ffcc00" : i === 1 ? "#aaa" : i === 2 ? "#cd7f32" : "#333", width: 32 }}>{i + 1}</div>
                <div style={{ flex: 1, fontFamily: "'Share Tech Mono', monospace", fontSize: "0.9rem", color: entry.name === playerName ? "#00ff88" : "#ccc", letterSpacing: "0.05em" }}>{entry.name}</div>
                <div style={{ fontFamily: "'Black Ops One', sans-serif", fontSize: "1.2rem", color: i === 0 ? "#ffcc00" : "#888" }}>{formatScore(entry.score)}</div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
            <button onClick={() => { setTotalScore(0); setScreen("game"); }} style={{ background: "#00ff88", color: "#0a0a0f", border: "none", fontFamily: "'Black Ops One', sans-serif", fontSize: "1rem", padding: "12px 28px", borderRadius: 6, cursor: "pointer" }}>PLAY</button>
            <button onClick={() => setScreen("menu")} style={{ background: "transparent", border: "1px solid #222", color: "#555", fontFamily: "'Share Tech Mono', monospace", fontSize: "0.85rem", padding: "12px 24px", borderRadius: 6, cursor: "pointer" }}>MENU</button>
          </div>
        </div>
      )}
    </div>
  );
}
