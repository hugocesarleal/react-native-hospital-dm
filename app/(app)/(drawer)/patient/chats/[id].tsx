import React, { useState, useEffect, useRef } from 'react';
import { 
    StyleSheet, Text, View, TextInput, Pressable, FlatList, KeyboardAvoidingView, 
    Platform, Dimensions, ActivityIndicator
} from "react-native";
import { FontAwesome6 } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from 'expo-router';
import Header from "../../../../../components/Header";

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
                <Text style={[styles.messageText, isCurrentUser ? styles.currentUserMessageText : styles.otherUserMessageText]}>
                    {message.text}
                </Text>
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

    // 1. Marcar como lida ao entrar na tela
    useEffect(() => {
        if(chatId) {
            const chatRef = doc(db, "chats", chatId);
            // Zera o contador de não lidas ao abrir
            updateDoc(chatRef, { unreadCount: 0 }).catch(console.error);
        }
    }, [chatId]);

    // 2. Escutar mensagens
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

            // Atualiza Chat Pai e INCREMENTA badge de não lidas para o outro usuário
            const chatRef = doc(db, "chats", chatId);
            await updateDoc(chatRef, {
                lastMessage: textToSend,
                updatedAt: serverTimestamp(),
                unreadCount: increment(1) // Incrementa badge
            });
        } catch (error) {
            console.error("Error sending message:", error);
        }
    };

    return (
        <View style={styles.container}>
            <Header title=""/>
            <View style={styles.chatHeader}>
                <Pressable onPress={() => router.back()} style={styles.backButton}>
                    <FontAwesome6 name="arrow-left" size={width * 0.05} color="#fff" />
                </Pressable>
                <View style={styles.patientIconSmall}><FontAwesome6 name="user-doctor" size={width * 0.05} color="#444" /></View>
                <Text style={styles.chatHeaderName}>{otherUserName || "Chat"}</Text>
            </View>

            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0} style={{ flex: 1 }}>
                {loading ? <ActivityIndicator size="large" color="#4B9FFF" style={{marginTop: 50}} /> : (
                    <FlatList
                        ref={flatListRef} data={messages} keyExtractor={(item) => item.id}
                        renderItem={({ item }) => <MessageBubble message={item} isCurrentUser={item.senderId === currentUser?.uid} />}
                        contentContainerStyle={styles.messagesList}
                        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                    />
                )}
                <View style={styles.inputContainer}>
                    <TextInput style={styles.input} placeholder="Type a message..." placeholderTextColor="#888" value={inputText} onChangeText={setInputText} multiline />
                    <Pressable style={[styles.mediaButton, styles.sendButton, {backgroundColor: inputText.trim() ? '#4B9FFF' : '#555'}]} onPress={handleSendMessage} disabled={!inputText.trim()}>
                        <FontAwesome6 name="paper-plane" size={width * 0.05} color="#fff" />
                    </Pressable>
                </View>
            </KeyboardAvoidingView>
        </View>
    )
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#282828' },
    chatHeader: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#444', paddingVertical: 12, paddingHorizontal: 15, marginHorizontal: 20, marginTop: 15, borderRadius: 10, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
    backButton: { marginRight: 15 },
    patientIconSmall: { width: 35, height: 35, borderRadius: 17.5, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
    chatHeaderName: { color: '#fff', fontSize: 18, fontWeight: '500' },
    messagesList: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 10 },
    messageBubbleContainer: { marginBottom: 10, maxWidth: '80%' },
    otherUserBubbleContainer: { alignSelf: 'flex-start' },
    currentUserBubbleContainer: { alignSelf: 'flex-end' },
    messageBubble: { paddingVertical: 10, paddingHorizontal: 15, borderRadius: 15 },
    otherUserBubble: { backgroundColor: '#333', borderBottomLeftRadius: 5 },
    currentUserBubble: { backgroundColor: '#4B9FFF', borderBottomRightRadius: 5 },
    messageText: { fontSize: 16 },
    otherUserMessageText: { color: '#fff' },
    currentUserMessageText: { color: '#fff', fontWeight: '500' },
    inputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#333', marginHorizontal: 20, marginBottom: 20, paddingVertical: 8, paddingHorizontal: 15, borderRadius: 25 },
    input: { flex: 1, color: '#fff', fontSize: 16, maxHeight: 80, marginRight: 10 },
    mediaButton: { padding: 8, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
    sendButton: { width: 40, height: 40 },
});