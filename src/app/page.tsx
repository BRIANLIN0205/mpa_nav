'use client';

import MapNavControl from '@/components/map-nav-control';

export default function Home() {
  const handleNavigate = (coords: { lat: number; lng: number }) => {
    const url = `https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`;
    window.open(url, '_blank');
  };

  return (
    <main className="flex justify-center bg-background sm:bg-muted">
      <div className="flex h-full w-full max-w-lg flex-col sm:h-[90vh] sm:max-h-[800px] sm:translate-y-[5vh] sm:rounded-2xl sm:border sm:shadow-2xl sm:overflow-hidden">
        <div className="flex-grow bg-background p-4">
            <MapNavControl onNavigate={handleNavigate} />
        </div>
      </div>
    </main>
  );
}
