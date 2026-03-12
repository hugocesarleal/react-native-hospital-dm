import React, { useState, useEffect } from 'react';
import { 
    StyleSheet, 
    Text, 
    View, 
    TextInput, 
    Pressable, 
    ScrollView,
    KeyboardAvoidingView,
    Platform,
    Dimensions,
    ActivityIndicator,
    Alert,
    Modal
} from "react-native";
import { FontAwesome6 } from "@expo/vector-icons";
import Header from "../../../../components/Header";

// Backend Imports
import { auth, db } from "../../../../firebase.config";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { onAuthStateChanged, updatePassword } from "firebase/auth";

const { width, height } = Dimensions.get('window');

export default function PatientProfile() {
    // Estados do Perfil
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');

    // Estados para Troca de Senha
    const [modalVisible, setModalVisible] = useState(false);
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    
    // Estados de controle
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [userUid, setUserUid] = useState<string | null>(null);

    // 1. Carregar Dados
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                setUserUid(user.uid);
                try {
                    const docRef = doc(db, "users", user.uid);
                    const docSnap = await getDoc(docRef);
                    if (docSnap.exists()) {
                        const data = docSnap.data();
                        setName(data.name || '');
                        setPhone(data.telephone || '');
                    }
                } catch (error) {
                    console.error("Error fetching profile:", error);
                } finally {
                    setLoading(false);
                }
            } else {
                setLoading(false);
            }
        });
        return () => unsubscribe();
    }, []);

    // 2. Salvar Perfil
    const handleSaveProfile = async () => {
        if (!userUid) return;
        if (!name) {
            Alert.alert("Erro", "Nome é obrigatório.");
            return;
        }
        setSaving(true);
        try {
            await updateDoc(doc(db, "users", userUid), {
                name: name,
                telephone: phone
            });
            Alert.alert("Sucesso", "Perfil atualizado com sucesso!");
        } catch (error) {
            console.error("Error updating profile:", error);
            Alert.alert("Erro", "Não foi possível atualizar o perfil.");
        } finally {
            setSaving(false);
        }
    };

    // 3. Atualizar Senha
    const handleUpdatePassword = async () => {
        if (newPassword.length < 6) {
            Alert.alert("Erro", "A senha deve ter pelo menos 6 caracteres.");
            return;
        }
        if (newPassword !== confirmPassword) {
            Alert.alert("Erro", "As senhas não coincidem.");
            return;
        }

        const user = auth.currentUser;
        if (!user) return;

        setSaving(true);
        try {
            await updatePassword(user, newPassword);
            Alert.alert("Sucesso", "Senha alterada com sucesso!");
            setModalVisible(false);
            setNewPassword('');
            setConfirmPassword('');
        } catch (error: any) {
            console.error("Password update error:", error);
            if (error.code === 'auth/requires-recent-login') {
                Alert.alert("Segurança", "Por favor, saia e entre novamente para alterar sua senha.");
            } else {
                Alert.alert("Erro", error.message);
            }
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color="#5BDE4F" />
            </View>
        );
    }

    return (
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
            <View style={styles.container}>
                <Header title="" />
                
                <ScrollView contentContainerStyle={styles.scrollContent}>
                    
                    <View style={styles.pageTitleContainer}>
                        <FontAwesome6 name="user-pen" size={24} color="#fff" />
                        <Text style={styles.pageTitle}>Editar Perfil</Text>
                    </View>

                    <View style={styles.profileImageContainer}>
                        <FontAwesome6 name="user-injured" size={width * 0.3} color="#282828" />
                    </View>

                    <View style={styles.formContainer}>
                        {/* Nome */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Nome</Text>
                            <View style={styles.inputWrapper}>
                                <TextInput
                                    style={styles.input}
                                    value={name}
                                    onChangeText={setName}
                                    placeholder="Seu nome"
                                    placeholderTextColor="#666"
                                />
                                <FontAwesome6 name="pen" size={16} color="#1d1e24" />
                            </View>
                        </View>

                        {/* Telefone */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Telefone</Text>
                            <View style={styles.inputWrapper}>
                                <TextInput
                                    style={styles.input}
                                    value={phone}
                                    onChangeText={setPhone}
                                    keyboardType="phone-pad"
                                    placeholder="Seu telefone"
                                    placeholderTextColor="#666"
                                />
                                <FontAwesome6 name="phone" size={16} color="#1d1e24" />
                            </View>
                        </View>

                        {/* Senha (Botão) */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Senha</Text>
                            <Pressable style={styles.inputWrapper} onPress={() => setModalVisible(true)}>
                                <Text style={styles.passwordPlaceholder}>Toque para alterar senha</Text>
                                <FontAwesome6 name="lock" size={16} color="#1d1e24" />
                            </Pressable>
                        </View>
                    </View>

                    <Pressable 
                        style={({ pressed }) => [styles.saveButton, pressed && styles.buttonPressed, saving && { opacity: 0.5 }]}
                        onPress={handleSaveProfile}
                        disabled={saving}
                    >
                        {saving ? <ActivityIndicator color="#1d1e24" /> : <Text style={styles.saveButtonText}>Salvar Alterações</Text>}
                    </Pressable>
                </ScrollView>

                {/* MODAL DE TROCA DE SENHA */}
                <Modal animationType="slide" transparent={true} visible={modalVisible} onRequestClose={() => setModalVisible(false)}>
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalContent}>
                            <Text style={styles.modalTitle}>Alterar Senha</Text>
                            
                            <Text style={styles.modalLabel}>Nova Senha</Text>
                            <TextInput 
                                style={styles.modalInput} 
                                secureTextEntry 
                                value={newPassword} 
                                onChangeText={setNewPassword}
                                placeholder="******" 
                                placeholderTextColor="#888"
                            />

                            <Text style={styles.modalLabel}>Confirmar Senha</Text>
                            <TextInput 
                                style={styles.modalInput} 
                                secureTextEntry 
                                value={confirmPassword} 
                                onChangeText={setConfirmPassword}
                                placeholder="******" 
                                placeholderTextColor="#888"
                            />

                            <View style={styles.modalActions}>
                                <Pressable style={[styles.modalButton, styles.cancelButton]} onPress={() => setModalVisible(false)}>
                                    <Text style={styles.buttonText}>Cancelar</Text>
                                </Pressable>
                                <Pressable 
                                    style={[styles.modalButton, styles.confirmButton, saving && {opacity: 0.5}]} 
                                    onPress={handleUpdatePassword}
                                    disabled={saving}
                                >
                                    {saving ? <ActivityIndicator color="#1d1e24"/> : <Text style={styles.buttonText}>Confirmar</Text>}
                                </Pressable>
                            </View>
                        </View>
                    </View>
                </Modal>

            </View>
        </KeyboardAvoidingView>
    )
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#282828' },
    scrollContent: { paddingBottom: 50, alignItems: 'center' },
    pageTitleContainer: { flexDirection: 'row', backgroundColor: '#5BDE4F', width: '90%', alignSelf: 'center', paddingVertical: 15, borderRadius: 15, alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 20, marginBottom: 30 },
    pageTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
    profileImageContainer: { width: 140, height: 140, backgroundColor: '#EAD6FF', borderRadius: 70, justifyContent: 'center', alignItems: 'center', marginBottom: 30 },
    formContainer: { width: '85%', gap: 20 },
    inputGroup: { gap: 8 },
    label: { color: 'white', fontSize: 16, marginLeft: 15, fontWeight: '500' },
    inputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 15, paddingHorizontal: 20, height: 50 },
    input: { flex: 1, fontSize: 16, color: '#1d1e24', height: '100%' },
    passwordPlaceholder: { flex: 1, fontSize: 16, color: '#1d1e24' },
    saveButton: { backgroundColor: '#5BDE4F', marginTop: 40, paddingVertical: 15, paddingHorizontal: 60, borderRadius: 12, alignItems: 'center', minWidth: '60%' },
    saveButtonText: { color: '#1d1e24', fontSize: 18, fontWeight: 'bold' },
    buttonPressed: { opacity: 0.7 },

    // Modal Styles
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center' },
    modalContent: { width: '85%', backgroundColor: '#282828', borderRadius: 20, padding: 25, elevation: 5 },
    modalTitle: { fontSize: 22, fontWeight: 'bold', color: 'white', marginBottom: 20, textAlign: 'center' },
    modalLabel: { color: '#ccc', marginBottom: 5, fontSize: 14, fontWeight: 'bold' },
    modalInput: { backgroundColor: '#fff', borderRadius: 10, padding: 12, fontSize: 16, marginBottom: 15, color: '#1d1e24' },
    modalActions: { flexDirection: 'row', gap: 15, marginTop: 10 },
    modalButton: { flex: 1, padding: 12, borderRadius: 10, alignItems: 'center' },
    cancelButton: { backgroundColor: '#FF4B63' },
    confirmButton: { backgroundColor: '#5BDE4F' },
    buttonText: { color: '#1d1e24', fontWeight: 'bold', fontSize: 16 }
});