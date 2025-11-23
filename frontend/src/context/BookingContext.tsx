import React, { createContext, useContext, useMemo, useState, useCallback } from 'react';

export interface RecommendationResult {
  bookingId?: string;
  vehiclesOrdered?: any[];
  protectionsOrdered?: any[];
  addonsSuggested?: any[];
  explanations?: string[];
  [key: string]: any;
}

interface BookingContextValue {
  intake: any;
  bookingId: string | null;
  recommendationResult: RecommendationResult | null;
  vehiclesOrdered: any[];
  protectionsOrdered: any[];
  addonsSuggested: any[];
  selectedVehicle: any;
  selectedProtection: any;
  selectedAddons: any[];
  aiHint: string | null;
  smartGuardTips: string | null;
  completedBooking: any;
  confirmationNumber?: string | null;
  behaviorCategory?: string | null;
  setIntake: (intake: any) => void;
  setRecommendationResult: (result: RecommendationResult | null) => void;
  setSelectedVehicle: (vehicle: any) => void;
  setSelectedProtection: (protection: any) => void;
  setSelectedAddons: (addons: any[]) => void;
  setSmartGuardTips: (text: string | null) => void;
  setCompletedBooking: (booking: any) => void;
  setBehaviorCategory: (category: string | null) => void;
  resetBooking: () => void;
}

const BookingContext = createContext<BookingContextValue | undefined>(undefined);

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [intake, setIntake] = useState<any>(null);
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [recommendationResult, setRecommendationResultState] = useState<RecommendationResult | null>(null);
  const [vehiclesOrdered, setVehiclesOrdered] = useState<any[]>([]);
  const [protectionsOrdered, setProtectionsOrdered] = useState<any[]>([]);
  const [addonsSuggested, setAddonsSuggested] = useState<any[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<any>(null);
  const [selectedProtection, setSelectedProtection] = useState<any>(null);
  const [selectedAddons, setSelectedAddons] = useState<any[]>([]);
  const [aiHint, setAiHint] = useState<string | null>(null);
  const [smartGuardTips, setSmartGuardTips] = useState<string | null>(null);
  const [completedBooking, setCompletedBooking] = useState<any>(null);
  const [confirmationNumber, setConfirmationNumber] = useState<string | null>(null);
  const [behaviorCategory, setBehaviorCategory] = useState<string | null>(null);

  const setRecommendationResult = (result: RecommendationResult | null) => {
    setRecommendationResultState(result);
    setBookingId(result?.bookingId || result?.booking?.id || result?.id || null);
    setVehiclesOrdered(result?.vehiclesOrdered || []);
    setProtectionsOrdered(result?.protectionsOrdered || []);
    setAddonsSuggested(result?.addonsSuggested || []);
    setAiHint(result?.explanations?.[0] || null);
  };

  const resetBooking = useCallback(() => {
    setIntake(null);
    setBookingId(null);
    setRecommendationResultState(null);
    setVehiclesOrdered([]);
    setProtectionsOrdered([]);
    setAddonsSuggested([]);
    setSelectedVehicle(null);
    setSelectedProtection(null);
    setSelectedAddons([]);
    setAiHint(null);
    setSmartGuardTips(null);
    setCompletedBooking(null);
    setConfirmationNumber(null);
    setBehaviorCategory(null);
  }, []);

  const value = useMemo(
    () => ({
      intake,
      bookingId,
      recommendationResult,
      vehiclesOrdered,
      protectionsOrdered,
      addonsSuggested,
      selectedVehicle,
      selectedProtection,
      selectedAddons,
      setSelectedAddons,
      aiHint,
      smartGuardTips,
      completedBooking,
      confirmationNumber,
      behaviorCategory,
      setIntake,
      setRecommendationResult,
      setSelectedVehicle,
      setSelectedProtection,
      setSmartGuardTips,
      setCompletedBooking,
      setBehaviorCategory,
      resetBooking,
    }),
    [
      intake,
      bookingId,
      recommendationResult,
      vehiclesOrdered,
      protectionsOrdered,
      addonsSuggested,
      selectedVehicle,
      selectedProtection,
      selectedAddons,
      setSelectedAddons,
      aiHint,
      smartGuardTips,
      completedBooking,
      confirmationNumber,
      behaviorCategory,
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
