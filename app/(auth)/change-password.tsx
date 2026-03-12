import React, { useState } from 'react';
import { 
    View, Text, TextInput, StyleSheet, Dimensions, 
    Pressable, ActivityIndicator, Alert, KeyboardAvoidingView, Platform 
} from 'react-native';
import { FontAwesome6 } from "@expo/vector-icons";
import { useRouter } from 'expo-router';
import { updatePassword } from "firebase/auth";
import { doc, updateDoc, getDoc } from "firebase/firestore";
import { auth, db } from '../../firebase.config';

const { width } = Dimensions.get('screen');

export default function ChangePassword() {
    const router = useRouter();
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChangePassword = async () => {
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

        setLoading(true);
        try {
            // 1. Atualiza a senha no Authentication
            await updatePassword(user, newPassword);

            // 2. Marca firstLogin como false no Firestore
            await updateDoc(doc(db, "users", user.uid), {
                firstLogin: false
            });

            // 3. Descobre a role para redirecionar corretamente
            const userDoc = await getDoc(doc(db, "users", user.uid));
            const role = userDoc.data()?.role;

            Alert.alert("Sucesso", "Senha atualizada! Redirecionando...", [
                {
                    text: "OK",
                    onPress: () => {
                        if (role === 'admin') router.replace('/(app)/(drawer)/admin/home');
                        else if (role === 'medic') router.replace('/(app)/(drawer)/medic/home');
                        else if (role === 'patient') router.replace('/(app)/(drawer)/patient/home');
                        else router.replace('/(auth)/login');
                    }
                }
            ]);

        } catch (error: any) {
            console.error(error);
            Alert.alert("Erro", "Falha ao atualizar senha. Tente fazer login novamente.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView 
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.container}
        >
            <View style={styles.content}>
                <FontAwesome6 name="lock" size={60} color="#5BDE4F" style={{marginBottom: 20}} />
                <Text style={styles.title}>Definir Nova Senha</Text>
                <Text style={styles.subtitle}>
                    Como este é seu primeiro acesso, você precisa criar uma senha segura para continuar.
                </Text>

                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Nova Senha</Text>
                    <TextInput 
                        style={styles.input}
                        secureTextEntry
                        value={newPassword}
                        onChangeText={setNewPassword}
                        placeholder="Mínimo 6 caracteres"
                        placeholderTextColor="#666"
                    />
                </View>

                <View style={styles.inputContainer}>
                    <Text style={styles.label}>Confirmar Senha</Text>
                    <TextInput 
                        style={styles.input}
                        secureTextEntry
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                        placeholder="Repita a senha"
                        placeholderTextColor="#666"
                    />
                </View>

                <Pressable 
                    style={[styles.button, loading && {opacity: 0.7}]} 
                    onPress={handleChangePassword}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color="#1d1e24" />
                    ) : (
                        <Text style={styles.buttonText}>Salvar e Entrar</Text>
                    )}
                </Pressable>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#282828', justifyContent: 'center', alignItems: 'center' },
    content: { width: '85%', alignItems: 'center' },
    title: { fontSize: 24, fontWeight: 'bold', color: 'white', marginBottom: 10 },
    subtitle: { fontSize: 14, color: '#ccc', textAlign: 'center', marginBottom: 30 },
    inputContainer: { width: '100%', marginBottom: 15 },
    label: { color: 'white', marginBottom: 5, fontWeight: 'bold', marginLeft: 5 },
    input: { backgroundColor: 'white', borderRadius: 10, padding: 15, fontSize: 16, color: '#1d1e24' },
    button: { backgroundColor: '#5BDE4F', width: '100%', padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 20 },
    buttonText: { color: '#1d1e24', fontSize: 18, fontWeight: 'bold' }
});