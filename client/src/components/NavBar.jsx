import React from "react";
import logo from "../assets/logo.png"; // Add your logo here

function NavBar({ view, onAddEntry, onHome, onAdminLogin }) {
  return (
    <nav className="bg-gray-800 p-4 text-white shadow-md">
      <div className="max-w-6xl mx-auto flex justify-between items-center">
        {/* Left: Logo and Title */}
        <div className="flex items-center gap-2">
          <img src={logo} alt="Logo" className="h-8 w-8 object-cover" />
          <span className="text-lg font-semibold">SVNIT Gate Entry</span>
        </div>

        {/* Right: Buttons */}
        <div className="flex items-center gap-3">
          {/* Existing buttons */}
          {view === "home" ? (
            <button
              onClick={onAddEntry}
              className="bg-white text-blue-700 font-semibold px-4 py-2 rounded hover:bg-gray-200"
            >
              Add Entry
            </button>
          ) : (
            <button
              onClick={onHome}
              className="bg-white text-blue-700 font-semibold px-4 py-2 rounded hover:bg-gray-200"
            >
              Home
            </button>
          )}

          {/* ✅ New Admin Login button */}
          <button
            onClick={onAdminLogin}
            className="bg-blue-600 text-white font-semibold px-4 py-2 rounded hover:bg-blue-700"
          >
            Admin Login
          </button>
        </div>
      </div>
    </nav>
  );
}

export default NavBar;
