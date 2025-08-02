'use client';

import { APIProvider, Map, Marker } from '@vis.gl/react-google-maps';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Terminal } from 'lucide-react';
import React from 'react';

type LatLngLiteral = { lat: number; lng: number };

interface MapViewProps {
  center: LatLngLiteral;
}

export default function MapView({ center }: MapViewProps) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-muted">
        <Alert variant="destructive" className="max-w-md">
          <Terminal className="h-4 w-4" />
          <AlertTitle className="font-headline">Configuration Error</AlertTitle>
          <AlertDescription>
            <p>Google Maps API key is missing.</p>
            <p className="mt-2 text-xs font-mono">
              Please add NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to your .env.local file.
            </p>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <APIProvider apiKey={apiKey}>
      <Map
        mapId="mapnav-map"
        style={{ width: '100%', height: '100%' }}
        defaultCenter={center}
        defaultZoom={13}
        center={center}
        zoom={13}
        gestureHandling={'greedy'}
        disableDefaultUI={true}
        className="transition-all duration-500 ease-in-out"
      >
        <Marker position={center} />
      </Map>
    </APIProvider>
  );
}
