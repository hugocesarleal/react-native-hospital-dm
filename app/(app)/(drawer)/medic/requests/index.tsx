import React, { useState, useEffect } from 'react';
import { 
    StyleSheet, 
    Text, 
    View, 
    TextInput, 
    Pressable, 
    FlatList,
    Dimensions,
    KeyboardAvoidingView,
    Platform,
    Switch,
    ActivityIndicator,
    Alert
} from "react-native";
import Header from "../../../../../components/HeaderMedic";
import { StatusBar } from "expo-status-bar";
import { FontAwesome6 } from "@expo/vector-icons";

// Backend Imports
import { 
    collection, 
    query, 
    where, 
    onSnapshot, 
    doc, 
    updateDoc, 
    serverTimestamp 
} from 'firebase/firestore';
import { db, auth } from '../../../../../firebase.config';

const { width, height } = Dimensions.get('window');

const RequestItem = ({ request, onAnswer }: any) => {
    const [expanded, setExpanded] = useState(false);
    const [isAccepted, setIsAccepted] = useState(true); 
    const [note, setNote] = useState('');
    const [saving, setSaving] = useState(false);

    const getIconName = (type: string) => {
        switch (type) {
            case 'medication': return 'pills';
            case 'pain': return 'face-grimace';
            case 'water': return 'glass-water';
            case 'bed': return 'bed';
            default: return 'bell';
        }
    };

    const handleAnswerRequest = async () => {
        setSaving(true);
        const status = isAccepted ? 'accepted' : 'declined';
        await onAnswer(request.id, status, note);
        setSaving(false);
        setExpanded(false); 
        setNote('');
    };

    return (
        <View style={styles.requestItemContainer}>
            <Pressable 
                style={({ pressed }) => [styles.requestHeader, expanded && styles.requestHeaderExpanded, pressed && styles.buttonPressed]}
                onPress={() => setExpanded(!expanded)}
            >
                <View style={styles.requestIconContainer}>
                    <FontAwesome6 name={getIconName(request.type)} size={width * 0.06} color="#1d1e24" />
                </View>
                <View style={styles.requestInfo}>
                    <View style={styles.patientInfoRow}>
                        <Text style={styles.patientName}>{request.patientName || "Unknown"}</Text>
                        {(request.ward || request.bed) && (
                            <Text style={styles.patientLocation}>{request.ward} - {request.bed}</Text>
                        )}
                    </View>
                    <Text style={styles.requestText}>{request.title || request.requestText}</Text>
                    <Text style={styles.dateTime}>
                        {request.createdAt?.seconds ? new Date(request.createdAt.seconds * 1000).toLocaleString('pt-PT') : 'Just now'}
                    </Text>
                </View>
                <FontAwesome6 name={expanded ? "chevron-down" : "chevron-left"} size={20} color="#1d1e24" />
            </Pressable>

            {expanded && (
                <View style={styles.requestBody}>
                    <View style={styles.triangle} />
                    <View style={styles.responseForm}>
                        <Text style={styles.formLabel}>Action:</Text>
                        <View style={styles.switchContainer}>
                            <Text style={[styles.switchLabel, !isAccepted && {color: '#EC5A6D', fontWeight: 'bold'}]}>Refuse</Text>
                            <Switch
                                trackColor={{ false: "#EC5A6D", true: "#5BDE4F" }} 
                                thumbColor={"#fff"} 
                                onValueChange={() => setIsAccepted(!isAccepted)}
                                value={isAccepted}
                                style={{ transform: [{ scaleX: 1.1 }, { scaleY: 1.1 }], marginHorizontal: 10 }}
                            />
                            <Text style={[styles.switchLabel, isAccepted && {color: '#5BDE4F', fontWeight: 'bold'}]}>Accept</Text>
                        </View>

                        <Text style={styles.formLabel}>Note (Optional):</Text>
                        <TextInput
                            style={styles.noteInput}
                            placeholder="Add a comment..."
                            placeholderTextColor="#666"
                            value={note}
                            onChangeText={setNote}
                            multiline
                        />

                        <Pressable 
                            style={[styles.answerButton, saving && { opacity: 0.5 }]}
                            onPress={handleAnswerRequest}
                            disabled={saving}
                        >
                            {saving ? <ActivityIndicator color="#1d1e24" /> : <Text style={styles.answerButtonText}>Submit Response</Text>}
                        </Pressable>
                    </View>
                </View>
            )}
        </View>
    );
};

export default function ManageRequests() {
    const [searchQuery, setSearchQuery] = useState('');
    const [requests, setRequests] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const user = auth.currentUser;
        if (!user) return;

        // REMOVIDO orderBy para evitar necessidade de índice composto
        const q = query(
            collection(db, "requests"), 
            where("status", "==", "waiting"),
            where("attendingDoctorIds", "array-contains", user.uid)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const list = snapshot.docs.map(doc => ({ 
                id: doc.id, 
                ...doc.data(),
                createdAtTime: doc.data().createdAt?.seconds || 0 // Helper para ordenação
            }));
            
            // Ordenação via Javascript (Mais recentes primeiro)
            list.sort((a, b) => b.createdAtTime - a.createdAtTime);

            setRequests(list);
            setLoading(false);
        }, (error) => {
            console.error("Error fetching doctor requests:", error);
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const handleAnswerRequest = async (id: string, newStatus: string, note: string) => {
        try {
            const user = auth.currentUser;
            await updateDoc(doc(db, "requests", id), {
                status: newStatus,
                doctorNote: note,
                answeredBy: user?.uid,
                answeredAt: serverTimestamp()
            });
        } catch (error) {
            console.error("Error updating request:", error);
            Alert.alert("Error", "Failed to update request.");
        }
    };

    const filteredRequests = requests.filter(req => 
        (req.patientName?.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (req.title?.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    return (
        <View style={styles.container}>
            <StatusBar style="light" />
            <Header title="Health2GO" onMenu={() => {}}/>
            
            <View style={styles.pageTitleContainer}>
                <FontAwesome6 name="clipboard-list" size={24} color="#1d1e24" />
                <Text style={styles.pageTitleText}>Patient Requests</Text>
            </View>

            <View style={styles.searchContainer}>
                <View style={styles.searchBar}>
                    <TextInput style={styles.searchInput} placeholder="Search patient..." placeholderTextColor="#888" value={searchQuery} onChangeText={setSearchQuery} />
                    <FontAwesome6 name="magnifying-glass" size={20} color="#888" />
                </View>
            </View>

            {loading ? <ActivityIndicator size="large" color="#FF4B63" style={{marginTop: 50}} /> : (
                <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
                    <FlatList
                        data={filteredRequests}
                        keyExtractor={(item) => item.id}
                        renderItem={({ item }) => <RequestItem request={item} onAnswer={handleAnswerRequest} />}
                        contentContainerStyle={styles.listContent}
                        ListEmptyComponent={<Text style={{color: '#888', textAlign: 'center', marginTop: 20}}>No pending requests assigned to you.</Text>}
                    />
                </KeyboardAvoidingView>
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#282828' },
    pageTitleContainer: { flexDirection: 'row', backgroundColor: '#FF4B63', width: '90%', alignSelf: 'center', paddingVertical: 15, borderRadius: 15, justifyContent: 'center', alignItems: 'center', gap: 10, marginTop: 20, marginBottom: 20 },
    pageTitleText: { fontSize: 20, fontWeight: 'bold', color: '#1d1e24' },
    searchContainer: { paddingHorizontal: 20, marginBottom: 15 },
    searchBar: { flexDirection: 'row', backgroundColor: '#EAD6FF', borderRadius: 15, paddingHorizontal: 15, alignItems: 'center', height: 50 },
    searchInput: { flex: 1, color: '#1d1e24', fontSize: 16, marginRight: 10 },
    listContent: { paddingHorizontal: 20, paddingBottom: 50 },
    requestItemContainer: { marginBottom: 15 },
    requestHeader: { flexDirection: 'row', backgroundColor: '#EAD6FF', borderRadius: 15, padding: 15, alignItems: 'center' },
    requestHeaderExpanded: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, marginBottom: 0 },
    requestIconContainer: { marginRight: 15 },
    requestInfo: { flex: 1 },
    patientInfoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
    patientName: { fontSize: 16, fontWeight: 'bold', color: '#1d1e24', marginRight: 8 },
    patientLocation: { fontSize: 14, color: '#555' },
    requestText: { fontSize: 15, color: '#1d1e24', marginBottom: 4 },
    dateTime: { fontSize: 12, color: '#666' },
    buttonPressed: { opacity: 0.7 },
    requestBody: { alignItems: 'flex-end' },
    triangle: { width: 0, height: 0, backgroundColor: 'transparent', borderStyle: 'solid', borderLeftWidth: 10, borderRightWidth: 10, borderBottomWidth: 15, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: '#333', marginRight: 40, marginTop: -1 },
    responseForm: { backgroundColor: '#333', width: '95%', borderRadius: 15, padding: 15, marginTop: -1 },
    formLabel: { color: '#EAD6FF', fontSize: 14, marginBottom: 8, marginTop: 5 },
    switchContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 15, backgroundColor: '#EAD6FF', paddingVertical: 8, paddingHorizontal: 15, borderRadius: 10, alignSelf: 'flex-start' },
    switchLabel: { fontSize: 14, color: '#666' },
    noteInput: { backgroundColor: '#EAD6FF', borderRadius: 10, padding: 15, fontSize: 14, color: '#1d1e24', minHeight: 60, textAlignVertical: 'top', marginBottom: 15 },
    answerButton: { backgroundColor: '#5BDE4F', paddingVertical: 12, borderRadius: 10, alignItems: 'center', alignSelf: 'center', width: '100%' },
    answerButtonText: { color: '#1d1e24', fontSize: 16, fontWeight: 'bold' }
});