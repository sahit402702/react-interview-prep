import React, { useState } from 'react';
import Autocomplete from './Autocomplete';

// ============================================================================
// MOCK DATA & API
// ============================================================================

interface City {
  id: number;
  name: string;
  country: string;
  population: number;
}

const CITIES: City[] = [
  { id: 1, name: 'London', country: 'United Kingdom', population: 8982000 },
  { id: 2, name: 'Manchester', country: 'United Kingdom', population: 553230 },
  { id: 3, name: 'Birmingham', country: 'United Kingdom', population: 1141816 },
  { id: 4, name: 'Leeds', country: 'United Kingdom', population: 789194 },
  { id: 5, name: 'Liverpool', country: 'United Kingdom', population: 496784 },
  { id: 6, name: 'Edinburgh', country: 'United Kingdom', population: 524930 },
  { id: 7, name: 'Bristol', country: 'United Kingdom', population: 463405 },
  { id: 8, name: 'Glasgow', country: 'United Kingdom', population: 635640 },
  { id: 9, name: 'Leicester', country: 'United Kingdom', population: 354224 },
  { id: 10, name: 'Lisbon', country: 'Portugal', population: 544851 },
  { id: 11, name: 'Lyon', country: 'France', population: 516092 },
  { id: 12, name: 'Berlin', country: 'Germany', population: 3748148 },
  { id: 13, name: 'Barcelona', country: 'Spain', population: 1636762 },
  { id: 14, name: 'Brussels', country: 'Belgium', population: 1209000 },
  { id: 15, name: 'Budapest', country: 'Hungary', population: 1752286 },
];

/**
 * Simulates an API call with network delay
 * In a real app, this would be a fetch() call
 */
const fetchCities = async (query: string, signal: AbortSignal): Promise<City[]> => {
  // Simulate network delay (200-500ms)
  await new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, 200 + Math.random() * 300);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    });
  });

  // Filter cities by name (case-insensitive)
  return CITIES.filter((city) =>
    city.name.toLowerCase().includes(query.toLowerCase())
  );
};

// ============================================================================
// APP COMPONENT
// ============================================================================

function App() {
  const [selectedCity, setSelectedCity] = useState<City | null>(null);

  return (
    <div style={{ padding: '2rem', maxWidth: '600px', margin: '0 auto' }}>
      <h1>City Search — Autocomplete Demo</h1>
      <p style={{ color: '#6b7280', marginBottom: '1.5rem' }}>
        Type a city name (e.g., "London", "Ber", "Li"). Try keyboard navigation with ↑ ↓ Enter Escape.
      </p>

      <Autocomplete<City>
        fetchSuggestions={fetchCities}
        onSelect={(city) => setSelectedCity(city)}
        getLabel={(city) => city.name}
        renderItem={(city, query) => (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 500 }}>{city.name}</div>
              <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>{city.country}</div>
            </div>
            <div style={{ fontSize: '0.75rem', color: '#9ca3af' }}>
              Pop: {city.population.toLocaleString()}
            </div>
          </div>
        )}
        placeholder="Search cities..."
        debounceMs={300}
        minChars={1}
      />

      {selectedCity && (
        <div style={{
          marginTop: '2rem',
          padding: '1rem',
          backgroundColor: '#f0fdf4',
          border: '1px solid #86efac',
          borderRadius: '8px'
        }}>
          <h3 style={{ margin: 0 }}>Selected: {selectedCity.name}</h3>
          <p style={{ margin: '0.5rem 0 0', color: '#374151' }}>
            {selectedCity.country} — Population: {selectedCity.population.toLocaleString()}
          </p>
        </div>
      )}
    </div>
  );
}

export default App;
