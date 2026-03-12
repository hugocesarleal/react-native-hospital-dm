import React, { useState, useEffect } from 'react';
import { 
    StyleSheet, Text, View, TextInput, Pressable, FlatList, Dimensions, ActivityIndicator, Alert, Modal, ScrollView
} from "react-native";
import { FontAwesome6 } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import Header from "../../../../../components/HeaderMedic";
import { useRouter } from 'expo-router';

// Imports do Backend
import { 
    collection, query, where, onSnapshot, orderBy, doc, updateDoc, getDocs, arrayUnion 
} from 'firebase/firestore';
import { db, auth } from '../../../../../firebase.config';

// Imports dos Utils
import listenWards from "../../../../../utils/listerWards";
import listenBeds from "../../../../../utils/listenBeds";
import { HospitalWards } from "../../../../../interfaces/HospitalWards";
import { HospitalBeds } from "../../../../../interfaces/HospitalBeds";

const { width, height } = Dimensions.get('window');

export default function AddPatient() {
    const router = useRouter();
    const [searchQuery, setSearchQuery] = useState('');
    const [patients, setPatients] = useState<any[]>([]);
    
    const [wards, setWards] = useState<HospitalWards[]>([]);
    const [beds, setBeds] = useState<HospitalBeds[]>([]);
    const [hospitalId, setHospitalId] = useState<string | null>(null);

    const [loading, setLoading] = useState(true);
    
    const [modalVisible, setModalVisible] = useState(false);
    const [selectedPatient, setSelectedPatient] = useState<{ id: string, name: string } | null>(null);

    const [selectedWard, setSelectedWard] = useState<HospitalWards | null>(null);
    const [selectedBed, setSelectedBed] = useState<HospitalBeds | null>(null);
    const [filteredBeds, setFilteredBeds] = useState<HospitalBeds[]>([]);

    // 1. Buscar Dados do Hospital
    useEffect(() => {
        let unsubWards: () => void;
        let unsubBeds: () => void;

        const fetchHospitalData = async () => {
            try {
                const hospSnap = await getDocs(collection(db, 'hospital'));
                if (!hospSnap.empty) {
                    const hospData = hospSnap.docs[0];
                    setHospitalId(hospData.id);
                    unsubWards = listenWards(hospData.id, (data) => setWards(data));
                    unsubBeds = listenBeds(hospData.id, (data) => setBeds(data));
                }
            } catch (error) {
                console.error("Error fetching hospital data:", error);
            }
        };

        fetchHospitalData();
        return () => { if (unsubWards) unsubWards(); if (unsubBeds) unsubBeds(); }
    }, []);

    // 2. Buscar Pacientes Disponíveis
    useEffect(() => {
        const q = query(
            collection(db, "users"), 
            where("role", "==", "patient"),
            orderBy("name", "asc")
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const list = snapshot.docs
                .map(doc => ({ id: doc.id, ...doc.data() }))
                .filter((p: any) => !p.ward || p.ward === ""); 
            
            setPatients(list);
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    useEffect(() => {
        if (selectedWard) {
            const availableBeds = beds.filter(bed => bed.ward_id === selectedWard.id && !bed.occupied);
            setFilteredBeds(availableBeds);
        } else {
            setFilteredBeds([]);
        }
    }, [selectedWard, beds]);

    const filteredPatients = patients.filter(p => 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.email && p.email.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    const handleSelectPatient = (patient: any) => {
        setSelectedPatient({ id: patient.id, name: patient.name });
        setSelectedWard(null);
        setSelectedBed(null);
        setModalVisible(true);
    };

    const handleAdmitPatient = async () => {
        if (!selectedPatient || !selectedWard || !selectedBed || !hospitalId) return;
        
        const currentUser = auth.currentUser;
        if (!currentUser) {
            Alert.alert("Error", "You must be logged in.");
            return;
        }

        try {
            // 1. Atualiza o Paciente: Define Ala/Cama E adiciona o Médico à lista de responsáveis
            const patientRef = doc(db, "users", selectedPatient.id);
            await updateDoc(patientRef, {
                ward: selectedWard.name,
                ward_id: selectedWard.id,
                bed: selectedBed.name,
                bed_id: selectedBed.id,
                // LÓGICA NOVA: Adiciona o ID do médico atual à lista de médicos que atendem este paciente
                attendingDoctorIds: arrayUnion(currentUser.uid)
            });

            // 2. Marca a Cama como OCUPADA
            const bedRef = doc(db, "hospital", hospitalId, "beds", selectedBed.id);
            await updateDoc(bedRef, {
                occupied: true,
                patientId: selectedPatient.id
            });

            Alert.alert("Success", `${selectedPatient.name} admitted successfully.`);
            setModalVisible(false);
            router.back(); 
        } catch (error) {
            console.error(error);
            Alert.alert("Error", "Failed to admit patient.");
        }
    };

    return (
        <View style={styles.container}>
            <StatusBar style="light" />
            <Header title="Admit Patient" onMenu={() => {}}/>
            
            <View style={styles.pageTitleContainer}>
                <FontAwesome6 name="user-plus" size={width * 0.06} color="#1d1e24" />
                <Text style={styles.pageTitleText}>Select Patient</Text>
            </View>

            <View style={styles.searchContainer}>
                <View style={styles.searchBar}>
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Search name/email"
                        placeholderTextColor="#888"
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                    />
                    <FontAwesome6 name="magnifying-glass" size={width * 0.05} color="#888" />
                </View>
            </View>

            {loading ? (
                <ActivityIndicator size="large" color="#5BDE4F" style={{marginTop: 50}} />
            ) : (
                <FlatList
                    data={filteredPatients}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => (
                        <Pressable 
                            style={({ pressed }) => [styles.patientItem, pressed && styles.buttonPressed]}
                            onPress={() => handleSelectPatient(item)}
                        >
                            <View style={styles.patientIcon}>
                                <FontAwesome6 name="user" size={width * 0.05} color="#fff" />
                            </View>
                            <View style={styles.patientInfo}>
                                <Text style={styles.patientName}>{item.name}</Text>
                                <Text style={styles.patientEmail}>{item.email}</Text>
                            </View>
                            <FontAwesome6 name="chevron-right" size={width * 0.05} color="#fff" />
                        </Pressable>
                    )}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={<Text style={styles.emptyText}>No available patients.</Text>}
                />
            )}

            <Modal animationType="slide" transparent={true} visible={modalVisible} onRequestClose={() => setModalVisible(false)}>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Admit Patient</Text>
                            <Text style={styles.modalSubtitle}>{selectedPatient?.name}</Text>
                        </View>
                        <ScrollView style={{ maxHeight: height * 0.4 }}>
                            <Text style={styles.sectionLabel}>Select Ward:</Text>
                            <View style={styles.optionsGrid}>
                                {wards.map((ward) => (
                                    <Pressable key={ward.id} style={[styles.optionButton, selectedWard?.id === ward.id && styles.optionButtonSelected]} onPress={() => { setSelectedWard(ward); setSelectedBed(null); }}>
                                        <Text style={[styles.optionText, selectedWard?.id === ward.id && styles.optionTextSelected]}>{ward.name}</Text>
                                    </Pressable>
                                ))}
                            </View>
                            {selectedWard && (
                                <>
                                    <Text style={[styles.sectionLabel, { marginTop: 25 }]}>Select Bed:</Text>
                                    <View style={styles.optionsGrid}>
                                        {filteredBeds.length > 0 ? filteredBeds.map((bed) => (
                                            <Pressable key={bed.id} style={[styles.optionButton, selectedBed?.id === bed.id && styles.optionButtonSelected]} onPress={() => setSelectedBed(bed)}>
                                                <Text style={[styles.optionText, selectedBed?.id === bed.id && styles.optionTextSelected]}>{bed.name}</Text>
                                            </Pressable>
                                        )) : <Text style={{color:'#EC5A6D'}}>No beds available.</Text>}
                                    </View>
                                </>
                            )}
                        </ScrollView>
                        <View style={styles.modalActions}>
                            <Pressable style={[styles.modalActionButton, styles.cancelButton]} onPress={() => setModalVisible(false)}>
                                <Text style={styles.cancelButtonText}>Cancel</Text>
                            </Pressable>
                            <Pressable 
                                style={[styles.modalActionButton, styles.confirmButton, (!selectedWard || !selectedBed) && {opacity: 0.5}]} 
                                onPress={handleAdmitPatient}
                                disabled={!selectedWard || !selectedBed}
                            >
                                <Text style={styles.confirmButtonText}>Confirm</Text>
                            </Pressable>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    )
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#282828' },
    pageTitleContainer: { flexDirection: 'row', backgroundColor: '#F3DD38', width: '90%', alignSelf: 'center', paddingVertical: height * 0.015, borderRadius: width * 0.03, justifyContent: 'center', alignItems: 'center', gap: width * 0.03, marginTop: height * 0.02, marginBottom: height * 0.02 },
    pageTitleText: { fontSize: width * 0.05, fontWeight: 'bold', color: '#1d1e24' },
    searchContainer: { paddingHorizontal: width * 0.05, marginBottom: height * 0.02 },
    searchBar: { flexDirection: 'row', backgroundColor: 'white', borderRadius: width * 0.075, paddingHorizontal: width * 0.05, alignItems: 'center', height: width * 0.12 },
    searchInput: { flex: 1, color: 'black', fontSize: width * 0.045, marginRight: width * 0.03 },
    listContent: { paddingHorizontal: width * 0.05, paddingBottom: height * 0.05 },
    patientItem: { flexDirection: 'row', backgroundColor: '#7A6EAF', padding: width * 0.04, borderRadius: width * 0.03, alignItems: 'center', marginBottom: height * 0.015 },
    patientIcon: { width: width * 0.1, height: width * 0.1, borderRadius: width * 0.05, backgroundColor: 'rgba(0,0,0,0.2)', justifyContent: 'center', alignItems: 'center', marginRight: width * 0.04 },
    patientInfo: { flex: 1 },
    patientName: { color: 'white', fontWeight: 'bold', fontSize: width * 0.045 },
    patientEmail: { color: '#ddd', fontSize: width * 0.035 },
    buttonPressed: { opacity: 0.7 },
    emptyText: { color: '#888', textAlign: 'center', marginTop: 20, fontSize: 16 },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.7)', justifyContent: 'center', alignItems: 'center' },
    modalContent: { width: '90%', backgroundColor: '#282828', borderRadius: 25, padding: 25, elevation: 5 },
    modalHeader: { alignItems: 'center', marginBottom: 20 },
    modalTitle: { fontSize: 22, fontWeight: 'bold', color: 'white', marginBottom: 5 },
    modalSubtitle: { fontSize: 18, color: '#F3DD38' },
    sectionLabel: { color: 'white', fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
    optionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    optionButton: { backgroundColor: '#444', paddingVertical: 10, paddingHorizontal: 15, borderRadius: 10, borderWidth: 2, borderColor: 'transparent' },
    optionButtonSelected: { borderColor: '#5BDE4F', backgroundColor: '#333' },
    optionText: { color: 'white' },
    optionTextSelected: { color: '#5BDE4F', fontWeight: 'bold' },
    modalActions: { flexDirection: 'row', justifyContent: 'space-between', gap: 15, marginTop: 25 },
    modalActionButton: { flex: 1, paddingVertical: 15, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    cancelButton: { backgroundColor: '#EC5A6D' },
    confirmButton: { backgroundColor: '#5BDE4F' },
    cancelButtonText: { color: 'white', fontWeight: 'bold' },
    confirmButtonText: { color: '#1d1e24', fontWeight: 'bold' },
});