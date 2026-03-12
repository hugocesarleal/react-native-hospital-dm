import React, { useState, useEffect } from 'react';
import { 
    StyleSheet, Text, View, TextInput, Pressable, FlatList, Dimensions, 
    Modal, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView
} from "react-native";
import Header from "../../../../../components/Header";
import { StatusBar } from "expo-status-bar";
import { FontAwesome6 } from "@expo/vector-icons";

// Backend Imports
import { 
    collection, query, where, onSnapshot, addDoc, 
    serverTimestamp, doc, getDoc 
} from 'firebase/firestore';
import { db, auth } from '../../../../../firebase.config';

const { width, height } = Dimensions.get('window');

// --- Item da Lista: Mostra Status e Resposta do Médico ---
const PatientRequestItem = ({ request }: any) => {
    // Cores baseadas no status
    const getStatusColor = (status: string) => {
        switch(status) {
            case 'accepted': return '#5BDE4F'; // Verde
            case 'declined': return '#FF4B63'; // Vermelho
            default: return '#F3DD38';         // Amarelo (waiting)
        }
    };

    const getStatusIcon = (status: string) => {
        switch(status) {
            case 'accepted': return 'check';
            case 'declined': return 'xmark';
            default: return 'clock';
        }
    };

    const getIconName = (type: string) => {
        switch (type) {
            case 'medication': return 'pills';
            case 'pain': return 'face-grimace';
            case 'water': return 'glass-water';
            case 'bed': return 'bed';
            default: return 'bell';
        }
    };

    return (
        <View style={[styles.requestItem, { borderLeftColor: getStatusColor(request.status), borderLeftWidth: 5 }]}>
            <View style={styles.headerRow}>
                <View style={[styles.iconContainer, { backgroundColor: getStatusColor(request.status) + '20' }]}>
                    <FontAwesome6 name={getIconName(request.type)} size={20} color={getStatusColor(request.status)} />
                </View>
                <View style={styles.headerText}>
                    <Text style={styles.requestTitle}>{request.title || "Request"}</Text>
                    <Text style={styles.requestDate}>
                        {request.createdAt?.seconds ? new Date(request.createdAt.seconds * 1000).toLocaleString('pt-PT') : 'Sending...'}
                    </Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(request.status) }]}>
                    <FontAwesome6 name={getStatusIcon(request.status)} size={12} color="#1d1e24" style={{marginRight: 4}}/>
                    <Text style={styles.statusText}>
                        {request.status === 'waiting' ? 'PENDING' : request.status.toUpperCase()}
                    </Text>
                </View>
            </View>

            {/* Descrição do Pedido */}
            <Text style={styles.requestDescription}>"{request.requestText}"</Text>

            {/* SEÇÃO DA RESPOSTA DO MÉDICO (Aparece apenas se tiver resposta) */}
            {request.status !== 'waiting' && (
                <View style={[
                    styles.doctorResponseContainer, 
                    request.status === 'declined' ? styles.responseDeclined : styles.responseAccepted
                ]}>
                    <Text style={styles.responseLabel}>
                        <FontAwesome6 name="user-doctor" size={14} /> Doctor's Response:
                    </Text>
                    <Text style={styles.responseText}>
                        {request.doctorNote ? request.doctorNote : "(No specific instructions provided)"}
                    </Text>
                </View>
            )}
        </View>
    );
};

// --- Modal de Nova Requisição ---
const NewRequestModal = ({ visible, onClose, onSubmit, loading }: any) => {
    const [type, setType] = useState('assistance');
    const [description, setDescription] = useState('');

    const types = [
        { id: 'pain', label: 'Pain', icon: 'face-grimace' },
        { id: 'medication', label: 'Meds', icon: 'pills' },
        { id: 'water', label: 'Water', icon: 'glass-water' },
        { id: 'bed', label: 'Bed', icon: 'bed' },
        { id: 'other', label: 'Other', icon: 'comment-dots' },
    ];

    const handleSubmit = () => {
        if (!description.trim()) {
            Alert.alert("Required", "Please describe your request.");
            return;
        }
        onSubmit(type, description);
        setDescription('');
        setType('assistance');
    };

    return (
        <Modal animationType="slide" transparent={true} visible={visible} onRequestClose={onClose}>
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <Text style={styles.modalTitle}>New Request</Text>
                    
                    <Text style={styles.label}>Category:</Text>
                    <View style={styles.typesGrid}>
                        {types.map((t) => (
                            <Pressable 
                                key={t.id} 
                                style={[styles.typeButton, type === t.id && styles.typeButtonSelected]}
                                onPress={() => setType(t.id)}
                            >
                                <FontAwesome6 name={t.icon} size={18} color={type === t.id ? '#1d1e24' : '#ccc'} />
                                <Text style={[styles.typeText, type === t.id && styles.typeTextSelected]}>{t.label}</Text>
                            </Pressable>
                        ))}
                    </View>

                    <Text style={styles.label}>Details:</Text>
                    <TextInput 
                        style={styles.input} 
                        placeholder="Describe what you need..." 
                        placeholderTextColor="#888"
                        multiline
                        value={description}
                        onChangeText={setDescription}
                    />

                    <View style={styles.modalActions}>
                        <Pressable style={[styles.actionButton, styles.cancelButton]} onPress={onClose}>
                            <Text style={styles.buttonText}>Cancel</Text>
                        </Pressable>
                        <Pressable 
                            style={[styles.actionButton, styles.submitButton, loading && {opacity: 0.5}]} 
                            onPress={handleSubmit}
                            disabled={loading}
                        >
                            {loading ? <ActivityIndicator color="#1d1e24"/> : <Text style={[styles.buttonText, {color: '#1d1e24'}]}>Send Request</Text>}
                        </Pressable>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

export default function PatientRequests() {
    const [requests, setRequests] = useState<any[]>([]);
    const [modalVisible, setModalVisible] = useState(false);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const user = auth.currentUser;

    // 1. LISTENER EM TEMPO REAL
    useEffect(() => {
        if (!user) return;

        const q = query(
            collection(db, "requests"),
            where("patientId", "==", user.uid)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const list = snapshot.docs.map(doc => ({ 
                id: doc.id, 
                ...doc.data(),
                createdAtTime: doc.data().createdAt?.seconds || 0
            }));

            // Ordena localmente (mais recentes primeiro)
            list.sort((a, b) => b.createdAtTime - a.createdAtTime);

            setRequests(list);
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const handleCreateRequest = async (type: string, description: string) => {
        if (!user) return;
        setSubmitting(true);

        try {
            const userDoc = await getDoc(doc(db, "users", user.uid));
            const userData = userDoc.data();

            await addDoc(collection(db, "requests"), {
                patientId: user.uid,
                patientName: userData?.name || "Unknown",
                ward: userData?.ward || "",
                bed: userData?.bed || "",
                // Vincula aos médicos responsáveis para aparecer na lista deles
                attendingDoctorIds: userData?.attendingDoctorIds || [], 
                type: type,
                title: description, // Usado como resumo
                requestText: description,
                status: "waiting",
                createdAt: serverTimestamp()
            });

            setModalVisible(false);
        } catch (error) {
            console.error("Error creating request:", error);
            Alert.alert("Error", "Could not send request.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <View style={styles.container}>
            <StatusBar style="light" />
            <Header title="" />
            {/* ALTERAÇÕES APLICADAS AQUI */}
            <View style={styles.pageTitleContainer}>
                <FontAwesome6 name="clipboard-list" size={24} color="#fff" />
                <Text style={styles.pageTitleText}>Minhas requisições</Text>
            </View>

            {loading ? <ActivityIndicator size="large" color="#FF4B63" style={{marginTop: 50}} /> : (
                <FlatList
                    data={requests}
                    keyExtractor={item => item.id}
                    renderItem={({ item }) => <PatientRequestItem request={item} />}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={
                        <Text style={styles.emptyText}>You haven't made any requests yet.</Text>
                    }
                />
            )}

            <Pressable style={styles.fab} onPress={() => setModalVisible(true)}>
                <FontAwesome6 name="plus" size={30} color="#1d1e24" />
            </Pressable>

            <NewRequestModal 
                visible={modalVisible} 
                onClose={() => setModalVisible(false)} 
                onSubmit={handleCreateRequest}
                loading={submitting}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#282828' },
    // ALTERAÇÃO APLICADA AQUI (backgroundColor mudou para #FF4B63)
    pageTitleContainer: { flexDirection: 'row', backgroundColor: '#FF4B63', width: '90%', alignSelf: 'center', paddingVertical: 15, borderRadius: 15, alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 20, marginBottom: 20 },
    pageTitleText: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
    listContent: { paddingHorizontal: 20, paddingBottom: 100 },
    
    // Estilos do Card de Requisição
    requestItem: { backgroundColor: '#333', borderRadius: 15, padding: 15, marginBottom: 15, elevation: 3 },
    headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
    iconContainer: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
    headerText: { flex: 1 },
    requestTitle: { color: 'white', fontSize: 16, fontWeight: 'bold' },
    requestDate: { color: '#888', fontSize: 12 },
    
    statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
    statusText: { fontSize: 10, fontWeight: 'bold', color: '#1d1e24' },
    
    requestDescription: { color: '#ddd', fontSize: 14, fontStyle: 'italic', marginBottom: 10, paddingLeft: 5 },
    
    // Estilos da Resposta do Médico
    doctorResponseContainer: { marginTop: 5, padding: 10, borderRadius: 8, borderLeftWidth: 3 },
    responseAccepted: { backgroundColor: 'rgba(91, 222, 79, 0.1)', borderLeftColor: '#5BDE4F' },
    responseDeclined: { backgroundColor: 'rgba(255, 75, 99, 0.1)', borderLeftColor: '#FF4B63' },
    responseLabel: { color: '#fff', fontSize: 12, fontWeight: 'bold', marginBottom: 4 },
    responseText: { color: '#eee', fontSize: 13 },

    fab: { position: 'absolute', right: 20, bottom: 30, backgroundColor: '#5BDE4F', width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', elevation: 5 },
    emptyText: { color: '#888', textAlign: 'center', marginTop: 30 },
    
    // Modal Styles
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center' },
    modalContent: { width: '90%', backgroundColor: '#282828', borderRadius: 20, padding: 25 },
    modalTitle: { fontSize: 22, fontWeight: 'bold', color: 'white', marginBottom: 20, textAlign: 'center' },
    label: { color: '#ccc', marginBottom: 10, fontSize: 16 },
    typesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
    typeButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#444', padding: 10, borderRadius: 10, gap: 8 },
    typeButtonSelected: { backgroundColor: '#5BDE4F' },
    typeText: { color: 'white' },
    typeTextSelected: { color: '#1d1e24', fontWeight: 'bold' },
    input: { backgroundColor: '#444', color: 'white', borderRadius: 10, padding: 15, minHeight: 100, textAlignVertical: 'top', marginBottom: 20 },
    modalActions: { flexDirection: 'row', gap: 15 },
    actionButton: { flex: 1, padding: 15, borderRadius: 10, alignItems: 'center' },
    cancelButton: { backgroundColor: '#FF4B63' },
    submitButton: { backgroundColor: '#5BDE4F' },
    buttonText: { color: 'white', fontWeight: 'bold', fontSize: 16 }
});