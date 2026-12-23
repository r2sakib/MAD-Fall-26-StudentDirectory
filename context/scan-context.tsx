// context/scan-context.tsx

import React, { createContext, useContext, useState } from "react";

// A small shared place to hand the scanned Student ID from the
// scanner screen back to the Add Student form.
interface ScanContextValue {
    scannedId: string | null; // null = nothing waiting to be used
    setScannedId: (id: string | null) => void;
}

const ScanContext = createContext<ScanContextValue | null>(null);

interface ScanProviderProps {
    children: React.ReactNode;
}

export function ScanProvider({ children }: ScanProviderProps) {
    const [scannedId, setScannedId] = useState<string | null>(null);

    return <ScanContext.Provider value={{ scannedId, setScannedId }}>{children}</ScanContext.Provider>;
}

export function useScan(): ScanContextValue {
    const ctx = useContext(ScanContext);
    if (!ctx) {
        throw new Error("useScan must be used inside a ScanProvider");
    }
    return ctx;
}
