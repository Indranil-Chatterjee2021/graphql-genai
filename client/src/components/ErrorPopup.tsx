import React from 'react'
import '../css/ErrorPopup.css'

interface ErrorPopupProps {
  message: string
  onClose: () => void
}

export const ErrorPopup: React.FC<ErrorPopupProps> = ({ message, onClose }) => {
  return (
    <div className="error-popup-overlay">
      <div className="error-popup">
        <h3>⚠️ Error</h3>
        <p>{message}</p>
        <button onClick={onClose}>Close</button>
      </div>
    </div>
  )
}