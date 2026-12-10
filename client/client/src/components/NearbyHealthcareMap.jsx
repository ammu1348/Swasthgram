
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix Leaflet marker icons
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const DEFAULT_CENTER = [20.5937, 78.9629];
const SEARCH_RADIUS = 10000;

const OVERPASS_ENDPOINTS = [
  "https://ovp.dresel.systems/api-as/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://overpass-api.de/api/interpreter",
];

const CATEGORY_LABELS = {
  doctor: "Doctor",
  hospital: "Hospital",
  clinic: "Clinic",
  pharmacy: "Medical Store",
};

const CATEGORY_ICONS = {
  doctor: "👨‍⚕️",
  hospital: "🏥",
  clinic: "🩺",
  pharmacy: "💊",
};

const createMapIcon = (emoji) =>
  L.divIcon({
    className: "healthcare-map-marker",
    html: `
      <div style="
        width:36px;
        height:36px;
        background:white;
        border:2px solid #15803d;
        border-radius:50%;
        display:flex;
        align-items:center;
        justify-content:center;
        font-size:19px;
        box-shadow:0 2px 8px rgba(0,0,0,0.25);
      ">
        ${emoji}
      </div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -18],
  });

const MAP_ICONS = {
  doctor: createMapIcon("👨‍⚕️"),
  hospital: createMapIcon("🏥"),
  clinic: createMapIcon("🩺"),
  pharmacy: createMapIcon("💊"),
};

function MapUpdater({ position }) {
  const map = useMap();

  useEffect(() => {
    if (position) {
      map.flyTo(position, 13, {
        duration: 1.2,
      });
    }
  }, [position, map]);

  return null;
}

function calculateDistance(lat1, lon1, lat2, lon2) {
  const toRad = (value) => (value * Math.PI) / 180;
  const earthRadius = 6371;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) ** 2;

  return (
    earthRadius *
    2 *
    Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  );
}

// Identify category using OSM tags
function getCategory(tags) {
  // Medical stores and pharmacies
  if (
    tags.amenity === "pharmacy" ||
    tags.amenity === "drugstore" ||
    tags.healthcare === "pharmacy" ||
    tags.shop === "chemist" ||
    tags.shop === "drugstore" ||
    tags.shop === "pharmacy" ||
    tags.shop === "medical" ||
    tags.shop === "medical_supply"
  ) {
    return "pharmacy";
  }

  // Hospitals
  if (
    tags.amenity === "hospital" ||
    tags.healthcare === "hospital"
  ) {
    return "hospital";
  }

  // Clinics and health centres
  if (
    tags.amenity === "clinic" ||
    tags.amenity === "dentist" ||
    tags.amenity === "health_post" ||
    tags.healthcare === "clinic" ||
    tags.healthcare === "centre" ||
    tags.healthcare === "health_centre" ||
    tags.healthcare === "dentist" ||
    tags.healthcare === "physiotherapist" ||
    tags.healthcare === "laboratory"
  ) {
    return "clinic";
  }

  // Doctors
  if (
    tags.amenity === "doctors" ||
    tags.healthcare === "doctor" ||
    tags.office === "physician"
  ) {
    return "doctor";
  }

  return null;
}

function NearbyHealthcareMap() {
  const navigate = useNavigate();
  const [position, setPosition] = useState(null);
  const [places, setPlaces] = useState([]);
  const [filter, setFilter] = useState("all");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [locationStatus, setLocationStatus] = useState(
    "Allow location access to find nearby healthcare."
  );

  const searchHealthcare = async (lat, lon) => {
    setLoading(true);
    setError("");
    setPlaces([]);

    setLocationStatus(
      "Searching doctors, hospitals, clinics and medical stores..."
    );

    const query = `
      [out:json][timeout:20];
      (
        nwr(around:${SEARCH_RADIUS},${lat},${lon})
          ["amenity"~"^(doctors|hospital|clinic|pharmacy|dentist|health_post|drugstore)$"];

        nwr(around:${SEARCH_RADIUS},${lat},${lon})
          ["healthcare"~"^(doctor|hospital|clinic|pharmacy|centre|health_centre|dentist|physiotherapist|laboratory)$"];

        nwr(around:${SEARCH_RADIUS},${lat},${lon})
          ["shop"~"^(chemist|drugstore|pharmacy|medical|medical_supply)$"];

        nwr(around:${SEARCH_RADIUS},${lat},${lon})
          ["office"="physician"];
      );
      out center tags;
    `;

    let data = null;
    let lastError = null;

    try {
      for (let i = 0; i < OVERPASS_ENDPOINTS.length; i++) {
        const endpoint = OVERPASS_ENDPOINTS[i];
        const controller = new AbortController();

        const timeoutId = setTimeout(() => {
          controller.abort();
        }, 15000);

        setLocationStatus(
          `Checking healthcare server ${i + 1}/${OVERPASS_ENDPOINTS.length}...`
        );

        try {
          const response = await fetch(endpoint, {
            method: "POST",
            headers: {
              "Content-Type":
                "application/x-www-form-urlencoded",
            },
            body: new URLSearchParams({
              data: query,
            }),
            signal: controller.signal,
          });

          if (!response.ok) {
            throw new Error(
              `Server returned HTTP ${response.status}`
            );
          }

          const result = await response.json();

          if (result.remark) {
            throw new Error(result.remark);
          }

          data = result;

          console.log(
            "Healthcare data loaded from:",
            endpoint
          );

          break;
        } catch (err) {
          lastError = err;

          console.warn(
            `Healthcare server ${i + 1} failed:`,
            err.message
          );
        } finally {
          clearTimeout(timeoutId);
        }
      }

      if (!data) {
        throw (
          lastError ||
          new Error("All healthcare servers are unavailable.")
        );
      }

      const elements = data.elements || [];

      // DEBUG: Show raw pharmacy records from API
      const rawPharmacyRecords = elements.filter((item) => {
        const tags = item.tags || {};

        return (
          tags.amenity === "pharmacy" ||
          tags.amenity === "drugstore" ||
          tags.healthcare === "pharmacy" ||
          tags.shop === "chemist" ||
          tags.shop === "drugstore" ||
          tags.shop === "pharmacy" ||
          tags.shop === "medical" ||
          tags.shop === "medical_supply"
        );
      });

      console.log(
        "RAW PHARMACY RECORDS:",
        rawPharmacyRecords
      );

      console.log(
        "RAW PHARMACY COUNT:",
        rawPharmacyRecords.length
      );

      // Convert API results
      const results = elements
        .map((item) => {
          const tags = item.tags || {};

          const itemLat =
            item.lat ?? item.center?.lat;

          const itemLon =
            item.lon ?? item.center?.lon;

          const category = getCategory(tags);

          if (
            !category ||
            !Number.isFinite(itemLat) ||
            !Number.isFinite(itemLon)
          ) {
            return null;
          }

          const address = [
            tags["addr:housenumber"],
            tags["addr:street"],
            tags["addr:suburb"],
            tags["addr:city"],
          ]
            .filter(Boolean)
            .join(", ");

          return {
            id: `${item.type}-${item.id}`,

            name:
              tags.name ||
              tags["name:en"] ||
              tags.operator ||
              CATEGORY_LABELS[category],

            category,
            lat: itemLat,
            lon: itemLon,
            address,

            phone:
              tags.phone ||
              tags["contact:phone"] ||
              "",

            openingHours:
              tags.opening_hours || "",

            website:
              tags.website ||
              tags["contact:website"] ||
              "",

            distance: calculateDistance(
              lat,
              lon,
              itemLat,
              itemLon
            ),
          };
        })
        .filter(Boolean);

      const uniqueResults = Array.from(
        new Map(
          results.map((place) => [
            place.id,
            place,
          ])
        ).values()
      ).sort(
        (a, b) => a.distance - b.distance
      );

      setPlaces(uniqueResults);

      const counts = {
        doctor: uniqueResults.filter(
          (p) => p.category === "doctor"
        ).length,

        hospital: uniqueResults.filter(
          (p) => p.category === "hospital"
        ).length,

        clinic: uniqueResults.filter(
          (p) => p.category === "clinic"
        ).length,

        pharmacy: uniqueResults.filter(
          (p) => p.category === "pharmacy"
        ).length,
      };

      setLocationStatus(
        `Found ${uniqueResults.length} places within 10 km. Doctors: ${counts.doctor}, Hospitals: ${counts.hospital}, Clinics: ${counts.clinic}, Medical stores: ${counts.pharmacy}.`
      );

    } catch (err) {
      console.error("Healthcare Search Error:", err);

      setError(
        "Healthcare data servers are unavailable. Please try again later."
      );

      setLocationStatus(
        "Healthcare search unavailable."
      );

    } finally {
      setLoading(false);
    }
  };

  // Detect current location
  const detectLocation = () => {
    if (loading) return;

    if (!navigator.geolocation) {
      setError(
        "Your browser does not support location access."
      );
      return;
    }

    setLoading(true);
    setError("");

    setLocationStatus(
      "Detecting your current location..."
    );

    navigator.geolocation.getCurrentPosition(
      async (result) => {
        const lat = result.coords.latitude;
        const lon = result.coords.longitude;

        setPosition([lat, lon]);

        await searchHealthcare(lat, lon);
      },

      (err) => {
        setLoading(false);

        setError(
          err.code === 1
            ? "Location permission denied. Please allow location access."
            : "Unable to detect your location. Please try again."
        );

        setLocationStatus(
          "Location unavailable."
        );
      },

      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000,
      }
    );
  };

  // Filter results
  const filteredPlaces = useMemo(() => {
    if (filter === "all") {
      return places;
    }

    return places.filter(
      (place) => place.category === filter
    );
  }, [places, filter]);

  // Category counts
  const categoryCounts = useMemo(() => ({
    all: places.length,

    doctor: places.filter(
      (p) => p.category === "doctor"
    ).length,

    hospital: places.filter(
      (p) => p.category === "hospital"
    ).length,

    clinic: places.filter(
      (p) => p.category === "clinic"
    ).length,

    pharmacy: places.filter(
      (p) => p.category === "pharmacy"
    ).length,
  }), [places]);

  const filters = [
    { value: "all", label: "All", icon: "🌐" },
    { value: "doctor", label: "Doctors", icon: "👨‍⚕️" },
    { value: "hospital", label: "Hospitals", icon: "🏥" },
    { value: "clinic", label: "Clinics", icon: "🩺" },
    { value: "pharmacy", label: "Medical Stores", icon: "💊" },
  ];

  return (
    <div className="page">
      <button
        type="button"
        onClick={() => navigate("/dashboard")}
        className="btn btn-ghost mb-4"
      >
        ← Back to Dashboard
      </button>

      <div>

        {/* Header */}
        <div className="card mb-5">
          <div className="flex flex-col sm:flex-row justify-between gap-4">
            <div>
              <h1 className="page-title">
                Nearby Healthcare
              </h1>

              <p className="page-subtitle">
                Find doctors, hospitals, clinics and medical stores near you.
              </p>

              <p className="mt-3 text-base text-gray-600" role="status">
                {locationStatus}
              </p>
            </div>

            <button
              type="button"
              onClick={detectLocation}
              disabled={loading}
              className="btn btn-primary h-fit shrink-0"
            >
              {loading ? "Searching..." : "📍 Find Near Me"}
            </button>
          </div>

          {error && (
            <div className="alert-error mt-4 text-base">
              {error}
            </div>
          )}
        </div>

        {/* Category filters */}
        <div className="flex gap-2 overflow-x-auto pb-3 mb-3">
          {filters.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setFilter(item.value)}
              aria-pressed={filter === item.value}
              className={`min-h-[44px] px-4 py-2 rounded-full whitespace-nowrap text-sm font-medium border transition ${
                filter === item.value
                  ? "bg-green-700 text-white border-green-700"
                  : "bg-white text-gray-700 border-gray-200 hover:border-green-600"
              }`}
            >
              {item.icon} {item.label} ({categoryCounts[item.value]})
            </button>
          ))}
        </div>

        {/* Category summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
          {filters.slice(1).map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setFilter(item.value)}
              className="card card-hover text-left"
            >
              <p className="text-2xl" aria-hidden="true">{item.icon}</p>

              <p className="text-2xl font-bold text-green-800 mt-2">
                {categoryCounts[item.value]}
              </p>

              <p className="text-sm text-gray-600">
                {item.label}
              </p>
            </button>
          ))}
        </div>

        {/* Map */}
        <div className="card mb-6 p-3">
          <div className="h-[430px] w-full min-w-0 overflow-hidden rounded-xl sm:h-[550px]">
            <MapContainer
              center={position || DEFAULT_CENTER}
              zoom={position ? 13 : 5}
              scrollWheelZoom={true}
              className="h-full w-full"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              <MapUpdater position={position} />

              {position && (
                <Marker position={position}>
                  <Popup>
                    📍 Your current location
                  </Popup>
                </Marker>
              )}

              {filteredPlaces.map((place) => (
                <Marker
                  key={place.id}
                  position={[place.lat, place.lon]}
                  icon={MAP_ICONS[place.category]}
                >
                  <Popup>
                    <div className="min-w-[180px]">
                      <strong>{place.name}</strong>

                      <p>
                        {CATEGORY_ICONS[place.category]}{" "}
                        {CATEGORY_LABELS[place.category]}
                      </p>

                      <p>
                        📍 {place.distance.toFixed(2)} km away
                      </p>

                      {place.address && (
                        <p>{place.address}</p>
                      )}

                      {place.phone && (
                        <p>☎ {place.phone}</p>
                      )}

                      {place.openingHours && (
                        <p>🕒 {place.openingHours}</p>
                      )}

                      {place.website && (
                        <a
                          href={
                            place.website.startsWith("http")
                              ? place.website
                              : `https://${place.website}`
                          }
                          target="_blank"
                          rel="noreferrer"
                        >
                          Website
                        </a>
                      )}
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>

          <p className="mt-3 text-sm text-gray-600">
            Map data © OpenStreetMap contributors.
          </p>
        </div>

        {/* Nearby places */}
        <div className="card">
          <div className="flex justify-between items-center mb-5">
            <h2 className="text-xl font-bold text-gray-900">
              Nearby Places
            </h2>

            <span className="text-sm text-gray-600">
              {filteredPlaces.length} results
            </span>
          </div>

          {loading && (
            <div className="loading-state flex-col py-10">
              <div className="animate-spin w-9 h-9 border-4 border-green-200 border-t-green-700 rounded-full mx-auto mb-3" />

              <p className="font-semibold text-green-700">
                Finding nearby healthcare...
              </p>

              <p className="text-sm text-gray-600 mt-2">
                Checking available data servers.
              </p>
            </div>
          )}

          {!loading && error && (
            <div className="text-center py-8">
              <p className="text-base text-red-700">
                Healthcare data could not be loaded.
              </p>

              <button
                type="button"
                onClick={detectLocation}
                className="btn btn-primary btn-sm mt-4"
              >
                Try Again →
              </button>
            </div>
          )}

          {!position && !loading && !error && (
            <div className="empty-state">
              <p className="text-3xl mb-2" aria-hidden="true">📍</p>

              <p className="empty-state-text">
                Click Find Near Me to discover nearby places.
              </p>
            </div>
          )}

          {!loading &&
            !error &&
            position &&
            filteredPlaces.length === 0 && (
              <div className="empty-state">
                <p className="text-3xl mb-2" aria-hidden="true">🔍</p>

                <p className="empty-state-title">
                  No mapped places found in this category.
                </p>

                <p className="empty-state-text">
                  OpenStreetMap may not have listings for this category in your area.
                </p>
              </div>
            )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredPlaces.map((place) => (
              <div
                key={place.id}
                className="card card-hover"
              >
                <div className="flex gap-3">
                  <span className="text-3xl" aria-hidden="true">
                    {CATEGORY_ICONS[place.category]}
                  </span>

                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-gray-900">
                      {place.name}
                    </h3>

                    <p className="text-base font-semibold text-green-700 mt-1">
                      {CATEGORY_LABELS[place.category]}
                    </p>

                    <p className="text-base text-gray-600 mt-2">
                      📍 {place.distance.toFixed(2)} km away
                    </p>

                    {place.address && (
                      <p className="text-base text-gray-600 mt-1">
                        {place.address}
                      </p>
                    )}

                    {place.phone && (
                      <p className="text-base text-gray-600 mt-1">
                        ☎ {place.phone}
                      </p>
                    )}

                    {place.openingHours && (
                      <p className="text-base text-gray-600 mt-1">
                        🕒 {place.openingHours}
                      </p>
                    )}

                    {place.website && (
                      <a
                        href={
                          place.website.startsWith("http")
                            ? place.website
                            : `https://${place.website}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="inline-block mt-2 py-1 text-base text-blue-700 hover:underline"
                      >
                        Visit Website
                      </a>
                    )}

                    {position && (
                      <a
                        href={`https://www.openstreetmap.org/directions?from=${position[0]},${position[1]}&to=${place.lat},${place.lon}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-block mt-3 py-1 text-green-700 font-semibold text-base hover:underline"
                      >
                        Get Directions →
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-sm text-gray-600 text-center mt-5">
          Healthcare listings are based on OpenStreetMap community data.
          Contact details, opening hours and availability may be
          missing or outdated. Verify before visiting.
        </p>
      </div>
    </div>
  );
}

export default NearbyHealthcareMap;

