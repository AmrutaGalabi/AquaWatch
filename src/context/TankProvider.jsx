
import { useState, useEffect } from "react";
import { TankContext } from "./TankContext.jsx";

export function TankProvider({ children }) {
  const [tanks, setTanks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch tank data from backend
  useEffect(() => {
    async function fetchTanks() {
      try {
        const response = await fetch("http://localhost:5000/api/tanks");

        if (!response.ok) {
          throw new Error("Failed to fetch tank data");
        }

        const data = await response.json();

        setTanks(data);
        setError("");
      } catch (err) {
        setError("Unable to connect to AquaWatch backend.");
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    fetchTanks();
  }, []);

  return (
    <TankContext.Provider
      value={{
        tanks,
        setTanks,
        loading,
        error,
      }}
    >
      {children}
    </TankContext.Provider>
  );
}
