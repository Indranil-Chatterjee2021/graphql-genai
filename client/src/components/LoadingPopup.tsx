import React from 'react'
import '../css/LoadingPopup.css'

export const LoadingPopup: React.FC = () => {
  return (
    <div className="loading-popup-overlay">
      <div className="loading-popup">
        <h4>
          <span className="spinning-message">⏳</span> Fetching data, please wait...
        </h4>
      </div>
    </div>
  )
}