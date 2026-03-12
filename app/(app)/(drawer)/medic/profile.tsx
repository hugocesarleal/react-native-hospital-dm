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
import Header from "../../../../components/HeaderMedic";

// Backend Imports
import { auth, db } from "../../../../firebase.config";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { onAuthStateChanged, updatePassword } from "firebase/auth";

const { width, height } = Dimensions.get('window');

export default function EditProfile() {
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

    // 1. Carregar dados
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

    // 2. Salvar Dados do Perfil
    const handleSaveProfile = async () => {
        if (!userUid) return;
        if (!name || !phone) {
            Alert.alert("Validation", "Name and Telephone are required.");
            return;
        }

        setSaving(true);
        try {
            await updateDoc(doc(db, "users", userUid), {
                name: name,
                telephone: phone
            });
            Alert.alert("Success", "Profile updated successfully!");
        } catch (error) {
            console.error("Error updating profile:", error);
            Alert.alert("Error", "Could not update profile.");
        } finally {
            setSaving(false);
        }
    };

    // 3. Função para Atualizar Senha
    const handleUpdatePassword = async () => {
        if (newPassword.length < 6) {
            Alert.alert("Error", "Password must be at least 6 characters.");
            return;
        }
        if (newPassword !== confirmPassword) {
            Alert.alert("Error", "Passwords do not match.");
            return;
        }

        const user = auth.currentUser;
        if (!user) return;

        setSaving(true);
        try {
            await updatePassword(user, newPassword);
            Alert.alert("Success", "Password changed successfully!");
            setModalVisible(false);
            setNewPassword('');
            setConfirmPassword('');
        } catch (error: any) {
            console.error("Password update error:", error);
            if (error.code === 'auth/requires-recent-login') {
                Alert.alert("Security", "Please log out and log in again to change your password.");
            } else {
                Alert.alert("Error", error.message);
            }
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color="#4B9FFF" />
            </View>
        );
    }

    return (
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
            <View style={styles.container}>
                <Header title="Health2GO" onMenu={() => {}}/>
                
                <ScrollView contentContainerStyle={styles.scrollContent}>
                    <Text style={styles.pageTitle}>Edit profile</Text>

                    <View style={styles.profileImageContainer}>
                        <FontAwesome6 name="user-doctor" size={width * 0.35} color="#282828" />
                    </View>

                    <View style={styles.formContainer}>
                        {/* Nome */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Name</Text>
                            <View style={styles.inputWrapper}>
                                <TextInput
                                    style={styles.input}
                                    value={name}
                                    onChangeText={setName}
                                    placeholder="Dr. Name"
                                    placeholderTextColor="#666"
                                />
                                <FontAwesome6 name="pen" size={16} color="#1d1e24" style={styles.editIcon} />
                            </View>
                        </View>

                        {/* Telefone */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Telephone</Text>
                            <View style={styles.inputWrapper}>
                                <TextInput
                                    style={styles.input}
                                    value={phone}
                                    onChangeText={setPhone}
                                    keyboardType="phone-pad"
                                    placeholder="+351 ..."
                                    placeholderTextColor="#666"
                                />
                                <FontAwesome6 name="pen" size={16} color="#1d1e24" style={styles.editIcon} />
                            </View>
                        </View>

                        {/* Senha (Botão para abrir Modal) */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Password</Text>
                            <Pressable style={styles.inputWrapper} onPress={() => setModalVisible(true)}>
                                <Text style={styles.passwordPlaceholder}>Tap to change password</Text>
                                <FontAwesome6 name="lock" size={16} color="#1d1e24" style={styles.editIcon} />
                            </Pressable>
                        </View>
                    </View>

                    <Pressable 
                        style={({ pressed }) => [styles.saveButton, pressed && styles.buttonPressed, saving && { opacity: 0.5 }]}
                        onPress={handleSaveProfile}
                        disabled={saving}
                    >
                        {saving ? <ActivityIndicator color="#1d1e24" /> : <Text style={styles.saveButtonText}>Save Changes</Text>}
                    </Pressable>
                </ScrollView>

                {/* MODAL DE TROCA DE SENHA */}
                <Modal animationType="slide" transparent={true} visible={modalVisible} onRequestClose={() => setModalVisible(false)}>
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalContent}>
                            <Text style={styles.modalTitle}>Change Password</Text>
                            
                            <Text style={styles.modalLabel}>New Password</Text>
                            <TextInput 
                                style={styles.modalInput} 
                                secureTextEntry 
                                value={newPassword} 
                                onChangeText={setNewPassword}
                                placeholder="******" 
                                placeholderTextColor="#888"
                            />

                            <Text style={styles.modalLabel}>Confirm Password</Text>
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
                                    <Text style={styles.buttonText}>Cancel</Text>
                                </Pressable>
                                <Pressable 
                                    style={[styles.modalButton, styles.confirmButton, saving && {opacity: 0.5}]} 
                                    onPress={handleUpdatePassword}
                                    disabled={saving}
                                >
                                    {saving ? <ActivityIndicator color="#1d1e24"/> : <Text style={styles.buttonText}>Confirm</Text>}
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
    pageTitle: { fontSize: 24, fontWeight: 'bold', color: '#fff', marginTop: 20, marginBottom: 20 },
    profileImageContainer: { width: 140, height: 140, backgroundColor: '#7A6EAF', borderRadius: 70, justifyContent: 'center', alignItems: 'center', marginBottom: 30 },
    formContainer: { width: '85%', gap: 20 },
    inputGroup: { gap: 8 },
    label: { color: 'white', fontSize: 16, marginLeft: 15, fontWeight: '500' },
    inputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#EAD6FF', borderRadius: 15, paddingHorizontal: 20, height: 50 },
    input: { flex: 1, fontSize: 16, color: '#1d1e24', height: '100%' },
    editIcon: { marginLeft: 10 },
    passwordPlaceholder: { flex: 1, fontSize: 16, color: '#1d1e24' },
    saveButton: { backgroundColor: '#3454D1', marginTop: 40, paddingVertical: 15, paddingHorizontal: 60, borderRadius: 12, alignItems: 'center', minWidth: '50%' },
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
    cancelButton: { backgroundColor: '#EC5A6D' },
    confirmButton: { backgroundColor: '#5BDE4F' },
    buttonText: { color: '#1d1e24', fontWeight: 'bold', fontSize: 16 }
});