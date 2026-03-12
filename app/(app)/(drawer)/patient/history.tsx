import React, { useState, useEffect } from 'react';
import { 
    StyleSheet, Text, View, FlatList, Pressable, Dimensions, ActivityIndicator 
} from "react-native";
import { FontAwesome6 } from "@expo/vector-icons";
import Header from "../../../../components/Header";

// Backend Imports
import { auth, db } from "../../../../firebase.config";
import { collection, query, orderBy, onSnapshot } from "firebase/firestore";

const { width } = Dimensions.get('window');

// Item da Lista de Histórico
const HistoryItem = ({ item }: any) => {
    const [expanded, setExpanded] = useState(false);

    return (
        <View style={styles.historyItem}>
            <Pressable 
                style={styles.historyHeader} 
                onPress={() => setExpanded(!expanded)}
            >
                <View style={styles.dateContainer}>
                    <FontAwesome6 name="calendar-day" size={20} color="#1d1e24" />
                    <Text style={styles.dateText}>{item.date}</Text>
                </View>
                <FontAwesome6 name={expanded ? "chevron-up" : "chevron-down"} size={16} color="#666" />
            </Pressable>

            {expanded && (
                <View style={styles.historyDetails}>
                    {/* Dados Clínicos */}
                    <View style={styles.dataGrid}>
                        <View style={styles.dataBox}>
                            <FontAwesome6 name="temperature-half" size={16} color="#FF4B63" />
                            <Text style={styles.dataLabel}>Temp</Text>
                            <Text style={styles.dataValue}>{item.temperature || '--'} °C</Text>
                        </View>
                        <View style={styles.dataBox}>
                            <FontAwesome6 name="heart-pulse" size={16} color="#FF4B63" />
                            <Text style={styles.dataLabel}>BP</Text>
                            <Text style={styles.dataValue}>{item.bloodPressure || '--'}</Text>
                        </View>
                        <View style={styles.dataBox}>
                            <FontAwesome6 name="lungs" size={16} color="#FF4B63" />
                            <Text style={styles.dataLabel}>SpO2</Text>
                            <Text style={styles.dataValue}>{item.spO2 || '--'} %</Text>
                        </View>
                    </View>

                    {/* Visão Geral */}
                    {item.overview && (
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Overview</Text>
                            <Text style={styles.sectionText}>{item.overview}</Text>
                        </View>
                    )}

                    {/* Medicamentos */}
                    {item.medication && (
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Medication</Text>
                            <Text style={styles.sectionText}>{item.medication}</Text>
                        </View>
                    )}
                </View>
            )}
        </View>
    );
};

export default function PatientHistory() {
    const [history, setHistory] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const user = auth.currentUser;
        if (!user) return;

        // Busca o diário ordenado por data (ajuste o nome do campo 'date' se necessário no seu banco)
        // Se a data for string DD/MM/YYYY, a ordenação alfabética pode falhar, idealmente use timestamp no backend
        const q = query(
            collection(db, "users", user.uid, "diary"),
            orderBy("date", "desc") // Nota: se 'date' for string, a ordenação pode não ser perfeita cronologicamente
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const list = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setHistory(list);
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    return (
        <View style={styles.container}>
            <Header title="" />
            
            <View style={styles.pageTitleContainer}>
                <FontAwesome6 name="file-medical" size={24} color="#fff" />
                <Text style={styles.pageTitle}>Histórico Clínico</Text>
            </View>

            {loading ? (
                <ActivityIndicator size="large" color="#5BDE4F" style={{marginTop: 50}} />
            ) : (
                <FlatList
                    data={history}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => <HistoryItem item={item} />}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={
                        <Text style={styles.emptyText}>Nenhum registro histórico encontrado.</Text>
                    }
                />
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#282828' },
    pageTitleContainer: { flexDirection: 'row', backgroundColor: '#4B9FFF', width: '90%', alignSelf: 'center', paddingVertical: 15, borderRadius: 15, alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 20, marginBottom: 20 },
    pageTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
    listContent: { paddingHorizontal: 20, paddingBottom: 50 },
    emptyText: { color: '#888', textAlign: 'center', marginTop: 30, fontSize: 16 },
    
    // History Item Styles
    historyItem: { backgroundColor: '#EAD6FF', borderRadius: 15, marginBottom: 15, overflow: 'hidden' },
    historyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15, backgroundColor: '#fff' },
    dateContainer: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    dateText: { fontSize: 18, fontWeight: 'bold', color: '#1d1e24' },
    
    historyDetails: { padding: 15, backgroundColor: '#f0f0f0' },
    dataGrid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
    dataBox: { backgroundColor: 'white', flex: 1, marginHorizontal: 5, padding: 10, borderRadius: 10, alignItems: 'center', elevation: 2 },
    dataLabel: { fontSize: 12, color: '#666', marginTop: 5 },
    dataValue: { fontSize: 16, fontWeight: 'bold', color: '#1d1e24' },
    
    section: { marginBottom: 10, backgroundColor: 'white', padding: 10, borderRadius: 10 },
    sectionTitle: { fontSize: 14, fontWeight: 'bold', color: '#5BDE4F', marginBottom: 5 },
    sectionText: { fontSize: 14, color: '#333' }
});