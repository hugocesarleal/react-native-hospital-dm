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
    Alert,
    ActivityIndicator
} from "react-native";
import { FontAwesome6 } from "@expo/vector-icons";
import Header from "../../../../../components/HeaderMedic";
import { useLocalSearchParams, useRouter } from 'expo-router';

// Imports do Backend
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../../../../firebase.config';

const { width, height } = Dimensions.get('window');

export default function EditPatient() {
    const params = useLocalSearchParams();
    const router = useRouter();
    
    // O ID do paciente vem da rota (passado pelo index.tsx)
    const patientId = params.id as string; 

    // Estados para guardar os valores dos campos
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    
    // Estados de controle
    const [loading, setLoading] = useState(false); // Para o salvamento
    const [fetching, setFetching] = useState(true); // Para o carregamento inicial

    // 1. Carregar dados do paciente ao abrir a tela
    useEffect(() => {
        if (!patientId) return;

        const fetchPatientData = async () => {
            try {
                const docRef = doc(db, "users", patientId);
                const docSnap = await getDoc(docRef);

                if (docSnap.exists()) {
                    const data = docSnap.data();
                    setName(data.name || '');
                    setEmail(data.email || ''); // E-mail geralmente vem do Auth ou salvo no doc
                    setPhone(data.telephone || '');
                } else {
                    Alert.alert("Error", "Patient not found.");
                    router.back();
                }
            } catch (error) {
                console.error("Error fetching patient:", error);
                Alert.alert("Error", "Could not load patient data.");
            } finally {
                setFetching(false);
            }
        };

        fetchPatientData();
    }, [patientId]);

    // 2. Salvar alterações no Firestore
    const handleSaveChanges = async () => {
        if (!patientId) return;
        if (!name || !phone) {
            Alert.alert("Missing info", "Name and Telephone are required.");
            return;
        }

        setLoading(true);

        try {
            const docRef = doc(db, "users", patientId);
            
            // Atualizamos apenas Nome e Telefone. 
            // O Email no Firestore geralmente é mantido igual ao Auth para referência.
            // Mudar o email de login requereria admin SDK ou reautenticação.
            await updateDoc(docRef, {
                name: name,
                telephone: phone
            });

            Alert.alert("Success", "Patient details updated successfully!");
            router.back();

        } catch (error) {
            console.error("Error updating patient:", error);
            Alert.alert("Error", "Could not update patient.");
        } finally {
            setLoading(false);
        }
    };

    if (fetching) {
        return (
            <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color="#5BDE4F" />
                <Text style={{color: 'white', marginTop: 10}}>Loading patient data...</Text>
            </View>
        );
    }

    return (
        <KeyboardAvoidingView 
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={{ flex: 1 }}
        >
            <View style={styles.container}>
                <Header title="Edit patient" onMenu={() => {}}/>
                
                <ScrollView contentContainerStyle={styles.scrollContent}>
                    
                    {/* Título da Página (Barra Amarela) */}
                    <View style={styles.pageTitleContainer}>
                        <FontAwesome6 name="user-pen" size={width * 0.07} color="#1d1e24" />
                        <Text style={styles.pageTitleText}>Edit patient</Text>
                    </View>

                    {/* Foto do Perfil (Placeholder) */}
                    <View style={styles.profileImageContainer}>
                        <FontAwesome6 name="user-large" size={width * 0.25} color="#282828" />
                        <View style={styles.editIconContainer}>
                            <FontAwesome6 name="camera" size={width * 0.05} color="white" />
                        </View>
                    </View>

                    {/* Formulário */}
                    <View style={styles.formContainer}>
                        {/* Campo Nome */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Name</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Patient Name"
                                placeholderTextColor="#aaa"
                                value={name}
                                onChangeText={setName}
                            />
                        </View>

                        {/* Campo Email (Read-Only) */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>E-mail</Text>
                            <TextInput
                                style={[styles.input, { backgroundColor: '#bfbfbf', color: '#555' }]} // Estilo visual de desabilitado
                                placeholder="example@gmail.com"
                                placeholderTextColor="#555"
                                value={email}
                                editable={false} // Bloqueado para edição
                            />
                        </View>

                        {/* Campo Telefone */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Telephone</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="+351 912 345 678"
                                placeholderTextColor="#aaa"
                                keyboardType="phone-pad"
                                value={phone}
                                onChangeText={setPhone}
                            />
                        </View>
                    </View>

                    {/* Botão Save Changes */}
                    <Pressable 
                        style={({ pressed }) => [
                            styles.saveButton,
                            pressed && styles.buttonPressed,
                            loading && { opacity: 0.5 }
                        ]}
                        onPress={handleSaveChanges}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#1d1e24" />
                        ) : (
                            <Text style={styles.saveButtonText}>Save changes</Text>
                        )}
                    </Pressable>

                </ScrollView>
            </View>
        </KeyboardAvoidingView>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#282828', // Fundo escuro
    },
    scrollContent: {
        paddingBottom: height * 0.05, // Padding inferior maior
        alignItems: 'center',
    },
    pageTitleContainer: {
        flexDirection: 'row',
        backgroundColor: '#F3DD38', // Amarelo
        width: '90%',
        paddingVertical: height * 0.02, // Padding vertical responsivo
        borderRadius: width * 0.03,
        justifyContent: 'center',
        alignItems: 'center',
        gap: width * 0.03,
        marginTop: height * 0.03,
        marginBottom: height * 0.04,
    },
    pageTitleText: {
        fontSize: width * 0.06, // Tamanho da fonte responsivo
        fontWeight: 'bold',
        color: '#1d1e24',
    },
    profileImageContainer: {
        width: width * 0.4,
        height: width * 0.4,
        backgroundColor: '#7A6EAF', // Roxo
        borderRadius: (width * 0.4) / 2,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: height * 0.04,
        position: 'relative', // Para posicionar o ícone de edição
    },
    editIconContainer: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: '#5BDE4F', // Verde
        width: width * 0.1,
        height: width * 0.1,
        borderRadius: (width * 0.1) / 2,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: '#282828', // Borda para separar da imagem principal
    },
    formContainer: {
        width: '85%',
        gap: height * 0.03, // Espaço maior entre os inputs
    },
    inputGroup: {
        gap: height * 0.01, // Espaço maior entre label e input
    },
    label: {
        color: 'white',
        fontSize: width * 0.045, // Label maior
        marginLeft: 5,
        fontWeight: '600',
    },
    input: {
        backgroundColor: '#EAD6FF', // Lilás claro
        borderRadius: width * 0.03,
        paddingHorizontal: width * 0.05,
        paddingVertical: height * 0.02,
        fontSize: width * 0.045,
        color: '#333',
    },
    saveButton: {
        backgroundColor: '#5BDE4F', // Verde vibrante
        marginTop: height * 0.06,
        paddingVertical: height * 0.025,
        paddingHorizontal: width * 0.1,
        borderRadius: width * 0.03,
        width: '70%',
        alignItems: 'center',
        justifyContent: 'center'
    },
    saveButtonText: {
        color: '#1d1e24',
        fontSize: width * 0.05,
        fontWeight: 'bold',
    },
    buttonPressed: {
        opacity: 0.7,
    }
})