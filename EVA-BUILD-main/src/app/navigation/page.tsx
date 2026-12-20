"use client";

import React, { useState } from "react";
import { Compass, ExternalLink, MapPin, Search, X } from "lucide-react";

interface SearchResult {
  id: string;
  name: string;
  lat: number;
  lon: number;
  type: string;
}

interface NearbyPlace {
  id: string;
  name: string;
  category: string;
  wheelchair: string;
  lat: number;
  lon: number;
}

export default function NavigationPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [places, setPlaces] = useState<NearbyPlace[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const searchDestination = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/navigation?q=${encodeURIComponent(query.trim())}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Search failed.");
      setResults(data.results || []);
    } catch (err) {
      setError((err as Error)?.message || "Could not search destination.");
    } finally {
      setBusy(false);
    }
  };

  const shareLocation = () => {
    setError(null);
    if (!navigator.geolocation) {
      setError("Location services are not supported in this browser.");
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const c = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        setCoords(c);
        try {
          const res = await fetch(`/api/navigation?lat=${c.lat}&lon=${c.lon}`);
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Could not load nearby places.");
          setPlaces(data.places || []);
        } catch (err) {
          setError((err as Error)?.message || "Could not look up nearby places.");
        } finally {
          setBusy(false);
        }
      },
      () => {
        setError("Location permission was denied.");
        setBusy(false);
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  };

  const stopLocation = () => {
    setCoords(null);
    setPlaces([]);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Accessible Navigation</h1>
        <p className="text-sm mt-1" style={{ color: "var(--eva-muted)" }}>
          Uses verified OpenStreetMap public data. EVA never invents entrances or guarantees a route is safe or fully accessible.
        </p>
      </div>

      <section className="eva-card p-6 space-y-4">
        <form onSubmit={searchDestination} className="flex flex-col sm:flex-row gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a destination in India..."
            className="eva-input flex-1"
            aria-label="Destination search"
          />
          <button type="submit" disabled={busy || !query.trim()} className="eva-btn-primary px-5 flex items-center justify-center gap-2">
            <Search className="w-4 h-4" /> Search
          </button>
        </form>

        <div className="flex flex-wrap gap-3">
          {!coords ? (
            <button type="button" onClick={shareLocation} disabled={busy} className="eva-btn-secondary px-5 flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              <span>Find Nearby Services</span>
            </button>
          ) : (
            <button type="button" onClick={stopLocation} className="eva-btn-secondary px-5 flex items-center gap-2">
              <X className="w-4 h-4" />
              <span>Stop Location Sharing</span>
            </button>
          )}
        </div>
      </section>

      {error && (
        <div role="alert" className="p-3 rounded-lg border text-sm" style={{ borderColor: "var(--eva-danger)", color: "var(--eva-danger)" }}>
          {error}
        </div>
      )}

      {results.length > 0 && (
        <section className="eva-card p-6 space-y-3">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Compass className="w-5 h-5" style={{ color: "var(--eva-accent)" }} />
            <span>Search Results</span>
          </h2>
          <ul className="space-y-3">
            {results.map((r) => (
              <li key={r.id} className="p-3 rounded-xl border flex flex-wrap justify-between items-center gap-3" style={{ borderColor: "var(--eva-border)" }}>
                <span className="text-sm flex-1">{r.name}</span>
                <a
                  href={`https://www.openstreetmap.org/directions?to=${r.lat},${r.lon}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="eva-btn-secondary px-3 text-sm inline-flex items-center gap-1"
                >
                  <span>Route</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {places.length > 0 && (
        <section className="eva-card p-6 space-y-3">
          <h2 className="text-lg font-bold">Nearby Public Places</h2>
          <ul className="space-y-3">
            {places.map((p) => (
              <li key={p.id} className="p-3 rounded-xl border flex flex-wrap justify-between items-center gap-3" style={{ borderColor: "var(--eva-border)" }}>
                <div className="text-sm">
                  <p className="font-semibold">{p.name}</p>
                  <p style={{ color: "var(--eva-muted)" }}>
                    {p.category.replace(/_/g, " ")} · Wheelchair info: {p.wheelchair}
                  </p>
                </div>
                <a
                  href={`https://www.openstreetmap.org/directions?from=${coords?.lat},${coords?.lon}&to=${p.lat},${p.lon}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="eva-btn-secondary px-3 text-sm inline-flex items-center gap-1"
                >
                  <span>Directions</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
