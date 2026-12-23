// app/scan-id.tsx

import { useScan } from "@/context/scan-context";
import { STUDENT_ID_PATTERN } from "@/data/students";
import { useAppActive } from "@/hooks/use-app-active";
import { CameraView, useCameraPermissions } from "expo-camera";
import { router } from "expo-router";
import { useRef } from "react";
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from "react-native";

export default function ScanIdScreen() {
    const { setScannedId } = useScan();
    const [permission, requestPermission, getPermission] = useCameraPermissions();

    // Re-read the permission when the user comes back from Settings
    useAppActive(getPermission);

    // onBarcodeScanned fires many times per second. A ref changes
    // immediately (no re-render), so only the first match is accepted.
    const acceptedRef = useRef(false);

    const handleScan = (data: string) => {
        if (acceptedRef.current) return;

        const id = data.trim();
        if (!STUDENT_ID_PATTERN.test(id)) return; // not a student ID: keep scanning

        acceptedRef.current = true;
        setScannedId(id);
        router.back();
    };

    // permission is null for a moment while the status is being read
    if (!permission) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color="#0D9488" />
            </View>
        );
    }

    // Not granted: explain why, then ask or send the user to Settings
    if (!permission.granted) {
        const isBlocked = permission.status === "denied" && !permission.canAskAgain;

        return (
            <View style={styles.center}>
                <Text style={styles.message}>
                    {isBlocked ? "Camera access is turned off. Allow it in Settings to scan a student ID." : "The camera is needed to scan the QR code of a student ID."}
                </Text>
                <Pressable style={styles.button} onPress={() => (isBlocked ? Linking.openSettings() : requestPermission())}>
                    <Text style={styles.buttonText}>{isBlocked ? "Open Settings" : "Allow Camera"}</Text>
                </Pressable>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <CameraView
                style={styles.camera}
                facing="back"
                barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
                onBarcodeScanned={({ data }) => handleScan(data)}
            />
            <Text style={styles.hint}>Point the camera at a QR code with an ID like 22-12345-1</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#0D1F4E" },
    camera: { flex: 1 },
    hint: { padding: 20, paddingBottom: 40, fontSize: 13, color: "#FFFFFF", textAlign: "center" },
    center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, backgroundColor: "#FFFFFF" },
    message: { fontSize: 14, color: "#64748B", textAlign: "center", lineHeight: 20, marginBottom: 16 },
    button: { backgroundColor: "#0D9488", paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, alignItems: "center" },
    buttonText: { color: "#FFFFFF", fontWeight: "700", fontSize: 13 },
});
