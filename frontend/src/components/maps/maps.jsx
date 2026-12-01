import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

export default function TestMap() {
    return (
        <MapContainer
            center={[-7.25, 112.75]}
            zoom={13}
            style={{ height: '400px', width: '100%' }}
        >
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <Marker position={[-7.25, 112.75]}>
                <Popup>
                Our Lovely Gloriana
                </Popup>
            </Marker>
        </MapContainer>
    )
}