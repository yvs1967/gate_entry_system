import React from "react";

// Get current host dynamically (works for laptop and mobile)
const getHost = () => window.location.hostname;

function EntryList({ entries, onMarkExit }) {
  const host = getHost();

  // Card class for fixed width
  const cardClass =
    "bg-white shadow rounded p-4 flex flex-col w-full sm:w-[200px] md:w-[300px]";

  return (
    <div className="p-4 max-w-6xl mx-auto">
      <h2 className="text-2xl font-semibold mb-4">Current Entries</h2>

      {/* Mobile / Tablet Cards */}
      <div className="md:hidden flex flex-wrap justify-center gap-4">
        {entries.map((entry) => (
          <div key={entry.id} className={cardClass}>
            {entry.photo && (
              <img
                src={`http://${host}:4000/uploads/${entry.photo}`}
                alt="photo"
                className="w-full h-48 object-cover rounded mb-2"
              />
            )}
            <div className="flex flex-col gap-1">
              <span className="font-semibold">{entry.name}</span>
              {entry.rollNo && <span>Roll/ID: {entry.rollNo}</span>}
              {entry.purpose && <span>Purpose: {entry.purpose}</span>}
              {entry.destination && <span>Destination: {entry.destination}</span>}
              <span>Entry Time: {entry.entryTime}</span>
            </div>
            <button
              onClick={() => onMarkExit(entry.id)}
              className="mt-2 bg-green-600 text-white p-2 rounded"
            >
              Mark Exit
            </button>
          </div>
        ))}
      </div>

      {/* Desktop / Large Tablet Cards */}
      <div className="hidden md:flex md:flex-wrap md:justify-center gap-4 mt-4">
        {entries.map((entry) => (
          <div key={entry.id} className={cardClass}>
            {entry.photo && (
              <img
                src={`http://${host}:4000/uploads/${entry.photo}`}
                alt="photo"
                className="w-full h-48 object-cover rounded mb-2"
              />
            )}
            <div className="flex flex-col gap-1">
              <span className="font-semibold">{entry.name}</span>
              {entry.rollNo && <span>Roll/ID: {entry.rollNo}</span>}
              {entry.purpose && <span>Purpose: {entry.purpose}</span>}
              {entry.destination && <span>Destination: {entry.destination}</span>}
              <span>Entry Time: {entry.entryTime}</span>
            </div>
            <button
              onClick={() => onMarkExit(entry.id)}
              className="mt-2 bg-green-600 text-white p-2 rounded"
            >
              Mark Exit
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default EntryList;
