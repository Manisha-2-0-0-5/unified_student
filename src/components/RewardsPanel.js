import { useState } from "react";

function RewardsPanel({ engagement, canCheckIn, onDailyCheckIn, onRedeemReferral }) {
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");

  const handleRedeem = () => {
    const status = onRedeemReferral(code);
    if (status === "applied") { setMsg("Bonus points added!"); setCode(""); return; }
    if (status === "duplicate") { setMsg("Already used."); return; }
    setMsg("Invalid code.");
  };

  const level = Math.max(1, Math.floor(engagement.points / 100) + 1);

  return (
    <div className="sidebar-block">
      <span className="sidebar-label">Rewards</span>

      <div className="rewards-stats">
        <div className="rewards-stat">
          <span className="num">{engagement.points}</span>
          <span className="lbl">pts</span>
        </div>
        <div className="rewards-stat">
          <span className="num">{engagement.streak}</span>
          <span className="lbl">streak</span>
        </div>
        <div className="rewards-stat">
          <span className="num">L{level}</span>
          <span className="lbl">level</span>
        </div>
      </div>

      {engagement.badges.length > 0 && (
        <div className="badges">
          {engagement.badges.map((b) => <span key={b} className="badge">{b}</span>)}
        </div>
      )}

      <button className="checkin-btn" type="button" onClick={onDailyCheckIn} disabled={!canCheckIn}>
        {canCheckIn ? "Check in today  +25 pts" : "Checked in ✓"}
      </button>

      <div className="referral-row">
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Referral code"
        />
        <button type="button" onClick={handleRedeem}>Apply</button>
      </div>
      {msg && <p className="referral-msg">{msg}</p>}
    </div>
  );
}

export default RewardsPanel;
