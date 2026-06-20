import React, { useState } from 'react'
import '../css/MongoUriPopup.css'

interface MongoUriPopupProps {
  onClose: () => void
  onSubmit: (uri: string) => void
  initialUri?: string
}

export const MongoUriPopup: React.FC<MongoUriPopupProps> = ({ onClose, onSubmit, initialUri }) => {
  const [uri, setUri] = useState(initialUri || '')

  const handleSubmit = () => {
    onSubmit(uri)
  }

  return (
    <div className="mongo-uri-popup-overlay">
      <div className="mongo-uri-popup-content">
        <h3>Enter MongoDB URI</h3>
        <input
          type="password"
          className="mongo-uri-input"
          placeholder="mongodb://... Or mongodb+srv://..."
          value={uri}
          onChange={(e) => setUri(e.target.value)}
        />
        <div className="mongo-uri-buttons">
          <button onClick={handleSubmit} disabled={!uri}>Submit</button>
          <button onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  )
}