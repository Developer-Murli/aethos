import { NavLink } from "react-router-dom";
import { ChevronLeft, Command, X } from "lucide-react";
import { NAVIGATION } from "../../config/navigation.config";
import { useAuth } from "../../hooks/useAuth";
import aethosLogoLight from "../../public/assets/ALogo1.png";
// import aethosLogoDark from "../../public/assets/ALogo2.png";

export default function Sidebar({
  collapsed,
  onToggle,
  mobileOpen,
  onMobileClose,
}) {
  const { role } = useAuth();
  const sections = NAVIGATION.filter((section) => section.roles.includes(role));

  return (
    <>
      {mobileOpen && (
        <button
          className="mobile-scrim"
          onClick={onMobileClose}
          aria-label="Close navigation"
        />
      )}
      <aside
        className={`sidebar ${collapsed ? "sidebar-collapsed" : ""} ${mobileOpen ? "sidebar-mobile-open" : ""}`}
      >
        <div className="brand-lockup">
          <div className="brand-identity">
            {!collapsed && (
              <div className="group relative inline-flex cursor-pointer items-center justify-center p-1">
                {/* 1. Ambient Coral + Lavender Aura (Wakes up on hover) */}
                <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#E87948]/40 via-[#E9E3F2]/10 to-[#DDE8DE]/10 opacity-40 blur-md transition-all duration-500 group-hover:scale-125 group-hover:opacity-90 dark:from-[#F18B5A]/35 dark:via-[#E9E3F2]/15 dark:to-[#DDE8DE]/15" />

                {/* 2. Rotating Technical Route Ring (Dashed Precision Orbit) */}
                <div className="absolute inset-0 rounded-full border border-dashed border-[#E87948]/60 transition-colors duration-300 group-hover:border-[#E87948] dark:border-[#F18B5A]/50 dark:group-hover:border-[#F18B5A]" />

                {/* 3. Tactile Inner Emblem Housing */}
                <div className="relative flex items-center justify-center rounded-full border border-[#252522]/15 bg-gradient-to-b from-[#FCFBF8] to-[#F4F1EB] p-1.5 shadow-[0_6px_16px_rgba(37,37,34,0.12),inset_0_1px_0_rgba(255,255,255,0.9)] transition-all duration-300 group-hover:-translate-y-0.5  dark:border-[#F2F0EA]/15 dark:shadow-[0_8px_20px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(242,240,234,0.5)] dark:group-hover:shadow-[0_10px_24px_rgba(241,139,90,0.1)]">
                  <img
                    src={aethosLogoLight}
                    alt="Aethos Logo"
                    className="size-6 w-auto rounded-full object-contain transition-transform duration-500 group-hover:rotate-2"
                  />

                  {/* 4. Live Gateway Node Dot */}
                  <span className="absolute -right-0.5 -bottom-0.5 flex size-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#E87948] opacity-75 dark:bg-[#F18B5A]" />
                    <span className="relative inline-flex size-2.5 rounded-full border-2 border-[#FCFBF8] bg-[#E87948] dark:border-[#202421] dark:bg-[#F18B5A]" />
                  </span>
                </div>
              </div>
            )}
          </div>
          <button
            className="sidebar-mobile-close icon-button"
            onClick={onMobileClose}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>
        <div className="workspace-chip">
          <span className="workspace-avatar">
            <Command size={15} />
          </span>
          {!collapsed && (
            <>
              <span>Management console</span>
              <span className="workspace-caret">⌄</span>
            </>
          )}
        </div>
        <nav className="sidebar-nav">
          {sections.map((section) => (
            <div className="nav-section" key={section.section}>
              {!collapsed && (
                <div className="nav-section-label">{section.section}</div>
              )}
              {section.items.map(({ label, to, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end
                  className={({ isActive }) =>
                    `nav-item ${isActive ? "nav-item-active" : ""}`
                  }
                  onClick={onMobileClose}
                  title={collapsed ? label : undefined}
                >
                  <Icon size={18} strokeWidth={1.9} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-status">
            <span className="pulse-dot" />
            {!collapsed && <span>Control plane workspace</span>}
          </div>
          <button
            className="collapse-toggle"
            onClick={onToggle}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <ChevronLeft size={17} className={collapsed ? "rotate-180" : ""} />
            {!collapsed && <span>Collapse sidebar</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
