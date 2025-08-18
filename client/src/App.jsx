import React, { useEffect, useState } from "react";
import NavBar from "./components/NavBar";
import EntryForm from "./components/EntryForm";
import EntryList from "./components/EntryList";

// Dynamically get the backend host (works on laptop and mobile)
const getBackendHost = () => {
  // Replace port 4000 if your backend uses another port
  const host = window.location.hostname; // laptop IP or localhost
  return `http://${host}:4000`;
};

function App() {
  const [entries, setEntries] = useState([]);
  const [search, setSearch] = useState("");
  const [view, setView] = useState("home"); // 'home' or 'addEntry'
  const [filteredEntries, setFilteredEntries] = useState([]);

  const API_BASE = getBackendHost();

  // Fetch all entries
  const fetchEntries = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/entries`);
      const data = await res.json();

      // Prepare entries: only those without exit_time
      const activeEntries = data
        .filter((e) => !e.exit_time)
        .map((e) => ({
          ...e,
          entryTime: e.entry_time,
          photo: e.photo_path,
        }));

      setEntries(data);
      setFilteredEntries(activeEntries);
    } catch (err) {
      console.error("Failed to fetch entries:", err);
    }
  };

  useEffect(() => {
    fetchEntries();
  }, []);

  // Add new entry
  const handleAddEntry = async (newEntry) => {
    try {
      const res = await fetch(`${API_BASE}/api/entries`, {
        method: "POST",
        body: newEntry, // FormData
      });

      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();

      setEntries([...entries, data]);
      setView("home");

      // Update filtered entries
      setFilteredEntries((prev) => [
        ...prev,
        {
          ...data,
          entryTime: data.entry_time,
          photo: data.photo_path,
        },
      ]);
    } catch (err) {
      console.error("Failed to add entry:", err);
    }
  };

  // Mark exit
  const handleMarkExit = async (id) => {
    try {
      await fetch(`${API_BASE}/api/entries/${id}/exit`, { method: "PATCH" });
      fetchEntries();
    } catch (err) {
      console.error("Failed to mark exit:", err);
    }
  };

  // Search function
  const handleSearch = () => {
    const searchLower = search.toLowerCase();
    const filtered = entries
      .filter((e) => !e.exit_time)
      .filter(
        (entry) =>
          entry.name.toLowerCase().includes(searchLower) ||
          (entry.rollNo && entry.rollNo.toLowerCase().includes(searchLower))
      )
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
      />

      <div className="max-w-5xl mx-auto p-6">
        {view === "home" && (
          <>
            {/* Search */}
            <div className="flex flex-col md:flex-row gap-2 mb-4">
              <input
                type="text"
                placeholder="Search by Name or Roll/ID"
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

            <EntryList entries={filteredEntries} onMarkExit={handleMarkExit} />
          </>
        )}

        {view === "addEntry" && <EntryForm onSubmitted={handleAddEntry} />}
      </div>
    </div>
  );
}

export default App;
