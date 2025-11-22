import React, { createContext, useContext, useMemo, useState } from 'react';

export interface RecommendationResult {
  bookingId?: string;
  vehiclesOrdered?: any[];
  protectionsOrdered?: any[];
  addonsSuggested?: any[];
  explanations?: string[];
  [key: string]: any;
}

interface BookingContextValue {
  bookingId: string | null;
  recommendationResult: RecommendationResult | null;
  vehiclesOrdered: any[];
  protectionsOrdered: any[];
  addonsSuggested: any[];
  selectedVehicle: any;
  selectedProtection: any;
  aiHint: string | null;
  setRecommendationResult: (result: RecommendationResult | null) => void;
  setSelectedVehicle: (vehicle: any) => void;
  setSelectedProtection: (protection: any) => void;
  resetBooking: () => void;
}

const BookingContext = createContext<BookingContextValue | undefined>(undefined);

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [recommendationResult, setRecommendationResultState] = useState<RecommendationResult | null>(null);
  const [vehiclesOrdered, setVehiclesOrdered] = useState<any[]>([]);
  const [protectionsOrdered, setProtectionsOrdered] = useState<any[]>([]);
  const [addonsSuggested, setAddonsSuggested] = useState<any[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<any>(null);
  const [selectedProtection, setSelectedProtection] = useState<any>(null);
  const [aiHint, setAiHint] = useState<string | null>(null);

  const setRecommendationResult = (result: RecommendationResult | null) => {
    setRecommendationResultState(result);
    setBookingId(result?.bookingId || result?.booking?.id || result?.id || null);
    setVehiclesOrdered(result?.vehiclesOrdered || []);
    setProtectionsOrdered(result?.protectionsOrdered || []);
    setAddonsSuggested(result?.addonsSuggested || []);
    setAiHint(result?.explanations?.[0] || null);
  };

  const resetBooking = () => {
    setBookingId(null);
    setRecommendationResultState(null);
    setVehiclesOrdered([]);
    setProtectionsOrdered([]);
    setAddonsSuggested([]);
    setSelectedVehicle(null);
    setSelectedProtection(null);
    setAiHint(null);
  };

  const value = useMemo(
    () => ({
      bookingId,
      recommendationResult,
      vehiclesOrdered,
      protectionsOrdered,
      addonsSuggested,
      selectedVehicle,
      selectedProtection,
      aiHint,
      setRecommendationResult,
      setSelectedVehicle,
      setSelectedProtection,
      resetBooking,
    }),
    [
      bookingId,
      recommendationResult,
      vehiclesOrdered,
      protectionsOrdered,
      addonsSuggested,
      selectedVehicle,
      selectedProtection,
      aiHint,
    ]
  );

  return <BookingContext.Provider value={value}>{children}</BookingContext.Provider>;
}

export function useBooking() {
  const ctx = useContext(BookingContext);
  if (!ctx) {
    throw new Error('useBooking must be used within a BookingProvider');
  }
  return ctx;
}
