// components/student-detail.tsx

import { useEffect, useState } from "react";
import { Alert, Linking, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useStudents } from "../context/students-context";
import { Student } from "../data/students";
import { showAlert } from "../services/alert";
import { api } from "../services/api";

interface StudentDetailProps {
    student: Student;
}

export default function StudentDetail({ student }: StudentDetailProps) {
    // Week 5: dispatch is available from the global context
    const { dispatch } = useStudents();

        // Week 8: the freshest copy of this student, fetched from the server
    const [fresh, setFresh] = useState<Student | null>(null);

    useEffect(() => {
        let cancelled = false; // ignore the response if the card changed or closed

        api.get<Student>(`/students/${student.id}`)
            .then(({ data }) => {
                if (!cancelled) setFresh(data);
            })
            .catch((err) => {
                // 404 or network error: keep showing the list's copy
                console.error(err);
            });

        return () => {
            cancelled = true;
        };
    }, [student.id]); // re-fetch whenever a different student is opened

    // Use the server copy only if it belongs to the student currently shown;
    // otherwise fall back to the prop so a stale card never flashes
    const shown = fresh?.id === student.id ? fresh : student;

    // Week 8: edit mode for the bio
    const [isEditing, setIsEditing] = useState(false);
    const [draftBio, setDraftBio] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    // Leave edit mode if a different student is opened
    useEffect(() => {
        setIsEditing(false);
    }, [student.id]);

    const startEditing = () => {
        setDraftBio(shown.bio); // pre-fill with the current bio
        setIsEditing(true);
    };

    const saveBio = async () => {
        setIsSaving(true);
        try {
            // Send only the field that changed
            const { data } = await api.patch<Student>(`/students/${student.id}`, { bio: draftBio });
            dispatch({ type: "UPDATE_STUDENT", payload: data }); // update the list
            setFresh(data); // update this card (it prefers the server copy)
            setIsEditing(false);
        } catch {
            showAlert("Error", "Could not save the bio. Is the server running?");
        } finally {
            setIsSaving(false);
        }
    };

    // Coordinates are optional. Compare with undefined, because 0 is a valid value.
    const hasCoordinates = student.latitude !== undefined && student.longitude !== undefined;

    // Opens the maps app if there is one, otherwise the browser
    const openInMaps = async () => {
        try {
            await Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${student.latitude},${student.longitude}`);
        } catch {
            showAlert("Error", "Could not open the map.");
        }
    };

    const removeStudent = async () => {
    try {
        await api.delete(`/students/${student.id}`);
        // Only remove from context after the server confirms
        dispatch({ type: "REMOVE_STUDENT", payload: student.id });
    } catch {
        showAlert("Error", "Could not remove student. Is the server running?");
    }
    };
 
// handleRemove stays exactly as it is: it still asks for confirmation
// (Alert.alert, or window.confirm on web) and then calls removeStudent.

    // Ask for confirmation, then remove the student from the global list.
    // Alert.alert does nothing in the web browser, so on web we use the
    // browser's own confirm dialog instead.
    const handleRemove = () => {
        const message = `Remove ${student.name} from the directory?`;

        if (Platform.OS === "web") {
            if (window.confirm(message)) {
                removeStudent();
            }
            return;
        }

        Alert.alert("Remove Student", message, [
            { text: "Cancel", style: "cancel" },
            { text: "Remove", style: "destructive", onPress: removeStudent },
        ]);
    };

    return (
        <View style={styles.card}>
            {/* Header row: name + department */}
            <Text style={styles.name}>{shown.name}</Text>
            <Text style={styles.department}>{student.department}</Text>
{student.location ? <Text style={styles.location}>📍 {student.location}</Text> : null}
            {hasCoordinates && (
                <Pressable style={styles.mapsButton} onPress={openInMaps}>
                    <Text style={styles.mapsText}>Open in Maps</Text>
                </Pressable>
            )}
            <Text style={styles.idBadge}>ID: {shown.studentId}</Text>

            <View style={styles.divider} />

            {/* Bio */}
            <View style={styles.aboutHeader}>
                <Text style={styles.sectionLabelInline}>About</Text>
                {!isEditing && (
                    <Pressable onPress={startEditing} hitSlop={8}>
                        <Text style={styles.editLink}>Edit Bio</Text>
                    </Pressable>
                )}
            </View>
            {isEditing ? (
                <View style={styles.editBox}>
                    <TextInput
                        style={styles.bioInput}
                        value={draftBio}
                        onChangeText={setDraftBio}
                        multiline
                        autoFocus
                        placeholder="Write a short bio"
                    />
                    <View style={styles.editActions}>
                        <Pressable style={styles.cancelButton} onPress={() => setIsEditing(false)} disabled={isSaving}>
                            <Text style={styles.cancelText}>Cancel</Text>
                        </Pressable>
                        <Pressable style={styles.saveButton} onPress={saveBio} disabled={isSaving}>
                            <Text style={styles.saveText}>{isSaving ? "Saving..." : "Save"}</Text>
                        </Pressable>
                    </View>
                </View>
            ) : (
                <Text style={styles.bio}>{shown.bio}</Text>
            )}

            {/* Skills */}
            <Text style={styles.sectionLabel}>Skills</Text>
            <View style={styles.skillsRow}>
                {shown.skills.map((skill, index) => (
                    <View key={index} style={styles.skillBadge}>
                        <Text style={styles.skillText}>{skill}</Text>
                    </View>
                ))}
            </View>

            {/* Week 5: remove this student from the directory */}
            <Pressable style={styles.removeButton} onPress={handleRemove}>
                <Text style={styles.removeText}>Remove from Directory</Text>
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        margin: 12,
        padding: 20,
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        elevation: 3,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
    },
    name: {
        fontSize: 18,
        fontWeight: "bold",
        color: "#0D1F4E",
        marginBottom: 2,
    },
    department: {
        fontSize: 13,
        color: "#0D9488",
        marginBottom: 6,
    },
    idBadge: {
        fontSize: 11,
        color: "#0D9488",
        backgroundColor: "#E1F5EE",
        alignSelf: "flex-start",
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderRadius: 20,
        overflow: "hidden",
        marginBottom: 14,
    },
    divider: {
        height: 1,
        backgroundColor: "#F1F5F9",
        marginBottom: 14,
    },
    sectionLabel: {
        fontSize: 11,
        fontWeight: "700",
        color: "#94A3B8",
        textTransform: "uppercase",
        letterSpacing: 1,
        marginBottom: 6,
    },
    aboutHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 6,
    },
    sectionLabelInline: {
        fontSize: 11,
        fontWeight: "700",
        color: "#94A3B8",
        textTransform: "uppercase",
        letterSpacing: 1,
    },
    editLink: {
        fontSize: 12,
        fontWeight: "600",
        color: "#0D9488",
    },
    editBox: {
        marginBottom: 14,
    },
    bioInput: {
        minHeight: 80,
        borderWidth: 1,
        borderColor: "#CBD5E1",
        borderRadius: 8,
        padding: 10,
        fontSize: 13,
        color: "#334155",
        textAlignVertical: "top",
    },
    editActions: {
        flexDirection: "row",
        justifyContent: "flex-end",
        gap: 8,
        marginTop: 8,
    },
    cancelButton: {
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: "#CBD5E1",
    },
    cancelText: {
        fontSize: 12,
        color: "#64748B",
        fontWeight: "600",
    },
    saveButton: {
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 8,
        backgroundColor: "#0D9488",
    },
    saveText: {
        fontSize: 12,
        color: "#FFFFFF",
        fontWeight: "700",
    },
    bio: {
        fontSize: 13,
        color: "#64748B",
        lineHeight: 20,
        marginBottom: 14,
    },
    skillsRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
    },
    skillBadge: {
        backgroundColor: "#EFF6FF",
        borderRadius: 20,
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderWidth: 1,
        borderColor: "#BFDBFE",
    },
    skillText: {
        fontSize: 12,
        color: "#1D4ED8",
        fontWeight: "500",
    },
    removeButton: {
        marginTop: 16,
        paddingVertical: 10,
        alignItems: "center",
        borderRadius: 8,
        borderWidth: 1,
        borderColor: "#EF4444",
    },
    removeText: {
        color: "#EF4444",
        fontSize: 13,
        fontWeight: "600",
    },
    location: { fontSize: 13, color: "#64748B", marginTop: 4 },
    mapsButton: { alignSelf: "flex-start", backgroundColor: "#0D9488", paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8, marginVertical: 8 },
    mapsText: { fontSize: 12, color: "#FFFFFF", fontWeight: "700" },
});
