// components/photo-capture.tsx
 
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, Image, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { useAppActive } from "../hooks/use-app-active";
import { showAlert } from "../services/alert";
 
interface PhotoCaptureProps {
    value: string | null; // the current photo as a data URI, or null
    onChange: (photo: string | null) => void;
}
 
export default function PhotoCapture({ value, onChange }: PhotoCaptureProps) {
    // The standard permission hook pattern: [status, requestFunction].
    // permission is null for a moment while the OS is being asked.
    const [permission, requestPermission, getPermission] = useCameraPermissions();
 
    // Re-read the permission when the user comes back from Settings
    useAppActive(getPermission);
 
    // Permanently denied: the OS will not show its dialog again,
    // so only the device Settings can turn the camera back on.
    const isBlocked = permission?.status === "denied" && !permission.canAskAgain;
 
    const cameraRef = useRef<CameraView>(null);
    const [cameraOpen, setCameraOpen] = useState(false);
    const [isTaking, setIsTaking] = useState(false);
 
    // Only one camera preview can be active at a time, so close this
    // one when the user leaves the screen (e.g. to scan an ID).
    useFocusEffect(
        useCallback(() => {
            return () => setCameraOpen(false);
        }, [])
    );
 
    const openCamera = async () => {
        // 1) Already granted: open the camera straight away
        if (permission?.granted) {
            setCameraOpen(true);
            return;
        }
 
        // 2) Not granted yet: ask. This shows the native OS dialog
        //    the first time (status "undetermined").
        const result = await requestPermission();
        if (result.granted) {
            setCameraOpen(true);
        } else {
            // 3) Denied: explain why we need it and what to do next
            showAlert("Camera permission needed", "Allow camera access for this app in your device settings to take a profile photo.");
        }
    };
 
    const takePhoto = async () => {
        if (!cameraRef.current || isTaking) return;
        setIsTaking(true);
        try {
            // base64: true gives us the image as text, so it can travel
            // inside the JSON body of the POST request.
            // A low quality keeps the upload small.
            const photo = await cameraRef.current.takePictureAsync({ quality: 0.2, base64: true });
            if (photo?.base64) {
                onChange(`data:image/jpeg;base64,${photo.base64}`);
            }
            setCameraOpen(false);
        } catch {
            showAlert("Error", "Could not take the photo. Please try again.");
        } finally {
            setIsTaking(false);
        }
    };
 
    const pickFromLibrary = async () => {
        try {
            // Same kind of value as the camera: a small base64 image.
            // The system picker needs no permission from us.
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ["images"],
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.2,
                base64: true,
            });
            if (result.canceled) return;
 
            const asset = result.assets[0];
            if (asset.base64) {
                onChange(`data:${asset.mimeType ?? "image/jpeg"};base64,${asset.base64}`);
            }
        } catch {
            showAlert("Error", "Could not open the photo library. Please try again.");
        }
    };
 
    // ── Live camera view ─────────────────────────────────
    if (cameraOpen) {
        return (
            <View style={styles.container}>
                <Text style={styles.label}>Profile Photo</Text>
                <CameraView ref={cameraRef} style={styles.camera} facing="front" />
                <View style={styles.row}>
                    <Pressable style={[styles.button, styles.primary]} onPress={takePhoto} disabled={isTaking}>
                        {isTaking ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Capture</Text>}
                    </Pressable>
                    <Pressable style={[styles.button, styles.secondary]} onPress={() => setCameraOpen(false)}>
                        <Text style={styles.secondaryText}>Cancel</Text>
                    </Pressable>
                </View>
            </View>
        );
    }
 
    // ── Preview + buttons ────────────────────────────────
    return (
        <View style={styles.container}>
            <Text style={styles.label}>Profile Photo</Text>
            <View style={styles.row}>
                {value ? (
                    <Image source={{ uri: value }} style={styles.preview} />
                ) : (
                    <View style={[styles.preview, styles.placeholder]}>
                        <Text style={styles.placeholderText}>No photo</Text>
                    </View>
                )}
                <View style={styles.column}>
                    <Pressable style={[styles.button, styles.primary]} onPress={openCamera}>
                        <Text style={styles.primaryText}>{value ? "Retake Photo" : "Take Photo"}</Text>
                    </Pressable>
                    <Pressable style={[styles.button, styles.secondary]} onPress={pickFromLibrary}>
                        <Text style={styles.secondaryText}>Choose from Library</Text>
                    </Pressable>
                    {value && (
                        <Pressable style={[styles.button, styles.secondary]} onPress={() => onChange(null)}>
                            <Text style={styles.secondaryText}>Remove</Text>
                        </Pressable>
                    )}
                </View>
            </View>
            {isBlocked && (
                <View style={styles.blocked}>
                    <Text style={styles.blockedText}>Camera access is turned off. Allow it in Settings to take a photo.</Text>
                    <Pressable style={[styles.button, styles.primary]} onPress={() => Linking.openSettings()}>
                        <Text style={styles.primaryText}>Open Settings</Text>
                    </Pressable>
                </View>
            )}
        </View>
    );
}
 
const styles = StyleSheet.create({
    container: { marginBottom: 20 },
    label: { fontSize: 13, fontWeight: "600", color: "#0D1F4E", marginBottom: 8 },
    row: { flexDirection: "row", alignItems: "center", gap: 12 },
    column: { gap: 8 },
    camera: { height: 300, borderRadius: 12, overflow: "hidden", marginBottom: 12 },
    preview: { width: 88, height: 88, borderRadius: 44 },
    placeholder: { backgroundColor: "#E2E8F0", alignItems: "center", justifyContent: "center" },
    placeholderText: { fontSize: 11, color: "#64748B" },
    button: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, alignItems: "center" },
    primary: { backgroundColor: "#0D9488" },
    primaryText: { color: "#FFFFFF", fontWeight: "700", fontSize: 13 },
    secondary: { backgroundColor: "#F0F4F8" },
    secondaryText: { color: "#0D1F4E", fontWeight: "600", fontSize: 13 },
    blocked: { marginTop: 12, padding: 12, borderRadius: 10, backgroundColor: "#FEF2F2", gap: 8, alignItems: "flex-start" },
    blockedText: { fontSize: 12, color: "#DC2626" },
});