import React, { useState, useEffect, useRef } from 'react';
import { 
    StyleSheet, Text, View, TextInput, Pressable, FlatList, KeyboardAvoidingView, 
    Platform, Dimensions, ActivityIndicator
} from "react-native";
import { FontAwesome6 } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from 'expo-router';
import Header from "../../../../../components/HeaderMedic";

// Backend Imports
import { 
    collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, 
    doc, updateDoc, increment 
} from 'firebase/firestore';
import { db, auth } from '../../../../../firebase.config';

const { width, height } = Dimensions.get('window');

const MessageBubble = ({ message, isCurrentUser }: any) => {
    return (
        <View style={[styles.messageBubbleContainer, isCurrentUser ? styles.currentUserBubbleContainer : styles.otherUserBubbleContainer]}>
            <View style={[styles.messageBubble, isCurrentUser ? styles.currentUserBubble : styles.otherUserBubble]}>
                <Text style={[styles.messageText, isCurrentUser ? styles.currentUserMessageText : styles.otherUserMessageText]}>{message.text}</Text>
            </View>
        </View>
    );
};

export default function ChatScreen() {
    const { id, otherUserName } = useLocalSearchParams(); 
    const chatId = id as string;
    const router = useRouter();
    const [messages, setMessages] = useState<any[]>([]);
    const [inputText, setInputText] = useState('');
    const flatListRef = useRef<FlatList>(null);
    const [loading, setLoading] = useState(true);
    const currentUser = auth.currentUser;

    // 1. Zera contador ao entrar
    useEffect(() => {
        if(chatId) {
            const chatRef = doc(db, "chats", chatId);
            updateDoc(chatRef, { unreadCount: 0 }).catch(console.error);
        }
    }, [chatId]);

    // 2. Escuta mensagens
    useEffect(() => {
        if (!chatId) return;
        const q = query(collection(db, "chats", chatId, "messages"), orderBy("createdAt", "asc"));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
            setLoading(false);
            setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
        });
        return () => unsubscribe();
    }, [chatId]);

    const handleSendMessage = async () => {
        if (inputText.trim().length === 0 || !currentUser) return;
        const textToSend = inputText;
        setInputText('');

        try {
            await addDoc(collection(db, "chats", chatId, "messages"), {
                text: textToSend, senderId: currentUser.uid, createdAt: serverTimestamp(),
            });

            // Atualiza e incrementa unreadCount
            const chatRef = doc(db, "chats", chatId);
            await updateDoc(chatRef, {
                lastMessage: textToSend,
                updatedAt: serverTimestamp(),
                unreadCount: increment(1) 
            });
        } catch (error) {
            console.error("Error sending message:", error);
        }
    };

    return (
        <View style={styles.container}>
            <Header title="Chat" onMenu={() => {}}/>
            <View style={styles.chatHeader}>
                <Pressable onPress={() => router.back()} style={styles.backButton}>
                    <FontAwesome6 name="arrow-left" size={width * 0.05} color="#fff" />
                </Pressable>
                <View style={styles.patientIconSmall}><FontAwesome6 name="user" size={width * 0.05} color="#fff" /></View>
                <Text style={styles.chatHeaderName}>{otherUserName || "Chat"}</Text>
            </View>

            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0} style={{ flex: 1 }}>
                {loading ? <ActivityIndicator size="large" color="#5BDE4F" style={{marginTop: 50}} /> : (
                    <FlatList
                        ref={flatListRef} data={messages} keyExtractor={(item) => item.id}
                        renderItem={({ item }) => <MessageBubble message={item} isCurrentUser={item.senderId === currentUser?.uid} />}
                        contentContainerStyle={styles.messagesList}
                        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                    />
                )}
                <View style={styles.inputContainer}>
                    <TextInput style={styles.input} placeholder="Message" placeholderTextColor="#888" value={inputText} onChangeText={setInputText} multiline />
                    <Pressable style={[styles.mediaButton, styles.sendButton]} onPress={handleSendMessage}>
                        <FontAwesome6 name="paper-plane" size={width * 0.05} color="#fff" />
                    </Pressable>
                </View>
            </KeyboardAvoidingView>
        </View>
    )
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#282828' },
    chatHeader: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#666', paddingVertical: height * 0.015, paddingHorizontal: width * 0.04, marginHorizontal: width * 0.05, marginTop: height * 0.02, borderRadius: width * 0.02, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
    backButton: { marginRight: width * 0.03 },
    patientIconSmall: { width: width * 0.08, height: width * 0.08, borderRadius: width * 0.04, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', marginRight: width * 0.03 },
    chatHeaderName: { color: '#fff', fontSize: width * 0.045, fontWeight: '500' },
    messagesList: { paddingHorizontal: width * 0.05, paddingTop: height * 0.02, paddingBottom: height * 0.02 },
    messageBubbleContainer: { marginBottom: height * 0.015, maxWidth: '80%' },
    otherUserBubbleContainer: { alignSelf: 'flex-start' },
    currentUserBubbleContainer: { alignSelf: 'flex-end' },
    messageBubble: { paddingVertical: height * 0.012, paddingHorizontal: width * 0.04, borderRadius: width * 0.04 },
    otherUserBubble: { backgroundColor: '#333', borderBottomLeftRadius: width * 0.01 },
    currentUserBubble: { backgroundColor: '#5BDE4F', borderBottomRightRadius: width * 0.01 },
    messageText: { fontSize: width * 0.04 },
    otherUserMessageText: { color: '#fff' },
    currentUserMessageText: { color: '#1d1e24', fontWeight: '500' },
    inputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#333', marginHorizontal: width * 0.05, marginBottom: height * 0.03, paddingVertical: height * 0.01, paddingHorizontal: width * 0.04, borderRadius: width * 0.03 },
    input: { flex: 1, color: '#fff', fontSize: width * 0.04, maxHeight: height * 0.1, marginRight: width * 0.02 },
    mediaButton: { padding: 5 },
    sendButton: { backgroundColor: '#3454D1', width: width * 0.09, height: width * 0.09, borderRadius: (width * 0.09) / 2, justifyContent: 'center', alignItems: 'center' }
});