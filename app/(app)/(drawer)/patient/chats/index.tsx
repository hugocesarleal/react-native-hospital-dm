import React, { useState, useEffect } from 'react';
import {
    StyleSheet, Text, View, Pressable, FlatList, Dimensions, Modal, ActivityIndicator
} from "react-native";
import Header from "../../../../../components/Header";
import { FontAwesome6 } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { useRouter } from 'expo-router';
import {
    collection, query, where, onSnapshot, doc, setDoc, getDoc, serverTimestamp, orderBy,
    getDocs, documentId
} from 'firebase/firestore';
import { auth, db } from '../../../../../firebase.config';

const { width, height } = Dimensions.get('window');

const ChatListItem = ({ chat, onPress }: any) => (
    <Pressable style={({ pressed }) => [styles.chatItem, pressed && styles.buttonPressed]} onPress={onPress}>
        <View style={styles.patientIcon}><FontAwesome6 name="user-doctor" size={width * 0.06} color="#fff" /></View>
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

const NewChatModal = ({ visible, onClose, onStartChat, doctors }: any) => {
    const [selectedDoctorId, setSelectedDoctorId] = useState('');

    return (
        <Modal animationType="fade" transparent={true} visible={visible} onRequestClose={onClose}>
            <Pressable style={styles.modalOverlay} onPress={onClose}>
                <Pressable style={styles.newChatModalContent} onPress={() => { }}>
                    <Text style={styles.modalTitle}>Talk to a Doctor:</Text>
                    {doctors.length > 0 ? (
                        <FlatList
                            data={doctors}
                            keyExtractor={item => item.id}
                            renderItem={({ item }) => (
                                <Pressable
                                    style={[styles.patientOption, selectedDoctorId === item.id && styles.patientOptionSelected]}
                                    onPress={() => setSelectedDoctorId(item.id)}
                                >
                                    <Text style={[styles.dropdownText, selectedDoctorId === item.id && { color: '#1d1e24' }]}>
                                        Dr. {item.name}
                                    </Text>
                                    {selectedDoctorId === item.id && <FontAwesome6 name="check" size={14} color="#1d1e24"/>}
                                </Pressable>
                            )}
                        />
                    ) : (
                        <Text style={{ color: '#ccc', fontStyle: 'italic', marginBottom: 15 }}>
                            No doctors have been assigned to you yet.
                        </Text>
                    )}
                    <Pressable
                        style={[styles.startChatButton, !selectedDoctorId && {opacity: 0.5}]}
                        disabled={!selectedDoctorId}
                        onPress={() => { if (selectedDoctorId) { onStartChat(selectedDoctorId); onClose(); } }}
                    >
                        <Text style={styles.startChatButtonText}>Start Chat</Text>
                    </Pressable>
                </Pressable>
            </Pressable>
        </Modal>
    );
};

export default function PatientChatsList() {
    const router = useRouter();
    const [newChatModalVisible, setNewChatModalVisible] = useState(false);
    const [chats, setChats] = useState<any[]>([]);
    const [filteredDoctors, setFilteredDoctors] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const user = auth.currentUser;
        if (!user) return;

        // A. Escuta Chats ativos (Ordenação via JS)
        const qChats = query(
            collection(db, "chats"), 
            where("participants", "array-contains", user.uid)
        );
        
        const unsubChats = onSnapshot(qChats, (snap) => {
            const chatsList = snap.docs.map(d => {
                const data = d.data();
                const otherUid = data.participants.find((p: string) => p !== user.uid);
                return {
                    id: d.id,
                    ...data,
                    otherUserName: data.participantNames?.[otherUid] || "Doctor",
                    updatedAtTime: data.updatedAt?.seconds || 0
                };
            });
            
            // Ordenação Client-Side
            chatsList.sort((a, b) => b.updatedAtTime - a.updatedAtTime);
            
            setChats(chatsList);
            setLoading(false);
        });

        // B. Busca Médicos Responsáveis (attendingDoctorIds)
        async function getEligibleDoctors() {
            if (!user?.uid) return;
            try {
                const userDocRef = doc(db, "users", user.uid);
                const userDoc = await getDoc(userDocRef);
                const patientData = userDoc.data();
                const doctorIds = patientData?.attendingDoctorIds;

                if (doctorIds && Array.isArray(doctorIds) && doctorIds.length > 0) {
                    const qDocs = query(collection(db, "users"), where(documentId(), "in", doctorIds));
                    onSnapshot(qDocs, (snap) => {
                        setFilteredDoctors(snap.docs.map(d => ({ id: d.id, name: d.data().name })));
                    });
                } else {
                    setFilteredDoctors([]);
                }
            } catch (error) {
                console.error("Error fetching doctors:", error);
            }
        }

        getEligibleDoctors();
        return () => unsubChats();
    }, []);

    const handleOpenChat = async (targetUserId: string) => {
        const currentUser = auth.currentUser;
        if (!currentUser) return;

        const sortedIds = [currentUser.uid, targetUserId].sort();
        const chatId = `${sortedIds[0]}_${sortedIds[1]}`;

        try {
            const chatDocRef = doc(db, "chats", chatId);
            const chatDoc = await getDoc(chatDocRef);

            if (!chatDoc.exists()) {
                const me = await getDoc(doc(db, "users", currentUser.uid));
                const them = await getDoc(doc(db, "users", targetUserId));

                await setDoc(chatDocRef, {
                    participants: sortedIds,
                    participantNames: { 
                        [currentUser.uid]: me.data()?.name || "Patient", 
                        [targetUserId]: them.data()?.name || "Doctor" 
                    },
                    lastMessage: "",
                    unreadCount: 0,
                    updatedAt: serverTimestamp(),
                });
            }

            const docName = filteredDoctors.find(d => d.id === targetUserId)?.name || "Doctor";
            router.push({ 
                pathname: "/patient/chats/[id]", 
                params: { id: chatId, otherUserName: docName } 
            });
        } catch (e) {
            console.error(e);
        }
    };

    return (
        <View style={styles.container}>
            <StatusBar style="light" />
            <Header title="" />
            <View style={[styles.pageTitleContainer, { backgroundColor: '#5BDE4F' }]}>
                <FontAwesome6 name="comments" size={24} color="#1d1e24" />
                <Text style={[styles.pageTitleText, { color: '#1d1e24' }]}>Bate-papo Médicos</Text>
            </View>

            {loading ? <ActivityIndicator size="large" color="#4B9FFF" style={{marginTop: 20}} /> : (
                <FlatList
                    data={chats}
                    keyExtractor={item => item.id}
                    renderItem={({ item }) => (
                        <ChatListItem 
                            chat={item} 
                            onPress={() => router.push({ 
                                pathname: "/patient/chats/[id]", 
                                params: { id: item.id, otherUserName: item.otherUserName } 
                            })} 
                        />
                    )}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={<Text style={{color:'#888', textAlign:'center', marginTop: 20}}>No active chats.</Text>}
                />
            )}

            <Pressable style={styles.fab} onPress={() => setNewChatModalVisible(true)}>
                <FontAwesome6 name="plus" size={30} color="#1d1e24" />
            </Pressable>

            <NewChatModal
                visible={newChatModalVisible}
                onClose={() => setNewChatModalVisible(false)}
                onStartChat={handleOpenChat}
                doctors={filteredDoctors}
            />
        </View>
    );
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
        paddingVertical: 12, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: '#444'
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