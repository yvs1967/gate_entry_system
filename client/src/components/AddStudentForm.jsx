
// client/src/components/AddStudentForm.jsx

import React, { useState } from "react";

export default function AddStudentForm({ API_BASE }) {
  const backend =
    API_BASE || `http://${window.location.hostname}:4000`;

  const initialData = {
    name: "",
    admission_no: "",
    department: "",
    degree: "",
    specialization: "",
    date_of_birth: "",
    blood_group: "",
    phone_no: "",
    email_id: "",
    home_address: "",
    barcode: "",
  };

  const [formData, setFormData] = useState(initialData);
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim() || !formData.admission_no.trim()) {
      alert("Name and admission number are required.");
      return;
    }

    if (!formData.barcode.trim()) {
      alert("Please enter the barcode printed on the student ID.");
      return;
    }

    const data = new FormData();

    Object.entries(formData).forEach(([key, value]) => {
      data.append(key, value.trim());
    });

    if (image) {
      data.append("image", image);
    }

    try {
      setLoading(true);

      const res = await fetch(`${backend}/api/students`, {
        method: "POST",
        body: data,
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || "Unable to add student.");
      }

      alert("Student added successfully!");

      setFormData(initialData);
      setImage(null);

      // Clear the file input.
      e.target.reset();

    } catch (err) {
      console.error("Add student error:", err);
      alert(err.message || "Error adding student.");
    } finally {
      setLoading(false);
    }
  };

  const labels = {
    name: "Full Name",
    admission_no: "Admission Number",
    department: "Department",
    degree: "Degree",
    specialization: "Specialization",
    date_of_birth: "Date of Birth",
    blood_group: "Blood Group",
    phone_no: "Phone Number",
    email_id: "Email ID",
    home_address: "Home Address",
    barcode: "Barcode Value",
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-lg mx-auto bg-white p-6 rounded shadow mt-10 flex flex-col gap-3"
    >
      <h2 className="text-xl font-bold text-center mb-2">
        Add Student Record
      </h2>

      {Object.keys(formData).map((key) => (
        <input
          key={key}
          name={key}
          value={formData[key]}
          onChange={handleChange}
          placeholder={labels[key]}
          className="border p-2 rounded"
          required={[
            "name",
            "admission_no",
            "barcode",
          ].includes(key)}
        />
      ))}

      <label className="font-medium">
        Student Photograph (Optional)
      </label>

      <input
        type="file"
        accept="image/*"
        onChange={(e) => setImage(e.target.files[0] || null)}
        className="border p-2 rounded"
      />

      <button
        type="submit"
        disabled={loading}
        className="bg-green-600 text-white p-2 rounded hover:bg-green-700 disabled:bg-gray-400"
      >
        {loading ? "Saving..." : "Submit Student Record"}
      </button>
    </form>
  );
}
