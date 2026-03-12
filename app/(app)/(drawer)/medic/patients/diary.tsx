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
import { doc, getDoc, addDoc, updateDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../../../../../firebase.config';

const { width, height } = Dimensions.get('window');

export default function EditDiary() {
    const router = useRouter();
    const params = useLocalSearchParams();
    
    // Recebe o ID do paciente (obrigatório) e o ID do diário (opcional, para edição)
    const patientId = params.patientId as string;
    const diaryId = params.diaryId as string;
    const patientName = params.patientName as string || "Patient";

    // Estados para os campos do formulário
    const [date, setDate] = useState(new Date().toLocaleDateString('pt-PT')); 
    const [temperature, setTemperature] = useState('');
    const [bloodPressure, setBloodPressure] = useState(''); 
    const [heartRate, setHeartRate] = useState('');
    const [spO2, setSpO2] = useState('');
    const [medication, setMedication] = useState('');
    const [overview, setOverview] = useState('');
    const [dischargeNotes, setDischargeNotes] = useState('');

    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(false);

    // 1. Se houver diaryId, buscar os dados para preencher o formulário (Modo Edição)
    useEffect(() => {
        if (patientId && diaryId) {
            const fetchDiaryEntry = async () => {
                setFetching(true);
                try {
                    const docRef = doc(db, "users", patientId, "diary", diaryId);
                    const docSnap = await getDoc(docRef);

                    if (docSnap.exists()) {
                        const data = docSnap.data();
                        setDate(data.date || '');
                        setTemperature(data.temperature || '');
                        setBloodPressure(data.bloodPressure || '');
                        setHeartRate(data.heartRate || '');
                        setSpO2(data.spO2 || '');
                        setMedication(data.medication || '');
                        setOverview(data.overview || '');
                        setDischargeNotes(data.dischargeNotes || '');
                    } else {
                        Alert.alert("Error", "Diary entry not found.");
                        router.back();
                    }
                } catch (error) {
                    console.error("Error fetching diary:", error);
                    Alert.alert("Error", "Could not load diary details.");
                } finally {
                    setFetching(false);
                }
            };

            fetchDiaryEntry();
        }
    }, [patientId, diaryId]);

    // 2. Função para Salvar (Criar ou Atualizar)
    const handleSaveEntry = async () => {
        if (!patientId) {
            Alert.alert("Error", "No patient selected.");
            return;
        }

        setLoading(true);

        try {
            const diaryData = {
                date,
                temperature,
                bloodPressure,
                heartRate,
                spO2,
                medication,
                overview,
                dischargeNotes,
                updatedAt: serverTimestamp()
            };

            if (diaryId) {
                // Atualizar entrada existente
                const docRef = doc(db, "users", patientId, "diary", diaryId);
                await updateDoc(docRef, diaryData);
                Alert.alert("Success", "Diary entry updated successfully!");
            } else {
                // Criar nova entrada
                // Adiciona createdAt apenas na criação
                const newEntryData = { ...diaryData, createdAt: serverTimestamp() };
                await addDoc(collection(db, "users", patientId, "diary"), newEntryData);
                Alert.alert("Success", "Diary entry created successfully!");
            }
            
            router.back(); // Voltar para a tela anterior

        } catch (error) {
            console.error("Error saving diary:", error);
            Alert.alert("Error", "Could not save diary entry.");
        } finally {
            setLoading(false);
        }
    };

    if (fetching) {
        return (
            <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color="#5BDE4F" />
                <Text style={{color: 'white', marginTop: 10}}>Loading entry...</Text>
            </View>
        );
    }

    return (
        <KeyboardAvoidingView 
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={{ flex: 1 }}
        >
            <View style={styles.container}>
                <Header title={diaryId ? "Edit Diary" : "Add Diary"} onMenu={() => {}}/>
                
                <ScrollView contentContainerStyle={styles.scrollContent}>
                    
                    {/* Título da Página (Barra Amarela) */}
                    <View style={styles.pageTitleContainer}>
                        <FontAwesome6 name="book-medical" size={width * 0.06} color="#1d1e24" />
                        <Text style={styles.pageTitleText}>
                            {diaryId ? `Edit ${patientName} Diary` : `New Entry for ${patientName}`}
                        </Text>
                    </View>

                    {/* Formulário */}
                    <View style={styles.formContainer}>
                        
                        {/* Campo Dia */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Date</Text>
                            <View style={styles.dateInputContainer}>
                                <TextInput
                                    style={[styles.input, { flex: 1 }]}
                                    value={date}
                                    onChangeText={setDate}
                                    placeholder="DD/MM/YYYY"
                                    placeholderTextColor="#666"
                                />
                                <FontAwesome6 name="calendar-days" size={width * 0.05} color="#1d1e24" style={styles.calendarIcon} />
                            </View>
                        </View>

                        {/* Secção de Dados Clínicos */}
                        <Text style={styles.sectionTitle}>Clinical data</Text>
                        <View style={styles.clinicalDataContainer}>
                            
                            {/* Temperatura */}
                            <View style={styles.clinicalRow}>
                                <Text style={styles.clinicalLabel}>Temperature</Text>
                                <View style={styles.unitInputContainer}>
                                    <TextInput 
                                        style={styles.clinicalInput} 
                                        value={temperature} 
                                        onChangeText={setTemperature}
                                        keyboardType="numeric"
                                        maxLength={5} 
                                        placeholder="0"
                                        placeholderTextColor="#999"
                                    />
                                    <Text style={styles.unitText}>°c</Text>
                                </View>
                            </View>

                            {/* Pressão Arterial */}
                            <View style={styles.clinicalRow}>
                                <Text style={styles.clinicalLabel}>Blood Pressure</Text>
                                <View style={styles.unitInputContainer}>
                                    <TextInput 
                                        style={styles.clinicalInput} 
                                        value={bloodPressure} 
                                        onChangeText={setBloodPressure}
                                        keyboardType="numbers-and-punctuation"
                                        placeholder="120/80"
                                        placeholderTextColor="#999"
                                    />
                                    <Text style={styles.unitText}>mmHg</Text>
                                </View>
                            </View>

                            {/* Frequência Cardíaca */}
                            <View style={styles.clinicalRow}>
                                <Text style={styles.clinicalLabel}>Heart rate</Text>
                                <View style={styles.unitInputContainer}>
                                    <TextInput 
                                        style={styles.clinicalInput} 
                                        value={heartRate} 
                                        onChangeText={setHeartRate}
                                        keyboardType="numeric"
                                        maxLength={3}
                                        placeholder="0"
                                        placeholderTextColor="#999"
                                    />
                                    <Text style={styles.unitText}>bpm</Text>
                                </View>
                            </View>

                            {/* SpO2 */}
                            <View style={styles.clinicalRow}>
                                <Text style={styles.clinicalLabel}>SpO2</Text>
                                <View style={styles.unitInputContainer}>
                                    <TextInput 
                                        style={styles.clinicalInput} 
                                        value={spO2} 
                                        onChangeText={setSpO2}
                                        keyboardType="numeric"
                                        maxLength={3}
                                        placeholder="0"
                                        placeholderTextColor="#999"
                                    />
                                    <Text style={styles.unitText}>%</Text>
                                </View>
                            </View>

                            {/* Medicação */}
                            <View style={styles.clinicalRow}>
                                <Text style={styles.clinicalLabel}>Medication</Text>
                                <TextInput 
                                    style={[styles.input, { width: '55%', textAlign: 'center' }]} 
                                    value={medication} 
                                    onChangeText={setMedication} 
                                    placeholder="Ex: Paracetamol"
                                    placeholderTextColor="#666"
                                />
                            </View>
                        </View>

                        {/* Campo Overview */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Overview</Text>
                            <TextInput
                                style={[styles.input, styles.textArea]}
                                multiline={true}
                                numberOfLines={3}
                                value={overview}
                                onChangeText={setOverview}
                                placeholder="Patient status summary..."
                                placeholderTextColor="#666"
                            />
                        </View>

                        {/* Campo Discharge Notes */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Discharge notes</Text>
                            <TextInput
                                style={styles.input}
                                value={dischargeNotes}
                                onChangeText={setDischargeNotes}
                                placeholder="Notes regarding discharge..."
                                placeholderTextColor="#666"
                            />
                        </View>

                    </View>

                    {/* Botões de Ação */}
                    <View style={styles.actionButtonsContainer}>
                        <Pressable 
                            style={({ pressed }) => [styles.saveButton, pressed && styles.buttonPressed, loading && {opacity: 0.5}]}
                            onPress={handleSaveEntry}
                            disabled={loading}
                        >
                            {loading ? (
                                <ActivityIndicator color="white" />
                            ) : (
                                <Text style={styles.saveButtonText}>Save entry</Text>
                            )}
                        </Pressable>

                        <Pressable 
                            style={({ pressed }) => [styles.pdfButton, pressed && styles.buttonPressed]}
                            onPress={() => Alert.alert("Feature", "PDF Generation to be implemented.")}
                        >
                            <FontAwesome6 name="file-pdf" size={width * 0.05} color="#1d1e24" />
                            <Text style={styles.pdfButtonText}>PDF</Text>
                        </Pressable>
                    </View>

                </ScrollView>
            </View>
        </KeyboardAvoidingView>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#282828',
    },
    scrollContent: {
        paddingBottom: height * 0.05,
        alignItems: 'center',
    },
    pageTitleContainer: {
        flexDirection: 'row',
        backgroundColor: '#F3DD38',
        width: '90%',
        paddingVertical: height * 0.015,
        borderRadius: width * 0.03,
        justifyContent: 'center',
        alignItems: 'center',
        gap: width * 0.03,
        marginTop: height * 0.03,
        marginBottom: height * 0.03,
    },
    pageTitleText: {
        fontSize: width * 0.05,
        fontWeight: 'bold',
        color: '#1d1e24',
    },
    formContainer: {
        width: '90%',
        gap: height * 0.02,
    },
    inputGroup: {
        gap: height * 0.01,
    },
    label: {
        color: 'white',
        fontSize: width * 0.045,
        marginLeft: 5,
    },
    sectionTitle: {
        color: 'white',
        fontSize: width * 0.045,
        marginLeft: 5,
        marginTop: height * 0.01,
    },
    input: {
        backgroundColor: '#EAD6FF',
        borderRadius: width * 0.02,
        paddingHorizontal: width * 0.04,
        paddingVertical: height * 0.015,
        fontSize: width * 0.04,
        color: '#333',
        fontWeight: '500',
    },
    dateInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#EAD6FF',
        borderRadius: width * 0.02,
    },
    calendarIcon: {
        paddingRight: width * 0.04,
    },
    clinicalDataContainer: {
        backgroundColor: '#3A3A3C',
        padding: width * 0.04,
        borderRadius: width * 0.03,
        gap: height * 0.015,
    },
    clinicalRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    clinicalLabel: {
        color: 'white',
        fontSize: width * 0.04,
        flex: 1,
    },
    unitInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#EAD6FF',
        borderRadius: width * 0.02,
        width: '55%',
        paddingHorizontal: width * 0.02,
        height: height * 0.055,
    },
    clinicalInput: {
        minWidth: '20%',
        textAlign: 'center',
        fontSize: width * 0.04,
        color: '#333',
        fontWeight: '500',
        paddingVertical: 0,
    },
    unitText: {
        fontSize: width * 0.035,
        color: '#555',
        fontWeight: 'bold',
        marginLeft: 4,
    },
    textArea: {
        minHeight: height * 0.1,
        textAlignVertical: 'top',
    },
    actionButtonsContainer: {
        marginTop: height * 0.04,
        alignItems: 'center',
        gap: height * 0.02,
        width: '100%',
    },
    saveButton: {
        backgroundColor: '#3454D1',
        paddingVertical: height * 0.015,
        paddingHorizontal: width * 0.1,
        borderRadius: width * 0.03,
        width: '50%',
        alignItems: 'center',
        justifyContent: 'center',
    },
    saveButtonText: {
        color: 'white',
        fontSize: width * 0.05,
        fontWeight: 'bold',
    },
    pdfButton: {
        backgroundColor: '#EC5A6D',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: height * 0.01,
        paddingHorizontal: width * 0.05,
        borderRadius: width * 0.02,
        gap: width * 0.02,
    },
    pdfButtonText: {
        color: '#1d1e24',
        fontSize: width * 0.045,
        fontWeight: 'bold',
    },
    buttonPressed: {
        opacity: 0.7,
    }
})