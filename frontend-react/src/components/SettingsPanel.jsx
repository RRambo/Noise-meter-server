import React, { useRef, useEffect } from 'react';
import '../styles/SettingsPanel.css';

function SettingsPanel({
  locations,
  chosenLocation,
  onLocationAdd,
  newLocationName,
  setNewLocationName,
  onLocationChange,
  onLocationDelete,
  isDropdownOpen,
  setIsDropdownOpen,
  threshold,
  onThresholdChange,
  onThresholdUpdate
}) {
  const dropdownRef = useRef(null);
  // Close dropdown when clicking outside of it
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [setIsDropdownOpen]);

  return (
    <section className="settings-panel">
      <h2>Room and limit</h2>

      {/* Listening Room Selector */}
      <div className="setting" ref={dropdownRef}>
        <span className="setting-label">Room</span>
        <button
          type="button"
          className="form-select"
          onClick={() => setIsDropdownOpen(prev => !prev)}
          aria-expanded={isDropdownOpen}
          aria-label={`Room: ${chosenLocation ? chosenLocation.name : 'none chosen'}`}
        >
          {chosenLocation ? chosenLocation.name : 'Choose a room'}
        </button>

        {isDropdownOpen && (
          <ul className="room-list">
            {locations.length === 0 ? (
              <li className="room-list-empty">No rooms yet</li>
            ) : (
              locations.map(location => (
                <li key={location.id}>
                  <button
                    type="button"
                    className="room-choose"
                    aria-current={location.id === chosenLocation?.id}
                    onClick={() => {
                      onLocationChange(location.id)
                      setIsDropdownOpen(false);
                    }}
                  >
                    {location.name}
                  </button>
                  <button
                    type="button"
                    className="room-delete"
                    onClick={(e) => onLocationDelete(location.id, location.name, e)}
                    aria-label={`Delete ${location.name}`}
                  >
                    Delete
                  </button>
                </li>
              ))
            )}
          </ul>
        )}
      </div>

      {/* Noise Threshold Slider */}
      <div className="setting">
        <label className="setting-label" htmlFor="limit">
          Warn above <strong>{threshold} dB</strong>
        </label>
        <input
          id="limit"
          type="range"
          className="form-range"
          min="30"
          max="120"
          step="5"
          value={threshold}
          onChange={(e) => onThresholdChange(parseInt(e.target.value, 10))}
          onPointerUp={(e) => onThresholdUpdate(parseInt(e.target.value, 10))}
          onKeyUp={(e) => onThresholdUpdate(parseInt(e.target.value, 10))}
        />
      </div>

      {/* Add location form */}
      <form className="setting add-room" onSubmit={onLocationAdd}>
        <label className="setting-label" htmlFor="new-room">New room</label>
        <input
          id="new-room"
          type="text"
          className="form-control"
          value={newLocationName}
          onChange={(e) => setNewLocationName(e.target.value)}
          required
        />
        <button type="submit" className="button">Add</button>
      </form>
    </section>
  );
}

export default SettingsPanel;
