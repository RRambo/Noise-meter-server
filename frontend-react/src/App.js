import React, { useState, useEffect } from 'react';
import { dataAPI, locationAPI } from './services/api';
import SettingsPanel from './components/SettingsPanel';
import NoiseMeter from './components/NoiseMeter';
import StatsCards from './components/StatsCards';
import NoiseAnalytics from './components/NoiseAnalytics';
import AlertToast from './components/AlertToast';
import AlertHistory from './components/AlertHistory';
import { playAlertSound } from './utils/audioUtils';
import 'bootstrap/dist/css/bootstrap.min.css';
import './styles/App.css';

// Device id currently hardcoded here
// In a future implementation, should be configurable
const DEVICE_ID = 'arduino_001';

const READ_EVERY = 3000; // ms between two readings
const ALERT_PAUSE = 180000; // ms before the same room is warned about again

function App() {
  // State for locations
  const [locations, setLocations] = useState([]);
  const [chosenLocation, setChosenLocation] = useState(null);
  const [newLocationName, setNewLocationName] = useState('');
  const [loading, setLoading] = useState(true);

  // State for settings - read value from localStorage
  const [threshold, setThreshold] = useState(75);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // The latest reading of the sensor, null until the first one arrives
  const [latestData, setlatestData] = useState(null);

  // Stats data state - use sessionStorage for dailyPeak
  const [dailyPeak, setDailyPeak] = useState(() => {
    const saved = sessionStorage.getItem('dailyPeak');
    return saved ? parseInt(saved) : 0;
  });
  const [weeklyAverage, setWeeklyAverage] = useState(() => {
    const saved = sessionStorage.getItem('weeklyAverage');
    return saved ? parseInt(saved) : 0;
  });

  // Alert state
  const [currentAlert, setCurrentAlert] = useState(null);
  const [alertHistory, setAlertHistory] = useState(() => {
    const saved = sessionStorage.getItem('alertHistory');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (error) {
        console.error('Error parsing alert history:', error);
        return [];
      }
    }
    return [];
  });
  const [lastAlertTime, setLastAlertTime] = useState(null);

  // Save dailyPeak and weeklyAverage to sessionStorage 
  useEffect(() => {
    sessionStorage.setItem('dailyPeak', dailyPeak);
    sessionStorage.setItem('weeklyAverage', weeklyAverage);
  }, [dailyPeak, weeklyAverage]);

  // Gets the latest sound level data every few seconds
  useEffect(() => {
    getLatestData(DEVICE_ID);
    const interval = setInterval(() => getLatestData(DEVICE_ID), READ_EVERY);

    return () => clearInterval(interval);
  }, []);

  // Compares every new reading with the limit, once the room and its limit are known
  useEffect(() => {
    if (loading || !latestData || latestData.sound_level <= threshold) return;

    const now = Date.now();
    if (lastAlertTime && now - lastAlertTime < ALERT_PAUSE) return;

    const alert = {
      roomName: chosenLocation?.name || 'Unknown Room',
      noiseLevel: latestData.sound_level,
      threshold: threshold,
      time: new Date(now).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      timestamp: now
    };

    setCurrentAlert(alert);
    playAlertSound();
    setAlertHistory(prev => [alert, ...prev]);
    setLastAlertTime(now);
  }, [loading, latestData, threshold, lastAlertTime, chosenLocation]);

  // Load locations on mount
  useEffect(() => {
    loadLocations();
  }, []);

  // Save alert history to sessionStorage
  useEffect(() => {
    sessionStorage.setItem('alertHistory', JSON.stringify(alertHistory));
  }, [alertHistory]);

  // Clear alert history at midnight
  useEffect(() => {
    const checkMidnight = () => {
      const now = new Date();
      const savedDate = localStorage.getItem('lastAlertDate');
      const today = now.toDateString();

      if (savedDate !== today) {
        setAlertHistory([]);
        sessionStorage.removeItem('alertHistory');
        localStorage.setItem('lastAlertDate', today);
      }
    };

    checkMidnight();
    const interval = setInterval(checkMidnight, 60000);
    return () => clearInterval(interval);
  }, []);

  // Get the latest sound level data
  const getLatestData = async (deviceID) => {
    try {
      const response = await dataAPI.getById(deviceID);
      setlatestData(response.data);
    } catch (error) {
      console.error('Error fetching latest data: ', error);
    }
  }

  const loadLocations = async () => {
    let newLocation
    try {
      setLoading(true);
      const response = await locationAPI.getAll();
      const locationData = response.data.locations || [];
      setLocations(locationData);

      // Find the chosen location
      const chosen = locationData.find(loc => loc.chosen);
      newLocation = chosen
      setChosenLocation(chosen);
      setThreshold(chosen.threshold);
    } catch (error) {
      console.error('Error loading locations:', error);
    } finally {
      setLoading(false);
    }
    if (newLocationName !== '' || !chosenLocation) {
      try {
        await locationAPI.updateThreshold(newLocation.id, parseFloat(threshold));
      } catch (error) {
        console.error('Error updating threshold', error);
      }
    } else {
      handleThresholdChange(newLocation.threshold)
    }
  };

  const getWeeklySummary = async (room) => {
    try { 
      // Daily peak statCard is updated in the NoiseAnalytics component, whenever daily chartData is generated.      

      // Try to get real data from API
      const response = await dataAPI.getByRoom(room);
      return response.data || [];
    }
    catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const getDailySummary = async (room, date) => {
        // Gets data from a specific room measured during a specific day
        try {
            // all this to set the date to midnight without changing the selectedDate
            let y, m, d;
            y = date.getFullYear();
            m = date.getMonth() + 1;
            d = date.getDate();

            const utcMid = new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0));

            const response = await dataAPI.getDailySummary(room, utcMid.toISOString());
            // Do something with the fetched data
            return response.data
        } catch (error) {
            console.error('Error fetching daily summary:', error);
        }
    };

  const handleLocationChange = async (locationId) => {
    try {
      await locationAPI.setChosen(locationId);
      setIsDropdownOpen(false);
      await loadLocations();
    } catch (error) {
      console.error('Error changing location:', error);
      alert('Failed to change location');
    }
  };

  // Add a new location
  const handleAddLocation = async (e) => {
    e.preventDefault();
    if (!newLocationName.trim()) return;

    try {
      await locationAPI.create(newLocationName.trim());
      setNewLocationName('');
      await loadLocations();
    } catch (err) {
      console.error('Error adding location:', err);
      alert('Failed to add location.');
    }
  };

  // Delete a location
  const handleDeleteLocation = async (id, name, e) => {
    e.stopPropagation();

    if (!window.confirm(`Are you sure you want to delete location (${name})?`)) {
      return;
    }

    try {
      await locationAPI.delete(id);
      await loadLocations();
      setIsDropdownOpen(false);
    } catch (err) {
      console.error('Error deleting location:', err);
      alert('Failed to delete location.');
    }
    handleThresholdUpdate(threshold)
  };

  const handleThresholdChange = async (newThreshold) => {
    setThreshold(newThreshold);
  };

  const handleThresholdUpdate = async (newThreshold) => {
    try {
      await locationAPI.updateThreshold(chosenLocation.id, parseFloat(newThreshold));
    } catch (error) {
      console.error('Error updating threshold', error);
    }
  }

  // Close toast
  const handleCloseToast = () => {
    setCurrentAlert(null);
  };

  if (loading) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/*Alert*/}
      <AlertToast alert={currentAlert} onClose={handleCloseToast} />
      {/* Header */}
      <header className="app-header text-center mb-4">
        <h1 className="app-title">Kindergarten Noise Meter</h1>
        <p className="app-subtitle text-muted">
          Monitor and analyze classroom noise levels
        </p>
      </header>

      {/* Main Content Grid */}
      <div className="container-fluid">
        <div className="row g-4">
          {/* Left Column - Settings */}
          <div className="col-lg-4">
            <SettingsPanel
              locations={locations}
              chosenLocation={chosenLocation}
              onLocationAdd={handleAddLocation}
              newLocationName={newLocationName}
              setNewLocationName={setNewLocationName}
              onLocationChange={handleLocationChange}
              onLocationDelete={handleDeleteLocation}
              isDropdownOpen={isDropdownOpen}
              setIsDropdownOpen={setIsDropdownOpen}
              threshold={threshold}
              onThresholdChange={handleThresholdChange}
              onThresholdUpdate={handleThresholdUpdate}
            />
            {/* Alert History */}
            <AlertHistory alerts={alertHistory} />
          </div>

          {/* Right Column - Noise Meter */}
          <div className="col-lg-8">
            <NoiseMeter
              currentLevel={latestData ? latestData.sound_level : 0}
              threshold={threshold}
              roomName={chosenLocation?.name || 'No Room Selected'}
            />
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="mt-4">
          <StatsCards
            dailyPeak={dailyPeak}
            weeklyAverage={weeklyAverage}
            monitoringRoom={chosenLocation?.name || 'None'}
          // isActive={!!chosenLocation}
          // Though this attribute is in the prototype design, I didn't find it useful for now, in application.
          />
        </div>

        <NoiseAnalytics roomName={chosenLocation?.name || 'None'}
          allLocations={locations}
          getDailySummary={getDailySummary}
          setDailyPeak={setDailyPeak}
          getWeeklySummary={getWeeklySummary}
          setWeeklyAverage={setWeeklyAverage}
        />
      </div>
    </div>

  );

}

export default App;