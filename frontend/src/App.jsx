import React, { useState, useEffect } from "react";
import Onboarding from "./components/Onboarding.jsx";
import Chat from "./components/Chat.jsx";
import "./App.css";

export default function App() {
  const [phase, setPhase] = useState("onboarding"); // "onboarding" | "chat"
  const [userProfile, setUserProfile] = useState(null);

  // 로컬 스토리지에서 기존 프로필 불러오기
  useEffect(() => {
    const saved = localStorage.getItem("stylist_profile");
    if (saved) {
      try {
        const profile = JSON.parse(saved);
        setUserProfile(profile);
        setPhase("chat");
      } catch (e) {
        // 무시
      }
    }
  }, []);

  const handleOnboardingComplete = (profile) => {
    setUserProfile(profile);
    localStorage.setItem("stylist_profile", JSON.stringify(profile));
    setPhase("chat");
  };

  const handleResetProfile = () => {
    localStorage.removeItem("stylist_profile");
    setUserProfile(null);
    setPhase("onboarding");
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-inner">
          <div className="logo">
            <span className="logo-icon">✦</span>
            <span className="logo-text">핏미</span>
          </div>
          {phase === "chat" && (
            <div className="header-actions">
              <span className="profile-badge">내 체형 프로필 완성</span>
              <button className="reset-btn" onClick={handleResetProfile}>
                프로필 재설정
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="app-main">
        {phase === "onboarding" ? (
          <Onboarding onComplete={handleOnboardingComplete} />
        ) : (
          <Chat userProfile={userProfile} />
        )}
      </main>
    </div>
  );
}
