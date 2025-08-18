import React from "react";

function SearchBar({ search, setSearch, typeFilter, setTypeFilter, onSearch }) {
  return (
    <div className="flex flex-col md:flex-row gap-2 mb-4">
      {/* Name / RollNo Search */}
      <input
        type="text"
        placeholder="Search by name or Roll/ID"
        className="border p-2 rounded flex-1"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {/* Type Filter */}
      {/* <select
        className="border p-2 rounded"
        value={typeFilter}
        onChange={(e) => setTypeFilter(e.target.value)}
      >
        <option value="">All</option>
        <option value="student">Student</option>
        <option value="staff">Staff</option>
        <option value="visitor">Visitor</option>
      </select> */}

      {/* Search Button */}
      <button
        onClick={onSearch}
        className="bg-blue-600 text-white px-4 py-2 rounded"
      >
        Search
      </button>
    </div>
  );
}

export default SearchBar;
