import React from "react";
import logo from "../assets/logo.png"; // Add your logo here

function NavBar({ view, onAddEntry, onHome }) {
  return (
    <nav className="bg-gray-800 p-4 text-white shadow-md">
      <div className="max-w-6xl mx-auto flex justify-between items-center">
        <div className="flex items-center gap-2">
          <img src={logo} alt="Logo" className="h-8 w-8 object-cover" />
          <span className="text-lg font-semibold">SVNIT Gate Entry</span>
        </div>
        <div>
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
        </div>
      </div>
    </nav>
  );
}

export default NavBar;