
// client/src/App.jsx

import React, { useEffect, useState } from "react";

import NavBar from "./components/NavBar";
import EntryForm from "./components/EntryForm";
import EntryList from "./components/EntryList";
import AdminLogin from "./components/AdminLogin";
import AddStudentForm from "./components/AddStudentForm";

const getBackendHost = () => {
  return `http://${window.location.hostname}:4000`;
};

function App() {
  const [entries, setEntries] = useState([]);
  const [search, setSearch] = useState("");
  const [view, setView] = useState("home");
  const [filteredEntries, setFilteredEntries] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);

  const API_BASE = getBackendHost();

  // -----------------------------------------
  // FETCH ATTENDANCE RECORDS
  // -----------------------------------------

  const fetchEntries = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/entries`);

      if (!res.ok) {
        throw new Error("Unable to fetch attendance records.");
      }

      const data = await res.json();

      setEntries(data);

      const activeEntries = data
        .filter((entry) => !entry.exit_time)
        .map((entry) => ({
          ...entry,
          entryTime: entry.entry_time,
          photo: entry.photo_path,
        }));

      setFilteredEntries(activeEntries);

    } catch (err) {
      console.error("Fetch entries error:", err);
    }
  };

  useEffect(() => {
    fetchEntries();
  }, []);

  // -----------------------------------------
  // MANUAL STAFF / VISITOR ENTRY
  // -----------------------------------------

  const handleAddEntry = async (formData) => {
    try {
      const res = await fetch(`${API_BASE}/api/entries`, {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Unable to record entry.");
      }

      await fetchEntries();

      setView("home");

    } catch (err) {
      console.error("Add entry error:", err);
      alert(err.message || "Failed to record entry.");
    }
  };

  // -----------------------------------------
  // STUDENT SCAN COMPLETED
  // -----------------------------------------

  const handleAttendanceRecorded = async () => {
    await fetchEntries();
  };

  // -----------------------------------------
  // MANUAL EXIT
  // -----------------------------------------

  const handleMarkExit = async (id) => {
    try {
      const res = await fetch(
        `${API_BASE}/api/entries/${id}/exit`,
        { method: "PATCH" }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Unable to mark exit.");
      }

      await fetchEntries();

    } catch (err) {
      console.error("Mark exit error:", err);
      alert(err.message);
    }
  };

  // -----------------------------------------
  // ADMIN LOGIN
  // -----------------------------------------

  const handleAdminLogin = async (username, password) => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setIsAdmin(true);
        setView("addStudent");
        alert("Admin login successful!");
      } else {
        alert(data.message || "Invalid username or password.");
      }

    } catch (err) {
      console.error("Admin login error:", err);
      alert("Unable to connect to the server.");
    }
  };

  // -----------------------------------------
  // SEARCH ACTIVE ENTRIES
  // -----------------------------------------

  const handleSearch = () => {
    const query = search.toLowerCase().trim();

    const filtered = entries
      .filter((entry) => !entry.exit_time)
      .filter((entry) => {
        return (
          (entry.name || "").toLowerCase().includes(query) ||
          (entry.admission_no || "").toLowerCase().includes(query) ||
          (entry.barcode || "").toLowerCase().includes(query) ||
          (entry.department || "").toLowerCase().includes(query)
        );
      })
      .map((entry) => ({
        ...entry,
        entryTime: entry.entry_time,
        photo: entry.photo_path,
      }));

    setFilteredEntries(filtered);
  };

  return (
    <div className="min-h-screen bg-gray-100">

      <NavBar
        view={view}
        onAddEntry={() => setView("addEntry")}
        onHome={() => setView("home")}
        onAdminLogin={() => setView("adminLogin")}
      />

      <div className="max-w-5xl mx-auto p-6">

        {view === "home" && (
          <>
            <div className="flex flex-col md:flex-row gap-2 mb-4">

              <input
                type="text"
                placeholder="Search by Name, Admission Number or Barcode"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="border p-2 rounded flex-1"
              />

              <button
                onClick={handleSearch}
                className="bg-blue-600 text-white px-4 py-2 rounded"
              >
                Search
              </button>

            </div>

            <EntryList
              entries={filteredEntries}
              onMarkExit={handleMarkExit}
            />
          </>
        )}

        {view === "addEntry" && (
          <EntryForm
            API_BASE={API_BASE}
            onSubmitted={handleAddEntry}
            onAttendanceRecorded={handleAttendanceRecorded}
          />
        )}

        {view === "adminLogin" && (
          <AdminLogin onLogin={handleAdminLogin} />
        )}

        {isAdmin && view === "addStudent" && (
          <AddStudentForm API_BASE={API_BASE} />
        )}

      </div>
    </div>
  );
}

export default App;
