// client/src/components/EntryForm.jsx

import React, { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { BarcodeFormat, DecodeHintType } from "@zxing/library";

// Allow alphanumeric IDs (5 to 15 characters, no punctuation/symbols)
const VALID_ID_REGEX = /^[A-Z0-9]{5,15}$/;

export default function EntryForm({
  onSubmitted,
  onAttendanceRecorded,
  API_BASE,
}) {
  const backend = API_BASE || `http://${window.location.hostname}:4000`;
  const [scanning, setScanning] = useState(false);
  const [scanLoading, setScanLoading] = useState(false);
  const [liveStatus, setLiveStatus] = useState("");
  const [scannedBarcode, setScannedBarcode] = useState("");
  const [scanResult, setScanResult] = useState(null);
  const [scanError, setScanError] = useState("");

  const scanLock = useRef(false);
  const videoRef = useRef(null);
  const controlsRef = useRef(null);
  const manualInputRef = useRef(null);

  const [formData, setFormData] = useState({
    name: "",
    person_category: "Visitor",
    department: "",
    purpose: "",
    destination: "",
    gate: "",
    host_name: "",
    is_existing_vehicle: false,
    vehicle_number: "",
    vehicle_make: "",
    vehicle_color: "",
    vehicle_type: "Two-Wheeler",
    notes: "",
  });

  const [photo, setPhoto] = useState(null);
  const [vehiclePhoto, setVehiclePhoto] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value, checked, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // -----------------------------------------
  // STUDENT BARCODE LOOKUP & ATTENDANCE
  // -----------------------------------------

  const handleBarcode = async (barcode) => {
    if (!barcode || scanLock.current) return;

    const cleanBarcode = barcode.trim().toUpperCase();
    if (!cleanBarcode) return;

    scanLock.current = true;
    setScannedBarcode(cleanBarcode);
    setLiveStatus(`Read ${cleanBarcode} — fetching student details...`);
    setScanLoading(true);
    setScanError("");
    setScanResult(null);

    try {
      const res = await fetch(`${backend}/api/entries/scan`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ barcode: cleanBarcode }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.error || `Server returned error ${res.status}`
        );
      }

      setScanResult(data);
      setScanning(false);
      setLiveStatus("");

      if (onAttendanceRecorded) {
        await onAttendanceRecorded(data);
      }
    } catch (err) {
      console.error("Barcode attendance error:", err);
      setScanning(false);
      setLiveStatus("");
      setScanError(`Scanned ID: ${cleanBarcode} — ${err.message}`);
    } finally {
      setScanLoading(false);
      scanLock.current = false;
    }
  };

  // -----------------------------------------
  // 1. LIVE CAMERA SCANNER (@zxing/browser)
  // -----------------------------------------

  useEffect(() => {
    if (!scanning) return;

    let isMounted = true;
    setLiveStatus("Camera active — hold barcode 15–25 cm away...");

    const hints = new Map();
    hints.set(DecodeHintType.POSSIBLE_FORMATS, [
      BarcodeFormat.CODE_128,
      BarcodeFormat.CODE_39,
    ]);
    hints.set(DecodeHintType.TRY_HARDER, true);

    const codeReader = new BrowserMultiFormatReader(hints, {
      delayBetweenScanAttempts: 100,
    });

    codeReader
      .decodeFromConstraints(
        {
          video: {
            facingMode: "environment",
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        },
        videoRef.current,
        (result, err, controls) => {
          controlsRef.current = controls;
          if (!isMounted || scanLock.current) return;

          if (result) {
            const cleanCode = result.getText().trim().toUpperCase();

            if (!VALID_ID_REGEX.test(cleanCode)) {
              setLiveStatus(`Adjust angle/lighting (partial read: ${cleanCode})`);
              return;
            }

            controls.stop();
            handleBarcode(cleanCode);
          }
        }
      )
      .catch((err) => {
        console.error("Camera start failed:", err);
        if (isMounted) {
          setScanError(
            `Camera error: ${err?.message || err}. Use Photo Upload or Manual Input above.`
          );
          setScanning(false);
          setLiveStatus("");
        }
      });

    return () => {
      isMounted = false;
      if (controlsRef.current) {
        controlsRef.current.stop();
        controlsRef.current = null;
      }
    };
  }, [scanning]);

  // -----------------------------------------
  // 2. SCAN FROM IMAGE FILE / SNAP PHOTO
  // -----------------------------------------

  const handleImageScan = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setScanError("");
    setScanResult(null);
    setScanLoading(true);

    const imageUrl = URL.createObjectURL(file);

    try {
      const hints = new Map();
      hints.set(DecodeHintType.POSSIBLE_FORMATS, [
        BarcodeFormat.CODE_128,
        BarcodeFormat.CODE_39,
      ]);
      hints.set(DecodeHintType.TRY_HARDER, true);

      const codeReader = new BrowserMultiFormatReader(hints);
      const result = await codeReader.decodeFromImageUrl(imageUrl);
      const cleanCode = result.getText().trim().toUpperCase();

      scanLock.current = false;
      await handleBarcode(cleanCode);
    } catch (err) {
      console.error("Image decode error:", err);
      setScanLoading(false);
      setScanError(
        "Could not detect a clear Code 128 barcode in that photo. Make sure the entire barcode is sharp and well-lit."
      );
    } finally {
      URL.revokeObjectURL(imageUrl);
      e.target.value = "";
    }
  };

  const startScanning = () => {
    scanLock.current = false;
    setScanResult(null);
    setScanError("");
    setScanning(true);
  };

  const stopScanning = () => {
    if (controlsRef.current) {
      controlsRef.current.stop();
      controlsRef.current = null;
    }
    setScanning(false);
    setLiveStatus("");
    scanLock.current = false;
  };

  // -----------------------------------------
  // 3. MANUAL / USB SCANNER INPUT
  // -----------------------------------------

  const handleManualBarcodeSubmit = (e) => {
    e.preventDefault();
    const val = e.target.elements.manualBarcode.value.trim();
    if (!val) return;
    scanLock.current = false;
    handleBarcode(val);
    e.target.reset();
    manualInputRef.current?.focus();
  };

  // -----------------------------------------
  // STAFF / VISITOR MANUAL ENTRY
  // -----------------------------------------

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!photo) {
      alert("Please upload the person's photograph.");
      return;
    }

    if (formData.is_existing_vehicle && !vehiclePhoto) {
      alert("Please upload the vehicle photograph.");
      return;
    }

    const data = new FormData();

    Object.entries(formData).forEach(([key, value]) => {
      data.append(key, String(value));
    });

    data.append("photo", photo);

    if (formData.is_existing_vehicle) {
      data.append("vehiclePhoto", vehiclePhoto);
    }

    try {
      setSubmitting(true);

      const res = await fetch(`${backend}/api/entries`, {
        method: "POST",
        body: data,
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || "Unable to record entry.");
      }

      alert("Entry recorded successfully!");

      setFormData({
        name: "",
        person_category: "Visitor",
        department: "",
        purpose: "",
        destination: "",
        gate: "",
        host_name: "",
        is_existing_vehicle: false,
        vehicle_number: "",
        vehicle_make: "",
        vehicle_color: "",
        vehicle_type: "Two-Wheeler",
        notes: "",
      });

      setPhoto(null);
      setVehiclePhoto(null);

      if (onSubmitted) {
        await onSubmitted(result);
      }
    } catch (err) {
      console.error("Manual entry error:", err);
      alert(err.message || "Error recording entry.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* STUDENT SCANNER */}
      <section className="bg-white rounded-xl shadow p-5">
        <h2 className="text-xl font-bold text-center mb-2">
          Student Barcode Attendance
        </h2>

        <p className="text-gray-600 text-sm text-center mb-4">
          Scan the barcode printed on the student's identity card, snap a photo, or enter the ID below.
        </p>

        {/* USB SCANNER / MANUAL ID INPUT */}
        <form
          onSubmit={handleManualBarcodeSubmit}
          className="flex gap-2 mb-4 max-w-md mx-auto"
        >
          <input
            ref={manualInputRef}
            name="manualBarcode"
            type="text"
            autoFocus={!scanning}
            placeholder="Scan with USB scanner or enter ID (e.g. D25MA001)"
            className="border p-2.5 rounded-lg flex-1 text-sm uppercase"
            disabled={scanLoading}
          />
          <button
            type="submit"
            disabled={scanLoading}
            className="bg-gray-800 text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-gray-900 disabled:bg-gray-400"
          >
            {scanLoading ? "Checking..." : "Lookup"}
          </button>
        </form>

        {/* LIVE CAMERA PREVIEW */}
        {scanning && (
          <div className="max-w-md mx-auto border rounded-lg overflow-hidden bg-black">
            <video
              ref={videoRef}
              className="w-full h-64 object-cover"
              muted
              playsInline
            />
            {liveStatus && (
              <div className="bg-gray-900 text-white text-xs text-center py-2 px-3">
                {liveStatus}
              </div>
            )}
          </div>
        )}

        {scanLoading && !scanning && (
          <div className="text-center p-4 text-blue-600 font-medium">
            Processing barcode...
          </div>
        )}

        {scanError && (
          <div className="bg-red-100 text-red-700 p-3 rounded-lg mt-3 text-sm text-center">
            {scanError}
          </div>
        )}

        {scanResult && scanResult.student && (
          <div className="border rounded-lg p-4 mt-4 bg-gray-50">
            <div className="text-center mb-3">
              <span
                className={`inline-block px-5 py-1.5 rounded-lg font-bold text-base ${
                  scanResult.action === "ENTRY"
                    ? "bg-green-100 text-green-700"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {scanResult.action} SUCCESSFUL
              </span>
            </div>

            <h3 className="text-lg font-bold text-center">
              {scanResult.student.name}
            </h3>

            <div className="text-center text-gray-600 text-sm mt-2">
              Admission Number: {scanResult.student.admission_no}
            </div>

            <div className="text-center text-gray-600 text-sm">
              Department: {scanResult.student.department || "Not available"}
            </div>

            <div className="text-center text-gray-600 text-sm">
              Barcode: {scanResult.student.barcode || scannedBarcode}
            </div>

            <div className="text-center mt-3 font-medium text-sm">
              Time: {new Date(scanResult.timestamp).toLocaleString()}
            </div>

            {scanResult.message && (
              <p className="text-center text-green-700 text-sm mt-2">
                {scanResult.message}
              </p>
            )}
          </div>
        )}

        {/* CAMERA & PHOTO CAPTURE BUTTONS */}
        <div className="flex flex-wrap justify-center gap-3 mt-4">
          {!scanning ? (
            <button
              type="button"
              onClick={startScanning}
              disabled={scanLoading}
              className="bg-blue-600 text-white px-5 py-2.5 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 text-sm font-medium"
            >
              {scanResult || scanError ? "Scan Next with Camera" : "Live Camera Scan"}
            </button>
          ) : (
            <button
              type="button"
              onClick={stopScanning}
              className="bg-red-600 text-white px-5 py-2.5 rounded-lg hover:bg-red-700 text-sm font-medium"
            >
              Close Camera
            </button>
          )}

          <label className="bg-indigo-600 text-white px-5 py-2.5 rounded-lg hover:bg-indigo-700 text-sm font-medium cursor-pointer">
            Snap / Upload Barcode Photo
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleImageScan}
              disabled={scanLoading}
              className="hidden"
            />
          </label>
        </div>
      </section>

      {/* MANUAL STAFF / VISITOR ENTRY */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl shadow p-5 flex flex-col gap-4"
      >
        <h2 className="text-xl font-bold text-center">
          Staff / Visitor Gate Entry
        </h2>

        <label className="font-medium">
          Person Category
          <select
            name="person_category"
            value={formData.person_category}
            onChange={handleChange}
            className="border p-2 rounded w-full mt-1"
          >
            <option value="Staff">Staff</option>
            <option value="Visitor">Visitor</option>
          </select>
        </label>

        <input
          name="name"
          value={formData.name}
          onChange={handleChange}
          placeholder="Full Name"
          className="border p-2 rounded"
          required
        />

        <input
          name="department"
          value={formData.department}
          onChange={handleChange}
          placeholder="Department"
          className="border p-2 rounded"
        />

        <input
          name="purpose"
          value={formData.purpose}
          onChange={handleChange}
          placeholder="Purpose of Visit"
          className="border p-2 rounded"
        />

        <input
          name="destination"
          value={formData.destination}
          onChange={handleChange}
          placeholder="Destination"
          className="border p-2 rounded"
        />

        <input
          name="gate"
          value={formData.gate}
          onChange={handleChange}
          placeholder="Gate"
          className="border p-2 rounded"
        />

        <input
          name="host_name"
          value={formData.host_name}
          onChange={handleChange}
          placeholder="Person to Meet"
          className="border p-2 rounded"
        />

        <div className="border rounded p-3">
          <label className="font-medium block mb-2">
            Person Photograph *
          </label>

          <input
            type="file"
            accept="image/*"
            capture="user"
            onChange={(e) => setPhoto(e.target.files[0] || null)}
            className="w-full"
            required
          />
        </div>

        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            name="is_existing_vehicle"
            checked={formData.is_existing_vehicle}
            onChange={handleChange}
          />
          Person is using a vehicle
        </label>

        {formData.is_existing_vehicle && (
          <div className="border rounded p-3 space-y-3 bg-gray-50">
            <h3 className="font-bold">Vehicle Details</h3>

            <input
              name="vehicle_number"
              value={formData.vehicle_number}
              onChange={handleChange}
              placeholder="Vehicle Number"
              className="border p-2 rounded w-full"
              required
            />

            <input
              name="vehicle_make"
              value={formData.vehicle_make}
              onChange={handleChange}
              placeholder="Vehicle Make"
              className="border p-2 rounded w-full"
            />

            <input
              name="vehicle_color"
              value={formData.vehicle_color}
              onChange={handleChange}
              placeholder="Vehicle Color"
              className="border p-2 rounded w-full"
            />

            <select
              name="vehicle_type"
              value={formData.vehicle_type}
              onChange={handleChange}
              className="border p-2 rounded w-full"
            >
              <option value="Two-Wheeler">Two-Wheeler</option>
              <option value="Four-Wheeler">Four-Wheeler</option>
              <option value="Bicycle">Bicycle</option>
              <option value="Other">Other</option>
            </select>

            <label className="font-medium block">
              Vehicle Photograph *
            </label>

            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) =>
                setVehiclePhoto(e.target.files[0] || null)
              }
              className="w-full"
              required
            />
          </div>
        )}

        <textarea
          name="notes"
          value={formData.notes}
          onChange={handleChange}
          placeholder="Additional Notes"
          className="border p-2 rounded"
          rows={3}
        />

        <button
          type="submit"
          disabled={submitting}
          className="bg-green-600 hover:bg-green-700 text-white p-3 rounded-lg disabled:bg-gray-400"
        >
          {submitting ? "Submitting..." : "Record Staff / Visitor Entry"}
        </button>
      </form>
    </div>
  );
}