import React, { useState, useEffect } from 'react';
import { 
    StyleSheet, 
    Text, 
    View, 
    ScrollView,
    Dimensions,
    Pressable,
    ActivityIndicator
} from "react-native";
import Header from "../../../../../../components/HeaderMedic";
import { FontAwesome6 } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from 'expo-router';

// Backend
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../../../../../firebase.config';

const { width, height } = Dimensions.get('window');

export default function DiaryDetails() {
    const { patientId, diaryId } = useLocalSearchParams();
    const router = useRouter(); // Hook para navegação
    
    const [patientName, setPatientName] = useState("Patient");
    const [details, setDetails] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            if(!patientId || !diaryId) return;

            try {
                // Buscar nome do paciente
                const userSnap = await getDoc(doc(db, "users", patientId as string));
                if(userSnap.exists()) setPatientName(userSnap.data().name);

                // Buscar detalhes do diário
                const diarySnap = await getDoc(doc(db, "users", patientId as string, "diary", diaryId as string));
                if(diarySnap.exists()) {
                    setDetails(diarySnap.data());
                }
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [patientId, diaryId]);

    if (loading) return <ActivityIndicator size="large" color="#4B9FFF" style={{flex:1, backgroundColor:'#282828'}} />;

    if (!details) return (
        <View style={styles.container}>
            <Header title="Diary Details" onMenu={() => {}}/>
            <Text style={{color:'white', marginTop:20, textAlign:'center'}}>Details not found.</Text>
        </View>
    );

    return (
        <View style={styles.container}>
            <Header title="Diary Details" onMenu={() => {}}/>
            
            <ScrollView contentContainerStyle={styles.scrollContent}>
                
                <View style={styles.pageTitleContainer}>
                    <FontAwesome6 name="file-medical" size={width * 0.06} color="#1d1e24" />
                    <Text style={styles.pageTitleText}>{patientName} diary</Text>
                </View>

                <View style={styles.contentContainer}>
                    
                    <Text style={styles.label}>Date</Text>
                    <View style={styles.dateBox}>
                        <Text style={styles.valueText}>{details.date}</Text>
                        <FontAwesome6 name="calendar-days" size={20} color="#1d1e24" />
                    </View>

                    <Text style={styles.sectionTitle}>Clinical data</Text>
                    <View style={styles.clinicalDataContainer}>
                        <ClinicalRow label="Temperature" value={details.temperature ? `${details.temperature} °c` : '-'} />
                        <ClinicalRow label="Blood Pressure" value={details.bloodPressure ? `${details.bloodPressure} mmHg` : '-'} />
                        <ClinicalRow label="Heart rate" value={details.heartRate ? `${details.heartRate} bpm` : '-'} />
                        <ClinicalRow label="SpO2" value={details.spO2 ? `${details.spO2}%` : '-'} />
                        <ClinicalRow label="Medication" value={details.medication || '-'} />
                    </View>

                    <Text style={styles.label}>Overview</Text>
                    <View style={styles.textBox}>
                        <Text style={styles.valueText}>{details.overview || 'No overview provided.'}</Text>
                    </View>

                    <Text style={styles.label}>Discharge notes</Text>
                    <View style={styles.textBox}>
                        <Text style={styles.valueText}>{details.dischargeNotes || 'No notes.'}</Text>
                    </View>

                </View>

                <View style={styles.actionButtonsContainer}>
                    <Pressable 
                        style={({pressed}) => [styles.pdfButton, pressed && styles.buttonPressed]}
                    >
                        <FontAwesome6 name="file-pdf" size={20} color="#1d1e24" />
                        <Text style={styles.buttonText}>PDF</Text>
                    </Pressable>

                    {/* Botão de Editar Adicionado */}
                    <Pressable 
                        style={({pressed}) => [styles.pdfButton, { backgroundColor: '#F3DD38' }, pressed && styles.buttonPressed]}
                        onPress={() => router.push({
                            pathname: "/medic/patients/diary",
                            params: { patientId, diaryId, patientName }
                        })}
                    >
                        <FontAwesome6 name="pen" size={20} color="#1d1e24" />
                        <Text style={styles.buttonText}>Edit</Text>
                    </Pressable>
                </View>

            </ScrollView>
        </View>
    )
}

// Componente auxiliar para linha
const ClinicalRow = ({label, value}: {label: string, value: string}) => (
    <View style={styles.clinicalRow}>
        <Text style={styles.clinicalLabel}>{label}</Text>
        <View style={styles.clinicalValueBox}>
            <Text style={styles.valueText}>{value}</Text>
        </View>
    </View>
);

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
        backgroundColor: '#4B9FFF',
        width: '90%',
        paddingVertical: height * 0.015,
        borderRadius: width * 0.03,
        justifyContent: 'center',
        alignItems: 'center',
        gap: width * 0.03,
        marginTop: height * 0.02,
        marginBottom: height * 0.03,
    },
    pageTitleText: {
        fontSize: width * 0.05,
        fontWeight: 'bold',
        color: '#1d1e24',
    },
    contentContainer: {
        width: '90%',
        gap: 10,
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
        marginTop: 10,
    },
    dateBox: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#EAD6FF',
        borderRadius: width * 0.03,
        paddingVertical: 12,
        paddingHorizontal: 15,
    },
    valueText: {
        fontSize: width * 0.045,
        color: '#1d1e24',
        fontWeight: '500',
    },
    clinicalDataContainer: {
        backgroundColor: '#333',
        padding: 15,
        borderRadius: 15,
        gap: 12,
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
    clinicalValueBox: {
        backgroundColor: '#FFFFFF', 
        borderRadius: 8,
        paddingVertical: 8,
        paddingHorizontal: 12,
        width: '55%',
    },
    textBox: {
        backgroundColor: '#EAD6FF',
        borderRadius: 15,
        padding: 15,
        minHeight: 60,
    },
    actionButtonsContainer: {
        flexDirection: 'row',
        gap: 15,
        marginTop: 30,
    },
    pdfButton: {
        backgroundColor: '#FF4B63',
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 25,
        borderRadius: 12,
        gap: 8,
    },
    buttonText: {
        color: '#1d1e24',
        fontWeight: 'bold',
        fontSize: 16,
    },
    buttonPressed: {
        opacity: 0.8,
    }
})