import React, { useState, useEffect } from 'react';
import { 
    StyleSheet, 
    Text, 
    View, 
    Pressable, 
    FlatList,
    Dimensions,
    Modal,
    ActivityIndicator
} from "react-native";
import Header from "../../../../../components/HeaderMedic";
import { FontAwesome6 } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { useRouter } from 'expo-router';

// Backend Imports
import { 
    collection, 
    query, 
    where, 
    onSnapshot, 
    doc, 
    setDoc, 
    getDoc, 
    serverTimestamp,
    orderBy
} from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { db, auth } from '../../../../../firebase.config';

const { width, height } = Dimensions.get('window');

const ChatListItem = ({ chat, onPress }: any) => {
    return (
        <Pressable 
            style={({ pressed }) => [
                styles.chatItem, 
                pressed && styles.buttonPressed
            ]}
            onPress={onPress}
        >
            <View style={styles.patientIcon}>
                <FontAwesome6 name="user" size={width * 0.06} color="#fff" />
            </View>
            <View style={styles.chatInfo}>
                <Text style={styles.patientName}>{chat.otherUserName}</Text>
                <Text style={styles.lastMessage} numberOfLines={1}>
                    {chat.lastMessage || "No messages yet"}
                </Text>
            </View>
            {chat.unreadCount > 0 && (
                <View style={styles.unreadBadge}>
                    <Text style={styles.unreadText}>{chat.unreadCount}</Text>
                </View>
            )}
        </Pressable>
    );
};

// Modal simplificado para iniciar chat
const NewChatModal = ({ visible, onClose, onStartChat, patients }: any) => {
    const [selectedPatientId, setSelectedPatientId] = useState('');

    useEffect(() => {
        if (patients.length > 0 && !selectedPatientId) {
            setSelectedPatientId(patients[0].id);
        }
    }, [patients]);

    return (
        <Modal
            animationType="fade"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
        >
            <Pressable style={styles.modalOverlay} onPress={onClose}>
                <Pressable style={styles.newChatModalContent} onPress={() => {}}> 
                    <Text style={styles.modalTitle}>Select Patient:</Text>
                    
                    {patients.length > 0 ? (
                        <View style={{maxHeight: 200}}>
                            <FlatList 
                                data={patients}
                                keyExtractor={item => item.id}
                                renderItem={({item}) => (
                                    <Pressable 
                                        style={[
                                            styles.patientOption, 
                                            selectedPatientId === item.id && styles.patientOptionSelected
                                        ]}
                                        onPress={() => setSelectedPatientId(item.id)}
                                    >
                                        <Text style={[
                                            styles.dropdownText,
                                            selectedPatientId === item.id && {color: '#1d1e24'}
                                        ]}>{item.name}</Text>
                                        {selectedPatientId === item.id && <FontAwesome6 name="check" size={14} color="#1d1e24"/>}
                                    </Pressable>
                                )}
                            />
                        </View>
                    ) : (
                        <Text style={{color:'#ccc', marginBottom: 10}}>No patients available.</Text>
                    )}

                    <Pressable 
                        style={({ pressed }) => [styles.startChatButton, pressed && styles.buttonPressed]} 
                        onPress={() => {
                            if(selectedPatientId) {
                                onStartChat(selectedPatientId);
                                onClose();
                            }
                        }}
                    >
                        <Text style={styles.startChatButtonText}>Start chat</Text>
                    </Pressable>
                </Pressable>
            </Pressable>
        </Modal>
    );
};

export default function ChatsList() {
    const router = useRouter();
    const [newChatModalVisible, setNewChatModalVisible] = useState(false);
    const [chats, setChats] = useState<any[]>([]);
    const [allPatients, setAllPatients] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    // 1. Buscar Chats (Correção: Ordenação via Javascript para evitar erro de índice)
    useEffect(() => {
        let unsubscribeSnapshot: () => void;

        const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
            if (!currentUser) {
                setLoading(false);
                setChats([]);
                return;
            }

            try {
                
                const q = query(
                    collection(db, "chats"), 
                    where("participants", "array-contains", currentUser.uid)
                );

                unsubscribeSnapshot = onSnapshot(q, (snapshot) => {
                    const chatsData = snapshot.docs.map(doc => {
                        const data = doc.data();
                        const otherUserId = data.participants.find((uid: string) => uid !== currentUser.uid);
                        const otherUserName = data.participantNames?.[otherUserId] || "Unknown";

                        // Normaliza a data para ordenação
                        const updatedAtTime = data.updatedAt?.seconds || 0;

                        return {
                            id: doc.id,
                            ...data,
                            otherUserName,
                            updatedAtTime 
                        };
                    });

                    // Ordena aqui no cliente (Mais recente primeiro)
                    chatsData.sort((a, b) => b.updatedAtTime - a.updatedAtTime);

                    setChats(chatsData);
                    setLoading(false);
                }, (error) => {
                    console.error("Erro ao buscar chats:", error);
                    setLoading(false);
                });

            } catch (err) {
                console.error("Erro na query:", err);
                setLoading(false);
            }
        });

        return () => {
            if (unsubscribeAuth) unsubscribeAuth();
            if (unsubscribeSnapshot) unsubscribeSnapshot();
        };
    }, []);

    // 2. Buscar Pacientes (Para o Modal de Novo Chat)
    useEffect(() => {
        // Opcional: Você pode filtrar apenas pacientes que este médico atende (attendingDoctorIds array-contains medicId)
        // Mas por simplicidade, mantemos todos ou filtraremos visualmente se necessário.
        const q = query(collection(db, "users"), where("role", "==", "patient"));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const patients = snapshot.docs.map(doc => ({
                id: doc.id,
                name: doc.data().name || "Unnamed Patient"
            }));
            setAllPatients(patients);
        });
        return () => unsubscribe();
    }, []);

    const handleOpenChat = async (targetUserId: string) => {
        const currentUser = auth.currentUser;
        if (!currentUser) return;

        const sortedIds = [currentUser.uid, targetUserId].sort();
        const chatId = `${sortedIds[0]}_${sortedIds[1]}`;

        try {
            const chatDocRef = doc(db, "chats", chatId);
            const chatDoc = await getDoc(chatDocRef);

            // Cria o chat se não existir
            if (!chatDoc.exists()) {
                const patientDoc = await getDoc(doc(db, "users", targetUserId));
                const patientName = patientDoc.exists() ? patientDoc.data().name : "Patient";
                
                const doctorDoc = await getDoc(doc(db, "users", currentUser.uid));
                const doctorName = doctorDoc.exists() ? doctorDoc.data().name : "Doctor";

                await setDoc(chatDocRef, {
                    participants: sortedIds,
                    participantNames: {
                        [currentUser.uid]: doctorName,
                        [targetUserId]: patientName
                    },
                    lastMessage: "",
                    unreadCount: 0,
                    updatedAt: serverTimestamp(),
                });
            }

            router.push({ 
                pathname: "/medic/chats/[id]", 
                params: { id: chatId, otherUserName: allPatients.find(p => p.id === targetUserId)?.name || "Chat" } 
            });

        } catch (error) {
            console.error("Error creating chat:", error);
        }
    };

    return (
        <View style={styles.container}>
            <StatusBar style="light" />
            <Header title="Health2GO" onMenu={() => {}}/>
            
            <View style={styles.pageTitleContainer}>
                <FontAwesome6 name="comments" size={width * 0.06} color="#1d1e24" />
                <Text style={styles.pageTitleText}>Chats</Text>
            </View>

            {loading ? (
                <ActivityIndicator size="large" color="#5BDE4F" style={{marginTop: 50}} />
            ) : (
                <FlatList
                    data={chats}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => (
                        <ChatListItem 
                            chat={item} 
                            onPress={() => router.push({
                                pathname: "/medic/chats/[id]",
                                params: { id: item.id, otherUserName: item.otherUserName }
                            })}
                        />
                    )}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={<Text style={{color:'#888', textAlign:'center', marginTop: 20}}>No active chats.</Text>}
                />
            )}

            <Pressable 
                style={({ pressed }) => [styles.fab, pressed && styles.buttonPressed]}
                onPress={() => setNewChatModalVisible(true)}
            >
                <FontAwesome6 name="plus" size={width * 0.08} color="#1d1e24" />
            </Pressable>

            <NewChatModal 
                visible={newChatModalVisible}
                onClose={() => setNewChatModalVisible(false)}
                onStartChat={handleOpenChat}
                patients={allPatients}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#282828' },
    pageTitleContainer: {
        flexDirection: 'row', backgroundColor: '#5BDE4F', width: '90%', alignSelf: 'center',
        paddingVertical: height * 0.015, borderRadius: width * 0.03, alignItems: 'center', 
        paddingHorizontal: width * 0.05, gap: width * 0.03, marginTop: height * 0.02, marginBottom: height * 0.02,
    },
    pageTitleText: { fontSize: width * 0.05, fontWeight: 'bold', color: '#1d1e24' },
    listContent: { paddingHorizontal: width * 0.05, paddingBottom: height * 0.1 },
    chatItem: {
        flexDirection: 'row', backgroundColor: '#EAD6FF', padding: width * 0.04,
        borderRadius: width * 0.03, alignItems: 'center', marginBottom: height * 0.015,
    },
    patientIcon: {
        width: width * 0.12, height: width * 0.12, borderRadius: width * 0.06,
        backgroundColor: 'rgba(0,0,0,0.2)', justifyContent: 'center', alignItems: 'center', marginRight: width * 0.04,
    },
    chatInfo: { flex: 1 },
    patientName: { fontSize: width * 0.045, fontWeight: 'bold', color: '#1d1e24' },
    lastMessage: { fontSize: width * 0.035, color: '#666', marginTop: 2 },
    unreadBadge: {
        backgroundColor: '#FF4B63', borderRadius: width * 0.03, minWidth: width * 0.06,
        height: width * 0.06, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 6,
    },
    unreadText: { color: 'white', fontSize: width * 0.03, fontWeight: 'bold' },
    fab: {
        position: 'absolute', right: width * 0.05, bottom: height * 0.03, backgroundColor: '#5BDE4F',
        width: width * 0.16, height: width * 0.16, borderRadius: width * 0.08, justifyContent: 'center', alignItems: 'center', elevation: 5,
    },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)' },
    newChatModalContent: {
        position: 'absolute', bottom: height * 0.12, left: width * 0.05, width: '85%',
        backgroundColor: '#333', borderRadius: width * 0.04, padding: width * 0.05,
    },
    modalTitle: { color: '#EAD6FF', fontSize: width * 0.045, marginBottom: height * 0.015 },
    patientOption: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        paddingVertical: 10, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: '#444'
    },
    patientOptionSelected: { backgroundColor: '#5BDE4F', borderRadius: 5 },
    dropdownText: { fontSize: width * 0.04, color: 'white' },
    startChatButton: {
        backgroundColor: '#5BDE4F', paddingVertical: height * 0.012, paddingHorizontal: width * 0.06,
        borderRadius: width * 0.02, alignSelf: 'center', marginTop: 15
    },
    startChatButtonText: { color: '#1d1e24', fontSize: width * 0.045, fontWeight: 'bold' },
    buttonPressed: { opacity: 0.7 }
});