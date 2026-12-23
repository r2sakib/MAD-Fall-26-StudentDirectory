import { useEffect } from "react";
import { AppState } from "react-native";

// Runs the callback every time the app comes back to the foreground,
// e.g. when the user returns from the device Settings.
export function useAppActive(callback: () => void) {
    useEffect(() => {
        const subscription = AppState.addEventListener("change", (state) => {
            if (state === "active") callback();
        });
        return () => subscription.remove();
    }, [callback]);
}
