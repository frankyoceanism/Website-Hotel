import { useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import { Plane, ChevronDown } from 'lucide-react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import './maps.css'

// Lokasi sementara AmbaVille
const HOTEL_POSITION = [-7.2584, 112.7256]

// Custom marker AmbaVille
const hotelIcon = L.divIcon({
  className: 'gh__marker-wrapper',
  html: `
    <div class="gh__marker">
      <span>⌂</span>
    </div>
  `,
  iconSize: [42, 42],
  iconAnchor: [21, 42],
})

export default function GettingHere() {
  const [airportOpen, setAirportOpen] = useState(false)

  return (
    <section className="gh">
      <div className="gh__inner">
        <div className="gh__info">
          <span className="gh__eyebrow">Our Location</span>

          <h2 className="gh__title">Getting Here</h2>

          <div className="gh__hotel">
            <h3>Gloriana Hotel</h3>

            <p className="gh__address">
              Jl. Tentara Genie Pelajar 26
              <br />
              Surabaya, Jawa Timur 60252
              <br />
              Indonesia
            </p>

            <a className="gh__phone" href="tel:+6285733590218">
              Tel: +62 857-3359-0218
            </a>
          </div>

          <div className="gh__accordion">
            <button
              className={`gh__accordion-trigger ${
                airportOpen ? 'is-open' : ''
              }`}
              onClick={() => setAirportOpen(!airportOpen)}
              aria-expanded={airportOpen}
            >
              <Plane className="gh__accordion-icon" size={22} />

                <span className="gh__accordion-label">
                Airport Transfer
                </span>

                <ChevronDown
                className={`gh__chevron ${airportOpen ? 'is-open' : ''}`}
                size={22}
                />
            </button>

            <div
              className={`gh__accordion-content ${
                airportOpen ? 'is-open' : ''
              }`}
            >
              <div className="gh__accordion-inner">
                <div className="gh__airport-details">
                  <h4>Surabaya Juanda International Airport</h4>

                  <div className="gh__airport-meta">
                    <span>Distance</span>
                    <strong>Approx. 25 km</strong>
                  </div>

                  <div className="gh__airport-meta">
                    <span>Service</span>
                    <strong>24 Hours</strong>
                  </div>

                  <div className="gh__airport-meta">
                    <span>Price</span>
                    <strong>Rp200.000</strong>
                  </div>

                  <p className="gh__airport-description">
                    Enjoy a convenient journey between the hotel and
                    Juanda International Airport with our private
                    pickup and drop-off service.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="gh__map">
          <MapContainer
            center={HOTEL_POSITION}
            zoom={15}
            scrollWheelZoom={false}
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            <Marker position={HOTEL_POSITION} icon={hotelIcon}>
              <Popup>
                <strong>Gloriana</strong>
                <br />
                Surabaya, Indonesia
              </Popup>
            </Marker>
          </MapContainer>
        </div>
      </div>
    </section>
  )
}
