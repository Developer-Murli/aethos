import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../../../hooks/useAuth";
import { getApiError } from "../../../services/api/apiError";
import { getHomePath, getPostLoginPath } from "../../../config/access.config";
import ThemeToggleButton from "../../../components/ui/ThemeToggleButton";
import aethosLogo from "../../../public/assets/ALogo2.png";

export default function LoginPage() {
  const { isAuthenticated, role, setAuthFromLogin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) return <Navigate to={getHomePath(role)} replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    if (!username.trim() || !password) {
      toast.error("Enter your username and password to continue.");
      return;
    }
    setSubmitting(true);
    try {
      const session = await setAuthFromLogin({
        username: username.trim(),
        password,
      });
      if (!["PLATFORM_ADMIN", "TENANT_ADMIN"].includes(session.role)) {
        logout();
        toast.error(
          "This account is a service identity and cannot access the management dashboard.",
        );
        return;
      }
      toast.success(`Welcome back, ${username.trim()}.`);
      // Only restore a requested URL when it belongs to this user's role.
      // The saved `from` location can come from the previous user's session.
      const destination = getPostLoginPath(location.state?.from, session.role);
      navigate(destination, { replace: true, state: null });
    } catch (error) {
      toast.error(
        getApiError(error, "Unable to sign in. Check your credentials."),
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-screen">
      <div className="login-ambient ambient-one" />
      <div className="login-ambient ambient-two" />
      <div className="login-layout">
        <motion.section
          className="login-story"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45 }}
        >
          {/* <div className="login-brand">
            <img src={aethosLogo} alt="Aethos" className="aethos-login-logo" />
            <span className="aethos-login-caption">API MANAGEMENT PLATFORM</span>
          </div> */}

          <div>
            <img src={aethosLogo} alt="Aethos Logo" className="h-9 w-auto" />
          </div>

          <div className="story-content">
            <span className="story-tag">
              <Sparkles size={14} /> ONE CONTROL PLANE. EVERY ROUTE.
            </span>
            <h1>
              Bring your APIs
              <br />
              under <em>control.</em>
            </h1>
            <p>
              A thoughtful command center for the services, routes and policies
              that power your platform.
            </p>
            <div className="story-visual">
              <div className="orbit orbit-a" />
              <div className="orbit orbit-b" />
              <div className="orbit-core">
                <ShieldCheck size={36} />
              </div>
              <span className="orbit-node node-a">
                <KeyRound size={16} />
              </span>
              <span className="orbit-node node-b">
                <Fingerprint size={16} />
              </span>
              <span className="orbit-node node-c">
                <Sparkles size={16} />
              </span>
            </div>
          </div>
          <div className="login-footer">
            <span>© {new Date().getFullYear()} Aethos</span>
            <span>SECURE MANAGEMENT ACCESS</span>
          </div>
        </motion.section>
        <motion.section
          className="login-card"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.45 }}
        >
          <div className="login-card-top">
            <div className="login-card-tools">
              <ThemeToggleButton className="login-theme-toggle" />
              <span className="login-pill">
                <span className="pulse-dot" /> SECURE SIGN IN
              </span>
            </div>
            <div className="mobile-login-mark">
              <ShieldCheck size={21} />
            </div>
          </div>
          <div className="login-heading">
            <h2>Welcome back</h2>
            <p>Sign in to access your management workspace.</p>
          </div>
          <form onSubmit={handleSubmit} className="login-form">
            <label className="form-field">
              <span className="form-label">Username</span>
              <div className="input-with-icon">
                <Fingerprint size={17} />
                <input
                  autoComplete="username"
                  autoFocus
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="Enter your username"
                />
              </div>
            </label>
            <label className="form-field">
              <span className="form-label">Password</span>
              <div className="input-with-icon">
                <KeyRound size={17} />
                <input
                  autoComplete="current-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>
            <button
              type="submit"
              className="login-submit"
              disabled={submitting}
            >
              {submitting ? "Signing you in…" : "Continue to workspace"}
              <ArrowRight size={17} />
            </button>
          </form>
          <div className="login-security-note">
            <ShieldCheck size={16} />
            <span>
              Your session is secured with a short-lived JWT access token.
            </span>
          </div>
          <div className="login-card-bottom">
            Need access? Contact your Aethos platform administrator.
          </div>
        </motion.section>
      </div>
    </div>
  );
}
