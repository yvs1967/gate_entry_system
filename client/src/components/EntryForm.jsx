import React, { useState } from "react";
import axios from "axios";

export default function EntryForm({ onSubmitted }) {
  const [formData, setFormData] = useState({
    name: "",
    rollNo: "",
    type: "Student",
    purpose: "",
    destination: "",
    usingVehicle: false,
    vehicleNo: "",
    vehicleType: "Two-Wheeler",
  });
  const [photo, setPhoto] = useState(null);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation
    if (!photo) {
      alert("Please upload a photo.");
      return;
    }
    if (formData.usingVehicle) {
      if (!formData.vehicleNo.trim() || !formData.vehicleType.trim()) {
        alert("Vehicle number and type are required when using a vehicle.");
        return;
      }
    }

    const data = new FormData();
    for (const key in formData) {
      data.append(key, formData[key]);
    }
    data.append("photo", photo);

    try {
      if (onSubmitted) {
        await onSubmitted(data); // call parent function to submit & redirect
      } else {
        // fallback: direct POST
        await axios.post("http://localhost:4000/api/entries", data, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      // Reset form
      setFormData({
        name: "",
        rollNo: "",
        type: "Student",
        purpose: "",
        destination: "",
        usingVehicle: false,
        vehicleNo: "",
        vehicleType: "Two-Wheeler",
      });
      setPhoto(null);
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.error || "Error recording entry");
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 w-full max-w-md mx-auto p-4 sm:p-6 border rounded shadow bg-white"
    >
      <h2 className="text-xl font-bold text-center sm:text-left">Entry Form</h2>

      <input
        name="name"
        value={formData.name}
        onChange={handleChange}
        placeholder="Full Name"
        className="border p-2 rounded w-full"
        required
      />

      <input
        name="rollNo"
        value={formData.rollNo}
        onChange={handleChange}
        placeholder="Roll No / ID"
        className="border p-2 rounded w-full"
        required
      />

      <select
        name="type"
        value={formData.type}
        onChange={handleChange}
        className="border p-2 rounded w-full"
      >
        <option>Student</option>
        <option>Staff</option>
        <option>Visitor</option>
      </select>

      <input
        name="purpose"
        value={formData.purpose}
        onChange={handleChange}
        placeholder="Purpose"
        className="border p-2 rounded w-full"
        required
      />

      <input
        name="destination"
        value={formData.destination}
        onChange={handleChange}
        placeholder="Destination (Where going)"
        className="border p-2 rounded w-full"
        required
      />

      <input
        type="file"
        accept="image/*"
        onChange={(e) => setPhoto(e.target.files[0])}
        className="border p-2 rounded w-full"
        required
      />

      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          name="usingVehicle"
          checked={formData.usingVehicle}
          onChange={handleChange}
        />
        Using a Vehicle?
      </label>

      {formData.usingVehicle && (
        <div className="flex flex-col gap-2 border p-2 rounded bg-gray-50">
          <input
            name="vehicleNo"
            value={formData.vehicleNo}
            onChange={handleChange}
            placeholder="Vehicle Number"
            className="border p-2 rounded w-full"
            required
          />
          <select
            name="vehicleType"
            value={formData.vehicleType}
            onChange={handleChange}
            className="border p-2 rounded w-full"
          >
            <option>Two-Wheeler</option>
            <option>Four-Wheeler</option>
            <option>Bicycle</option>
            <option>Other</option>
          </select>
        </div>
      )}

      <button
        type="submit"
        className="bg-blue-500 text-white p-2 rounded w-full hover:bg-blue-600 transition"
      >
        Submit Entry
      </button>
    </form>
  );
}
