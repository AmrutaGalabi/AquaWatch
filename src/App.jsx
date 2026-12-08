
import { useState, useEffect, useContext } from "react";
import { TankContext } from "./context/TankContext.jsx";

import {
  Droplets,
  LayoutDashboard,
  Plus,
  Pencil,
  Trash2,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  X,
  Menu,
  Activity,
  Sparkles,
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const API_URL = "http://localhost:5000/api/tanks";

// Reusable summary card
function SummaryCard({ title, value, description, icon: Icon }) {
  return (
    <div className="rounded-xl bg-white p-5 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">{title}</p>
          <h2 className="mt-2 text-2xl font-bold text-gray-800">
            {value}
          </h2>
          <p className="mt-1 text-xs text-gray-500">{description}</p>
        </div>

        <div className="rounded-lg bg-blue-50 p-3 text-blue-600">
          <Icon size={24} />
        </div>
      </div>
    </div>
  );
}

// Reusable tank card
function TankCard({ tank, onEdit, onDelete }) {
  const isLow = tank.level < 20;
  const isHigh = tank.level >= 90;

  let status = "Normal";
  let statusColor = "bg-green-100 text-green-700";

  if (isLow) {
    status = "Low Water";
    statusColor = "bg-yellow-100 text-yellow-700";
  } else if (isHigh) {
    status = "Overflow Risk";
    statusColor = "bg-red-100 text-red-700";
  }

  return (
    <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-semibold text-gray-800">{tank.name}</h3>
          <p className="text-sm text-gray-500">{tank.location}</p>
        </div>

        <span className={`rounded-full px-3 py-1 text-xs ${statusColor}`}>
          {status}
        </span>
      </div>

      <div className="mt-5">
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Water Level</span>
          <span className="font-semibold text-gray-800">
            {tank.level}%
          </span>
        </div>

        <div className="mt-2 h-3 w-full rounded-full bg-gray-100">
          <div
            className={`h-3 rounded-full transition-all ${
              isLow
                ? "bg-yellow-500"
                : isHigh
                ? "bg-red-500"
                : "bg-blue-500"
            }`}
            style={{
              width: `${Math.min(100, Math.max(0, tank.level))}%`,
            }}
          />
        </div>

        <p className="mt-3 text-sm text-gray-500">
          Capacity: {Number(tank.capacity).toLocaleString()} litres
        </p>
      </div>

      <div className="mt-5 flex gap-2 border-t border-gray-100 pt-4">
        <button
          onClick={() => onEdit(tank)}
          className="flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-600 hover:bg-blue-100"
        >
          <Pencil size={15} />
          Edit
        </button>

        <button
          onClick={() => onDelete(tank.id)}
          className="flex items-center gap-1 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 hover:bg-red-100"
        >
          <Trash2 size={15} />
          Delete
        </button>
      </div>
    </div>
  );
}

// Main application
export default function App() {
  const {
    tanks,
    setTanks,
    loading: initialLoading,
    error: initialError,
  } = useContext(TankContext);

  const [showForm, setShowForm] = useState(false);
  const [editingTank, setEditingTank] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    location: "",
    capacity: "",
    level: "",
  });

  const [loading, setLoading] = useState(false);

  // AI Advisor state
  const [aiAdvice, setAiAdvice] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  // Summary calculations
  const totalCapacity = tanks.reduce(
    (total, tank) => total + Number(tank.capacity),
    0
  );

  const averageLevel =
    tanks.length > 0
      ? Math.round(
          tanks.reduce(
            (total, tank) => total + Number(tank.level),
            0
          ) / tanks.length
        )
      : 0;

  const lowWaterTanks = tanks.filter(
    (tank) => Number(tank.level) < 20
  );

  const overflowTanks = tanks.filter(
    (tank) => Number(tank.level) >= 90
  );

  const lowWaterCount = lowWaterTanks.length;
  const overflowCount = overflowTanks.length;

  const chartData = tanks.map((tank) => ({
    name: tank.name,
    level: Number(tank.level),
  }));

  // Open add form
  function openAddForm() {
    setEditingTank(null);

    setFormData({
      name: "",
      location: "",
      capacity: "",
      level: "",
    });

    setShowForm(true);
  }

  // Open edit form
  function openEditForm(tank) {
    setEditingTank(tank);

    setFormData({
      name: tank.name,
      location: tank.location,
      capacity: tank.capacity,
      level: tank.level,
    });

    setShowForm(true);
  }

  // Handle form input
  function handleInputChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // ADD or EDIT tank using backend API
  async function handleSubmit(event) {
    event.preventDefault();

    if (
      !formData.name.trim() ||
      !formData.location.trim() ||
      Number(formData.capacity) <= 0 ||
      formData.level === "" ||
      Number(formData.level) < 0 ||
      Number(formData.level) > 100
    ) {
      alert("Please enter valid tank details.");
      return;
    }

    const tankData = {
      name: formData.name.trim(),
      location: formData.location.trim(),
      capacity: Number(formData.capacity),
      level: Number(formData.level),
    };

    setLoading(true);

    try {
      let response;

      if (editingTank) {
        // PUT request to update tank
        response = await fetch(`${API_URL}/${editingTank.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(tankData),
        });
      } else {
        // POST request to add tank
        response = await fetch(API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(tankData),
        });
      }

      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || "Tank operation failed");
      }

      const result = await response.json();

      if (editingTank) {
        setTanks((previousTanks) =>
          previousTanks.map((tank) =>
            tank.id === editingTank.id ? result.tank : tank
          )
        );

        alert("Tank updated successfully!");
      } else {
        setTanks((previousTanks) => [
          ...previousTanks,
          result,
        ]);

        alert("Tank added successfully!");
      }

      setShowForm(false);
    } catch (error) {
      console.error("Tank form error:", error);
      alert(error.message || "Unable to connect to backend.");
    } finally {
      setLoading(false);
    }
  }

  // DELETE tank using backend API
  async function deleteTank(id) {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this tank?"
    );

    if (!confirmDelete) {
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || "Unable to delete tank");
      }

      setTanks((previousTanks) =>
        previousTanks.filter((tank) => tank.id !== id)
      );

      alert("Tank deleted successfully!");
    } catch (error) {
      console.error("Delete tank error:", error);
      alert(error.message || "Unable to connect to backend.");
    } finally {
      setLoading(false);
    }
  }

  // Update readings using backend API
  async function updateReadings() {
    setLoading(true);

    try {
      const updatedTanks = await Promise.all(
        tanks.map(async (tank) => {
          const newLevel = Math.floor(Math.random() * 101);

          const response = await fetch(`${API_URL}/${tank.id}`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              level: newLevel,
            }),
          });

          if (!response.ok) {
            throw new Error("Failed to update tank readings");
          }

          const result = await response.json();

          return result.tank;
        })
      );

      setTanks(updatedTanks);
    } catch (error) {
      console.error("Update readings error:", error);
      alert("Unable to update readings. Check that the backend is running.");
    } finally {
      setLoading(false);
    }
  }

  // Generate AI water management advice
  async function generateAIAdvice() {
    if (tanks.length === 0) {
      setAiError("Please add a tank before requesting AI advice.");
      return;
    }

    setAiLoading(true);
    setAiError("");
    setAiAdvice("");

    try {
      const response = await fetch("http://localhost:5000/api/ai/advice", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ tanks }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to generate AI advice.");
      }

      setAiAdvice(result.advice || "No advice was returned.");
    } catch (error) {
      console.error("AI Advisor error:", error);
      setAiError(error.message || "Unable to connect to AI Advisor.");
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800">
      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-0 z-40 h-full w-64 bg-slate-900 text-white transition-transform ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0`}
      >
        <div className="flex items-center gap-3 border-b border-slate-700 p-6">
          <div className="rounded-lg bg-blue-500 p-2">
            <Droplets size={25} />
          </div>

          <div>
            <h1 className="text-xl font-bold">AquaWatch</h1>
            <p className="text-xs text-slate-400">
              Smart Water Monitoring
            </p>
          </div>
        </div>

        <nav className="mt-8 px-4">
          <div className="flex items-center gap-3 rounded-lg bg-blue-600 px-4 py-3">
            <LayoutDashboard size={20} />
            <span>Dashboard</span>
          </div>

          <div className="mt-3 flex items-center gap-3 rounded-lg px-4 py-3 text-slate-300">
            <Droplets size={20} />
            <span>Tank Management</span>
          </div>

          <div className="mt-3 flex items-center gap-3 rounded-lg px-4 py-3 text-slate-300">
            <AlertTriangle size={20} />
            <span>Alerts</span>
          </div>
        </nav>

        <div className="absolute bottom-6 left-4 right-4 rounded-lg bg-slate-800 p-4">
          <p className="text-sm font-medium">Project Status</p>
          <div className="mt-2 flex items-center gap-2 text-xs text-green-400">
            <CheckCircle size={14} />
            Backend API Connected
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="md:ml-64">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 bg-white px-5 py-5 md:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="rounded-lg p-2 hover:bg-gray-100 md:hidden"
            >
              <Menu size={22} />
            </button>

            <div>
              <h2 className="text-xl font-bold md:text-2xl">
                Water Tank Dashboard
              </h2>
              <p className="text-sm text-gray-500">
                Monitor and manage your water tanks
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={updateReadings}
              disabled={loading || initialLoading}
              className="flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm hover:bg-gray-50 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Update Readings
            </button>

            <button
              onClick={openAddForm}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
            >
              <Plus size={17} />
              Add Tank
            </button>
          </div>
        </header>

        <div className="p-5 md:p-8">
          {/* Loading message */}
          {initialLoading && (
            <div className="mb-5 rounded-lg bg-blue-50 p-4 text-blue-700">
              Loading tank data from backend...
            </div>
          )}

          {/* Backend error message */}
          {initialError && (
            <div className="mb-5 rounded-lg bg-red-50 p-4 text-red-700">
              {initialError}
              <p className="mt-1 text-sm">
                Please make sure your backend server is running on port 5000.
              </p>
            </div>
          )}

          {/* Summary cards */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              title="Total Tanks"
              value={tanks.length}
              description="Registered water tanks"
              icon={Droplets}
            />

            <SummaryCard
              title="Average Level"
              value={`${averageLevel}%`}
              description="Average water level"
              icon={Activity}
            />

            <SummaryCard
              title="Low Water"
              value={lowWaterCount}
              description="Tanks below 20%"
              icon={AlertTriangle}
            />

            <SummaryCard
              title="Total Capacity"
              value={`${totalCapacity.toLocaleString()} L`}
              description="Combined tank capacity"
              icon={CheckCircle}
            />
          </div>

          {/* Tank alerts */}
          {(lowWaterCount > 0 || overflowCount > 0) && (
            <div className="mt-6 rounded-xl border border-yellow-200 bg-yellow-50 p-5">
              <div className="flex items-center gap-2 font-semibold text-yellow-800">
                <AlertTriangle size={20} />
                Tank Alerts
              </div>

              {lowWaterTanks.map((tank) => (
                <p
                  key={`low-${tank.id}`}
                  className="mt-2 text-sm text-yellow-700"
                >
                  <strong>{tank.name}</strong> in {tank.location} has a
                  low water level ({tank.level}%).
                </p>
              ))}

              {overflowTanks.map((tank) => (
                <p
                  key={`overflow-${tank.id}`}
                  className="mt-2 text-sm text-red-700"
                >
                  <strong>{tank.name}</strong> in {tank.location} has
                  an overflow risk ({tank.level}%).
                </p>
              ))}
            </div>
          )}

          {/* AI Water Advisor */}
          <section className="mt-6 rounded-xl border border-purple-100 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles className="text-purple-600" size={22} />
                  <h3 className="text-lg font-semibold text-gray-800">
                    AI Water Advisor
                  </h3>
                </div>
                <p className="mt-1 text-sm text-gray-500">
                  Get intelligent water management suggestions based on your tank levels.
                </p>
              </div>

              <button
                onClick={generateAIAdvice}
                disabled={aiLoading || initialLoading}
                className="flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm text-white hover:bg-purple-700 disabled:opacity-50"
              >
                <Sparkles size={16} />
                {aiLoading ? "Analyzing Tanks..." : "Get AI Advice"}
              </button>
            </div>

            {aiLoading && (
              <div className="mt-5 rounded-lg bg-purple-50 p-4 text-sm text-purple-700">
                AI is analyzing your water tank data. Please wait...
              </div>
            )}

            {aiError && (
              <div className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-700">
                {aiError}
              </div>
            )}

            {aiAdvice && (
              <div className="mt-5 rounded-lg border border-purple-100 bg-purple-50 p-4">
                <h4 className="mb-2 font-semibold text-purple-800">
                  Water Management Recommendations
                </h4>
                <div className="whitespace-pre-line text-sm leading-6 text-gray-700">
                  {aiAdvice}
                </div>
              </div>
            )}
          </section>

          {/* Chart */}
          <div className="mt-6 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="mb-5">
              <h3 className="text-lg font-semibold">
                Water Level Analysis
              </h3>
              <p className="text-sm text-gray-500">
                Current water level percentage in each tank
              </p>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Bar
                    dataKey="level"
                    name="Water Level (%)"
                    fill="#3B82F6"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Tank list */}
          <div className="mt-8">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold">
                  Tank Overview
                </h3>
                <p className="text-sm text-gray-500">
                  View and manage registered tanks
                </p>
              </div>

              <span className="rounded-full bg-blue-50 px-3 py-1 text-sm text-blue-600">
                {tanks.length} tanks
              </span>
            </div>

            {tanks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
                <Droplets
                  size={40}
                  className="mx-auto text-gray-300"
                />

                <p className="mt-3 font-medium">
                  No tanks added yet
                </p>

                <p className="mt-1 text-sm text-gray-500">
                  Click Add Tank to register your first tank.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-3">
                {tanks.map((tank) => (
                  <TankCard
                    key={tank.id}
                    tank={tank}
                    onEdit={openEditForm}
                    onDelete={deleteTank}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Simulation note */}
          <div className="mt-8 rounded-lg bg-blue-50 p-4 text-sm text-blue-700">
            <strong>Note:</strong> This project currently uses
            simulated water-level readings. Readings are updated
            through the backend API for demonstration.
            It does not control real sensors or water pumps.
          </div>
        </div>
      </main>

      {/* Add / Edit form */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold">
                {editingTank ? "Edit Tank" : "Add New Tank"}
              </h2>

              <button
                onClick={() => setShowForm(false)}
                className="rounded-lg p-2 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Tank Name
                </label>

                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Enter tank name"
                  required
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Location
                </label>

                <input
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleInputChange}
                  placeholder="Enter tank location"
                  required
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Capacity (Litres)
                </label>

                <input
                  type="number"
                  name="capacity"
                  value={formData.capacity}
                  onChange={handleInputChange}
                  placeholder="Enter capacity"
                  min="1"
                  required
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Water Level (%)
                </label>

                <input
                  type="number"
                  name="level"
                  value={formData.level}
                  onChange={handleInputChange}
                  placeholder="Enter level from 0 to 100"
                  min="0"
                  max="100"
                  required
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 rounded-lg border border-gray-300 px-4 py-2 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading
                    ? "Saving..."
                    : editingTank
                    ? "Save Changes"
                    : "Add Tank"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
