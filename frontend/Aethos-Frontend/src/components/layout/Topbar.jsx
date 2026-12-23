import { useNavigate } from "react-router-dom";
import { Activity, ChevronDown, LogOut, Menu, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { healthClient } from "../../services/api/apiClient";
import { useAuth } from "../../hooks/useAuth";
import { ROLE_LABELS } from "../../config/roles";
import { initials } from "../../utils/formatters";
import ThemeToggleButton from "../ui/ThemeToggleButton";

export default function Topbar({ onMenuClick }) {
  const { userName, role, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [health, setHealth] = useState("checking");

  useEffect(() => {
    let active = true;
    healthClient
      .get("/health")
      .then(({ data }) => {
        if (active)
          setHealth(
            data?.serviceStatus === "UP" && data?.dbStatus === "UP"
              ? "healthy"
              : "degraded",
          );
      })
      .catch(() => {
        if (active) setHealth("offline");
      });
    return () => {
      active = false;
    };
  }, []);

  const healthLabel =
    health === "healthy"
      ? "API service healthy"
      : health === "degraded"
        ? "API service degraded"
        : health === "offline"
          ? "API service unreachable"
          : "Checking API service";

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          className="mobile-menu icon-button"
          onClick={onMenuClick}
          aria-label="Open navigation"
        >
          <Menu size={20} />
        </button>
        <div className="breadcrumb">
          <span>Aethos</span>
          <span className="breadcrumb-separator">/</span>
          <strong>
            {role === "PLATFORM_ADMIN"
              ? "Platform workspace"
              : "Tenant workspace"}
          </strong>
        </div>
      </div>
      <div className="topbar-right">
        <ThemeToggleButton />
        <div className={`service-health health-${health}`} title={healthLabel}>
          <span className="health-dot" />
          <Activity size={14} />
          <span>
            {health === "checking"
              ? "Checking API"
              : health === "healthy"
                ? "API healthy"
                : health === "degraded"
                  ? "API degraded"
                  : "API offline"}
          </span>
        </div>
        <div className="profile-wrap">
          <button
            className="profile-trigger"
            onClick={() => setMenuOpen((value) => !value)}
          >
            <span className="avatar">{initials(userName || "GK")}</span>
            <span className="profile-copy">
              <strong>{userName || "Administrator"}</strong>
              <small>{ROLE_LABELS[role] || role}</small>
            </span>
            <ChevronDown size={15} />
          </button>
          {menuOpen && (
            <>
              <button
                className="menu-dismiss"
                onClick={() => setMenuOpen(false)}
                aria-label="Close account menu"
              />
              <div className="profile-menu">
                <div className="profile-menu-user">
                  <ShieldCheck size={16} />
                  <span>Authenticated session</span>
                </div>
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    logout();
                    navigate("/login", { replace: true, state: null });
                  }}
                >
                  <LogOut size={16} />
                  Sign out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
