import React, { useState, useEffect } from 'react';
import { 
    StyleSheet, 
    Text, 
    View, 
    Pressable, 
    ScrollView,
    Dimensions,
    ActivityIndicator
} from "react-native";
import Header from "../../../../../../components/HeaderMedic";
import { FontAwesome6 } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from 'expo-router';

// Backend
import { collection, query, orderBy, onSnapshot, doc, getDoc } from 'firebase/firestore';
import { db } from '../../../../../../firebase.config';

const { width, height } = Dimensions.get('window');

export default function PatientReports() {
    const { patientId } = useLocalSearchParams();
    const router = useRouter();
    
    const [patientName, setPatientName] = useState("Patient");
    const [diaries, setDiaries] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    // 1. Buscar Nome do Paciente
    useEffect(() => {
        if(!patientId) return;
        getDoc(doc(db, "users", patientId as string)).then(snap => {
            if(snap.exists()) setPatientName(snap.data().name);
        });
    }, [patientId]);

    // 2. Buscar Entradas do Diário (Subcoleção 'diary')
    useEffect(() => {
        if(!patientId) return;
        
        const q = query(
            collection(db, "users", patientId as string, "diary"),
            orderBy("date", "desc") // Ordenar por data
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const list = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setDiaries(list);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [patientId]);

    const handleOpenDiaryDetails = (diaryId: string) => {
        router.push({ 
            pathname: "/medic/diaries/[patientId]/[diaryId]", 
            params: { patientId, diaryId } 
        });
    };

    if (loading) return <ActivityIndicator size="large" color="#4B9FFF" style={{flex:1, backgroundColor: '#282828'}} />;

    return (
        <View style={styles.container}>
            <Header title="Patient Reports" onMenu={() => {}}/>
            
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.pageTitleContainer}>
                    <FontAwesome6 name="file-medical" size={width * 0.06} color="#1d1e24" />
                    <Text style={styles.pageTitleText}>{patientName} reports</Text>
                </View>

                {/* Exemplo de Resumo (Pode ser calculado com base na lista 'diaries') */}
                <View style={styles.summaryContainer}>
                    <Text style={styles.summaryLabel}>Total entries</Text>
                    <View style={styles.summaryValueBox}>
                        <Text style={styles.summaryValueText}>{diaries.length}</Text>
                    </View>
                </View>

                <Text style={styles.sectionTitle}>History</Text>
                
                {diaries.length === 0 ? (
                    <Text style={{color:'#888'}}>No diary entries found.</Text>
                ) : (
                    diaries.map((entry) => (
                        <Pressable 
                            key={entry.id}
                            style={({ pressed }) => [styles.diaryCard, pressed && styles.buttonPressed]}
                            onPress={() => handleOpenDiaryDetails(entry.id)}
                        >
                            <View style={styles.diaryRow}>
                                <Text style={styles.diaryLabel}>Date</Text>
                                <View style={styles.diaryValueBox}>
                                    <Text style={styles.diaryValueText}>{entry.date}</Text>
                                    <FontAwesome6 name="calendar-days" size={16} color="#1d1e24" />
                                </View>
                            </View>
                            <View style={styles.diaryRow}>
                                <Text style={styles.diaryLabel}>Temperature</Text>
                                <View style={styles.diaryValueBox}>
                                    <Text style={styles.diaryValueText}>{entry.temperature || '--'} °c</Text>
                                </View>
                            </View>
                             <View style={styles.diaryRow}>
                                <Text style={styles.diaryLabel}>Medication</Text>
                                <View style={[styles.diaryValueBox, {backgroundColor: '#EAD6FF'}]}>
                                    <Text style={styles.diaryValueText} numberOfLines={1}>{entry.medication || 'None'}</Text>
                                </View>
                            </View>
                        </Pressable>
                    ))
                )}
            </ScrollView>
        </View>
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
    summaryContainer: {
        width: '90%',
        marginBottom: height * 0.02,
    },
    summaryLabel: {
        color: 'white',
        fontSize: width * 0.045,
        fontWeight: 'bold',
        marginBottom: 5,
    },
    summaryValueBox: {
        backgroundColor: '#EAD6FF',
        borderRadius: width * 0.03,
        paddingVertical: 5,
        paddingHorizontal: 15,
        alignSelf: 'flex-start',
    },
    summaryValueText: {
        fontSize: width * 0.045,
        fontWeight: 'bold',
        color: '#1d1e24',
    },
    sectionTitle: {
        width: '90%',
        color: 'white',
        fontSize: width * 0.045,
        marginBottom: 10,
    },
    diaryCard: {
        backgroundColor: '#333',
        width: '90%',
        borderRadius: width * 0.04,
        padding: width * 0.04,
        gap: 10,
        marginBottom: height * 0.02,
    },
    diaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    diaryLabel: {
        color: 'white',
        fontSize: width * 0.04,
        flex: 1,
    },
    diaryValueBox: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#EAD6FF',
        borderRadius: width * 0.02,
        paddingVertical: 8,
        paddingHorizontal: 12,
        width: '55%',
    },
    diaryValueText: {
        fontSize: width * 0.04,
        color: '#1d1e24',
        fontWeight: '500',
    },
    buttonPressed: {
        opacity: 0.8,
    }
})