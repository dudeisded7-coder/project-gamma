import React from "react";
import { Link, useLocation } from "react-router-dom";
import { soundEngine } from "../utils/audio.js";

const RESOURCE_LINKS = [
  { to: "/notes", label: "Notes & Formula Sheets" },
  { to: "/coaching", label: "Coaching Modules" },
  { to: "/pyq", label: "Past Papers (PYQs)" },
  { to: "/tests", label: "Mock Test Series" },
  { to: "/drill", label: "CBT Drill & Quiz Arena" },
];

export function ResourceSubNav() {
  const location = useLocation();
  return (
    <nav className="resource-subnav" aria-label="Study archives navigation">
      {RESOURCE_LINKS.map((item) => {
        const isActive = location.pathname === item.to;
        return (
          <Link
            key={item.to}
            to={item.to}
            className={`resource-subnav-link ${isActive ? "is-active" : ""}`}
            aria-current={isActive ? "page" : undefined}
            onClick={() => soundEngine.playClick()}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
