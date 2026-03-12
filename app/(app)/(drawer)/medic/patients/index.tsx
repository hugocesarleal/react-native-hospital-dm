import React, { useState, useRef, useEffect } from 'react';
import { 
    StyleSheet, Text, View, TextInput, Pressable, FlatList, Dimensions, Modal, ScrollView, ActivityIndicator, Alert
} from "react-native";
import Header from "../../../../../components/HeaderMedic";
import { StatusBar } from "expo-status-bar";
import { FontAwesome6 } from "@expo/vector-icons";
import { useRouter } from 'expo-router';
import { 
    collection, query, where, onSnapshot, orderBy, doc, updateDoc, deleteDoc, getDocs, addDoc, serverTimestamp, arrayUnion 
} from "firebase/firestore";
import { db, auth } from "../../../../../firebase.config";
import listenWards from "../../../../../utils/listerWards";
import listenBeds from "../../../../../utils/listenBeds";
import { HospitalWards } from "../../../../../interfaces/HospitalWards";
import { HospitalBeds } from "../../../../../interfaces/HospitalBeds";

// ... (Interfaces Patient e DischargeAnalysis mantidas iguais ao anterior) ...
interface Patient {
    id: string;
    name: string;
    ward?: string;
    bed?: string;
    ward_id?: string;
    bed_id?: string;
    details?: string;
}

interface DischargeAnalysis {
    allowed: boolean;
    daysHospitalized: number;
    feverDays: number;
    bpIssuesDays: number;
    spo2IssuesDays: number;
    reasons: string[];
}

const MENU_OPTIONS = ['QR Code', 'Diary entry', 'Link ward', 'Discharge', 'Edit', 'Delete'];
const { width, height } = Dimensions.get('window');

// --- Componentes Auxiliares ---
const PatientItem = ({ patient, onMenuToggle, isActive }: { patient: Patient, onMenuToggle: any, isActive: boolean }) => {
    const moreButtonRef = useRef<View>(null);
    const handleMenuPress = () => { moreButtonRef.current?.measure((fx, fy, w, h, px, py) => { onMenuToggle(patient.id, py); }); };
    return (
        <View style={styles.patientItemContainer}>
            <Pressable style={({ pressed }) => [styles.patientItem, isActive && styles.patientItemActive, pressed && styles.buttonPressed]}>
                <View style={styles.patientIcon}><FontAwesome6 name="user" size={width * 0.06} color="#fff" /></View>
                <View style={styles.patientInfo}>
                    <Text style={styles.patientName}>{patient.name}</Text>
                    <Text style={styles.patientDetails}>{patient.details || "No ward assigned"}</Text>
                </View>
                <Pressable ref={moreButtonRef} style={({ pressed }) => [styles.moreButton, pressed && styles.buttonPressed]} onPress={handleMenuPress}>
                    <FontAwesome6 name="ellipsis-vertical" size={width * 0.07} color="#fff" />
                </Pressable>
            </Pressable>
        </View>
    );
};

const DropdownMenu = ({ options, topPosition, onSelect }: any) => {
    return (
        <View style={[styles.dropdownMenu, { top: topPosition }]}>
            {options.map((option: string) => (
                <Pressable key={option} style={({ pressed }) => [styles.menuItem, pressed && styles.buttonPressed]} onPress={() => onSelect(option)}>
                    <Text style={[styles.menuItemText, option === 'Delete' && { color: '#FF4B63', fontWeight: 'bold' }]}>{option}</Text>
                </Pressable>
            ))}
        </View>
    );
};

// --- MODAL LINK WARD (Agora Dinâmico) ---
const LinkWardModal = ({ visible, onClose, patientName, onSave, hospitalId }: any) => {
    const [wards, setWards] = useState<HospitalWards[]>([]);
    const [beds, setBeds] = useState<HospitalBeds[]>([]);
    const [selectedWard, setSelectedWard] = useState<HospitalWards | null>(null);
    const [selectedBed, setSelectedBed] = useState<HospitalBeds | null>(null);
    const [filteredBeds, setFilteredBeds] = useState<HospitalBeds[]>([]);

    useEffect(() => {
        if (!visible || !hospitalId) return;
        const unsubWards = listenWards(hospitalId, setWards);
        const unsubBeds = listenBeds(hospitalId, setBeds);
        return () => { unsubWards(); unsubBeds(); }
    }, [visible, hospitalId]);

    useEffect(() => {
        if (selectedWard) {
            setFilteredBeds(beds.filter(b => b.ward_id === selectedWard.id && !b.occupied));
        } else {
            setFilteredBeds([]);
        }
    }, [selectedWard, beds]);

    const handleSave = () => {
        if (selectedWard && selectedBed) {
            onSave(selectedWard, selectedBed);
            onClose();
            setSelectedWard(null);
            setSelectedBed(null);
        }
    };

    return (
        <Modal animationType="slide" transparent={true} visible={visible} onRequestClose={onClose}>
            <View style={styles.modalOverlay}>
                <View style={styles.linkWardModalContent}>
                    <View style={styles.modalHeader}>
                        <Text style={[styles.modalTitle, {color: 'white'}]}>Link Ward</Text>
                        <Text style={styles.modalSubtitle}>{patientName}</Text>
                    </View>
                    <ScrollView style={styles.wardSelectionContainer}>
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
                                <Text style={[styles.sectionLabel, { marginTop: 25 }]}>Select Available Bed:</Text>
                                <View style={styles.optionsGrid}>
                                    {filteredBeds.length > 0 ? filteredBeds.map((bed) => (
                                        <Pressable key={bed.id} style={[styles.optionButton, selectedBed?.id === bed.id && styles.optionButtonSelected]} onPress={() => setSelectedBed(bed)}>
                                            <Text style={[styles.optionText, selectedBed?.id === bed.id && styles.optionTextSelected]}>{bed.name}</Text>
                                        </Pressable>
                                    )) : <Text style={{color: '#EC5A6D'}}>No beds available.</Text>}
                                </View>
                            </>
                        )}
                    </ScrollView>
                    <View style={styles.modalActions}>
                        <Pressable style={[styles.modalActionButton, styles.cancelButton]} onPress={onClose}><Text style={styles.cancelButtonText}>Cancel</Text></Pressable>
                        <Pressable style={[styles.modalActionButton, styles.confirmButton, (!selectedWard || !selectedBed) && styles.disabledButton]} onPress={handleSave} disabled={!selectedWard || !selectedBed}><Text style={styles.confirmButtonText}>Save</Text></Pressable>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

// ... (QRCodeModal e DischargeModal permanecem iguais, vou omitir para poupar espaço mas devem estar no arquivo final) ...
const QRCodeModal = ({ visible, onClose, patientName }: any) => {
     return (
        <Modal animationType="fade" transparent={true} visible={visible} onRequestClose={onClose}>
            <Pressable style={styles.modalOverlay} onPress={onClose}>
                <Pressable style={styles.qrModalContent} onPress={() => {}}> 
                    <Text style={[styles.modalTitle, styles.qrModalTitle]}>QR Code</Text>
                    <Text style={styles.modalSubtitle}>{patientName}</Text>
                    <View style={styles.qrCodePlaceholder}>
                        <FontAwesome6 name="qrcode" size={width * 0.5} color="#1d1e24" />
                    </View>
                    <Pressable style={styles.closeButton} onPress={onClose}><Text style={styles.closeButtonText}>Close</Text></Pressable>
                </Pressable>
            </Pressable>
        </Modal>
    );
}

const DischargeModal = ({ visible, onClose, analysis, onConfirm, isProcessing }: { visible: boolean, onClose: () => void, analysis: DischargeAnalysis | null, onConfirm: (note: string) => void, isProcessing: boolean }) => {
    const [dischargeNote, setDischargeNote] = useState('');
    if (!analysis) return null;
    return (
        <Modal animationType="fade" transparent={true} visible={visible} onRequestClose={onClose}>
            <Pressable style={styles.modalOverlay} onPress={onClose}>
                <Pressable style={[styles.dischargeModalContent, !analysis.allowed ? {backgroundColor: '#ffcccb'} : {backgroundColor: '#EAD6FF'}]} onPress={() => {}}>
                    <FontAwesome6 name={analysis.allowed ? "clipboard-check" : "circle-exclamation"} size={width * 0.15} color={analysis.allowed ? "#5BDE4F" : "#990000"} style={{ marginBottom: 15 }} />
                    <Text style={styles.dischargeTitle}>{analysis.allowed ? "Discharge Authorized" : "Discharge Unauthorized"}</Text>
                    <View style={styles.summaryBox}>
                        <Text style={styles.summaryTitle}>Summary (Last 3 Days):</Text>
                        <Text style={styles.summaryText}>• Days Hospitalized: {analysis.daysHospitalized}</Text>
                        <Text style={[styles.summaryText, analysis.feverDays > 0 && styles.warningText]}>• Days with Fever ({'>'}38°C): {analysis.feverDays}</Text>
                        <Text style={[styles.summaryText, analysis.bpIssuesDays > 0 && styles.warningText]}>• Days BP Out of Range: {analysis.bpIssuesDays}</Text>
                        <Text style={[styles.summaryText, analysis.spo2IssuesDays > 0 && styles.warningText]}>• Days SpO2 {'<'} 88%: {analysis.spo2IssuesDays}</Text>
                    </View>
                    {!analysis.allowed ? (
                        <>
                            <Text style={styles.dischargeMessage}>Patient cannot be discharged yet. Clinical parameters are out of safe limits.</Text>
                            <Pressable style={({ pressed }) => [styles.okButton, pressed && styles.buttonPressed, {backgroundColor: '#FF4B4B'}]} onPress={onClose}><Text style={styles.okButtonText}>Close</Text></Pressable>
                        </>
                    ) : (
                        <View style={{width: '100%', marginTop: 10}}>
                            <Text style={styles.labelDark}>Discharge Instructions & Home Treatment (Optional):</Text>
                            <TextInput style={styles.dischargeInput} multiline placeholder="Enter instructions for home care..." placeholderTextColor="#666" value={dischargeNote} onChangeText={setDischargeNote}/>
                            <View style={styles.modalActions}>
                                <Pressable style={({ pressed }) => [styles.modalActionButton, styles.cancelButton, pressed && styles.buttonPressed]} onPress={onClose}><Text style={styles.cancelButtonText}>Cancel</Text></Pressable>
                                <Pressable style={({ pressed }) => [styles.modalActionButton, styles.confirmButton, isProcessing && styles.disabledButton, pressed && styles.buttonPressed]} onPress={() => onConfirm(dischargeNote)} disabled={isProcessing}>{isProcessing ? <ActivityIndicator color="#1d1e24"/> : <Text style={styles.confirmButtonText}>Confirm Discharge</Text>}</Pressable>
                            </View>
                        </View>
                    )}
                </Pressable>
            </Pressable>
        </Modal>
    );
};

// --- Componente Principal ---
export default function PatientManage() {
    const router = useRouter();
    const [searchQuery, setSearchQuery] = useState('');
    const [menuState, setMenuState] = useState<{ id: string | null; posY: number | null }>({ id: null, posY: null });
    const [hospitalId, setHospitalId] = useState<string | null>(null);
    const [qrModalVisible, setQrModalVisible] = useState(false);
    const [linkWardModalVisible, setLinkWardModalVisible] = useState(false);
    const [dischargeModalVisible, setDischargeModalVisible] = useState(false);
    const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
    const [dischargeAnalysis, setDischargeAnalysis] = useState<DischargeAnalysis | null>(null);
    const [isProcessingDischarge, setIsProcessingDischarge] = useState(false);
    const [patients, setPatients] = useState<Patient[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => { getDocs(collection(db, "hospital")).then(snap => { if(!snap.empty) setHospitalId(snap.docs[0].id); }); }, []);

    useEffect(() => {
        const q = query(collection(db, "users"), where("role", "==", "patient"), orderBy("name", "asc"));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const patientsList: Patient[] = snapshot.docs.map(doc => {
                const data = doc.data();
                const details = data.ward && data.bed ? `${data.ward} - ${data.bed}` : 'No ward assigned';
                return { id: doc.id, ...data, details } as Patient;
            });
            setPatients(patientsList);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const filteredPatients = patients.filter(p => p.ward && p.name.toLowerCase().includes(searchQuery.toLowerCase()));

    const handleToggleMenu = (patientId: string, yPosition: number) => {
        if (menuState.id === patientId) setMenuState({ id: null, posY: null });
        else setMenuState({ id: patientId, posY: yPosition });
    };

    const handleMenuSelect = (option: string) => {
        const patient = patients.find(p => p.id === menuState.id);
        if (!patient) return;
        setSelectedPatient(patient);
        setMenuState({ id: null, posY: null });
        if (option === 'Edit') router.push({ pathname: "/medic/patients/edit", params: { id: patient.id } });
        if (option === 'Diary entry') router.push({ pathname: "/medic/patients/diary", params: { patientId: patient.id, patientName: patient.name } });
        if (option === 'Delete') {
            Alert.alert("Delete Patient", "Are you sure?", [
                { text: "Cancel", style: "cancel" },
                { text: "Delete", style: "destructive", onPress: async () => {
                    if(hospitalId && patient.bed_id) await updateDoc(doc(db, "hospital", hospitalId, "beds", patient.bed_id), { occupied: false, patientId: null });
                    await deleteDoc(doc(db, "users", patient.id));
                }}
            ]);
        }
        if (option === 'Link ward') setLinkWardModalVisible(true);
        if (option === 'QR Code') setQrModalVisible(true);
        if (option === 'Discharge') checkDischargeEligibility(patient.id);
    };

    const handleLinkWardSave = async (ward: HospitalWards, bed: HospitalBeds) => {
        if (selectedPatient && hospitalId) {
            try {
                if (selectedPatient.bed_id) {
                    await updateDoc(doc(db, "hospital", hospitalId, "beds", selectedPatient.bed_id), { occupied: false, patientId: null });
                }
                await updateDoc(doc(db, "hospital", hospitalId, "beds", bed.id), { occupied: true, patientId: selectedPatient.id });
                
                // ATUALIZAÇÃO DO PACIENTE + INCLUSÃO DO MÉDICO ATUAL NA LISTA
                const currentUser = auth.currentUser;
                await updateDoc(doc(db, "users", selectedPatient.id), {
                    ward: ward.name, ward_id: ward.id, bed: bed.name, bed_id: bed.id,
                    attendingDoctorIds: currentUser ? arrayUnion(currentUser.uid) : undefined
                });

                Alert.alert("Success", "Ward linked and doctor assigned.");
            } catch (error) { console.error("Error linking ward:", error); Alert.alert("Error", "Failed to link ward."); }
        }
    };

    const checkDischargeEligibility = async (patientId: string) => {
        setIsProcessingDischarge(true);
        try {
            const diaryRef = collection(db, "users", patientId, "diary");
            const snapshot = await getDocs(diaryRef);
            const entries = snapshot.docs.map(doc => {
                const data = doc.data();
                const parts = data.date ? data.date.split('/') : [];
                return { ...data, id: doc.id, parsedDate: parts.length === 3 ? new Date(+parts[2], +parts[1] - 1, +parts[0]) : new Date() };
            });
            entries.sort((a: any, b: any) => b.parsedDate - a.parsedDate);
            const daysHospitalized = entries.length;
            const last3Days = entries.slice(0, 3);
            let feverDays = 0, bpIssuesDays = 0, spo2IssuesDays = 0;
            last3Days.forEach((entry: any) => {
                if (parseFloat(entry.temperature?.replace(/[^0-9.]/g, '') || "0") > 38) feverDays++;
                const sys = parseFloat(entry.bloodPressure?.split('/')[0].replace(/[^0-9]/g, '') || "0");
                if (sys > 0 && (sys < 90 || sys > 130)) bpIssuesDays++;
                if (entry.spO2 && parseFloat(entry.spO2.replace(/[^0-9.]/g, '')) < 88) spo2IssuesDays++;
            });
            setDischargeAnalysis({ allowed: (feverDays === 0 && bpIssuesDays === 0 && spo2IssuesDays === 0), daysHospitalized, feverDays, bpIssuesDays, spo2IssuesDays, reasons: [] });
            setDischargeModalVisible(true);
        } catch (error) { console.error(error); Alert.alert("Error", "Failed to analyze data."); } finally { setIsProcessingDischarge(false); }
    };

    const handleConfirmDischarge = async (note: string) => {
        if (!selectedPatient || !hospitalId) return;
        setIsProcessingDischarge(true);
        try {
            if (selectedPatient.bed_id) await updateDoc(doc(db, "hospital", hospitalId, "beds", selectedPatient.bed_id), { occupied: false, patientId: null });
            await updateDoc(doc(db, "users", selectedPatient.id), { ward: null, bed: null, ward_id: null, bed_id: null });
            await addDoc(collection(db, "users", selectedPatient.id, "diary"), { date: new Date().toLocaleDateString('pt-PT'), overview: "PATIENT DISCHARGED", dischargeNotes: note || "No instructions.", createdAt: serverTimestamp() });
            Alert.alert("Success", "Patient discharged."); setDischargeModalVisible(false);
        } catch (error) { console.error(error); Alert.alert("Error", "Failed to discharge."); } finally { setIsProcessingDischarge(false); }
    };

    if (loading) return <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}><ActivityIndicator size="large" color="#5BDE4F" /></View>;

    return (
        <>
            <View style={styles.container}>
                <StatusBar style="light" />
                <Header title="Health2GO" onMenu={() => {}}/>
                <View style={styles.pageTitleContainer}><FontAwesome6 name="user-injured" size={width * 0.06} color="#1d1e24" /><Text style={styles.pageTitleText}>Patients</Text></View>
                <View style={styles.controlsContainer}>
                    <Pressable style={({ pressed }) => [styles.addButton, pressed && styles.buttonPressed]} onPress={() => router.push("/medic/patients/add")}><FontAwesome6 name="plus" size={width * 0.07} color="white" /></Pressable>
                    <View style={styles.searchBar}><TextInput style={styles.searchInput} placeholder="Search" placeholderTextColor="#888" value={searchQuery} onChangeText={setSearchQuery}/><FontAwesome6 name="magnifying-glass" size={width * 0.05} color="#888" /></View>
                </View>
                <FlatList data={filteredPatients} keyExtractor={(item) => item.id} renderItem={({ item }) => (<PatientItem patient={item} onMenuToggle={handleToggleMenu} isActive={menuState.id === item.id}/>)} contentContainerStyle={{ paddingHorizontal: width * 0.05, paddingTop: height * 0.02 }} ListEmptyComponent={<Text style={{color: '#888', textAlign: 'center', marginTop: 20}}>No hospitalized patients.</Text>}/>
            </View>
            {menuState.id !== null && <><Pressable style={styles.menuOverlay} onPress={() => setMenuState({ id: null, posY: null })}/><DropdownMenu options={MENU_OPTIONS} topPosition={menuState.posY} onSelect={handleMenuSelect}/></>}
            <LinkWardModal visible={linkWardModalVisible} onClose={() => setLinkWardModalVisible(false)} patientName={selectedPatient?.name || ''} onSave={handleLinkWardSave} hospitalId={hospitalId}/>
            <DischargeModal visible={dischargeModalVisible} onClose={() => setDischargeModalVisible(false)} analysis={dischargeAnalysis} onConfirm={handleConfirmDischarge} isProcessing={isProcessingDischarge}/>
            <QRCodeModal visible={qrModalVisible} onClose={() => setQrModalVisible(false)} patientName={selectedPatient?.name || ''} />
        </>
    )
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#282828' },
    controlsContainer: { flexDirection: 'row', paddingHorizontal: width * 0.05, paddingVertical: height * 0.025, gap: width * 0.04, alignItems: 'center' },
    addButton: { backgroundColor: '#5BDE4F', width: width * 0.15, height: width * 0.15, borderRadius: width * 0.075, justifyContent: 'center', alignItems: 'center' },
    searchBar: { flex: 1, flexDirection: 'row', backgroundColor: 'white', borderRadius: width * 0.075, paddingHorizontal: width * 0.05, alignItems: 'center', height: width * 0.15 },
    searchInput: { flex: 1, color: 'black', fontSize: width * 0.045, paddingVertical: height * 0.015, marginRight: width * 0.03 },
    patientItemContainer: { marginBottom: height * 0.02 },
    patientItem: { flexDirection: 'row', backgroundColor: '#7A6EAF', padding: width * 0.05, borderRadius: width * 0.05, alignItems: 'center', borderWidth: 3, borderColor: 'transparent' },
    patientItemActive: { borderColor: '#5BDE4F' },
    buttonPressed: { opacity: 0.7 },
    patientIcon: { width: width * 0.12, height: width * 0.12, borderRadius: width * 0.06, backgroundColor: 'rgba(0,0,0,0.2)', justifyContent: 'center', alignItems: 'center' },
    patientInfo: { flex: 1, marginLeft: width * 0.04 },
    patientName: { color: 'white', fontWeight: 'bold', fontSize: width * 0.05 },
    patientDetails: { color: '#ddd', fontSize: width * 0.04, marginTop: 4 },
    moreButton: { paddingHorizontal: width * 0.03, paddingVertical: width * 0.02 },
    dropdownMenu: { position: 'absolute', right: width * 0.05, backgroundColor: '#444', borderRadius: width * 0.03, padding: width * 0.03, zIndex: 1000, elevation: 1000, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.8, shadowRadius: 2 },
    menuOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'transparent', zIndex: 500, elevation: 500 },
    menuItem: { paddingVertical: height * 0.018, paddingHorizontal: width * 0.05 },
    menuItemText: { color: 'white', fontSize: width * 0.045 },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.7)', justifyContent: 'center', alignItems: 'center' },
    qrModalContent: { width: '85%', backgroundColor: 'white', borderRadius: 25, padding: 30, alignItems: 'center', elevation: 5 },
    linkWardModalContent: { width: '90%', maxHeight: '80%', backgroundColor: '#282828', borderRadius: 25, padding: 25, elevation: 5 },
    modalHeader: { alignItems: 'center', marginBottom: 25 },
    modalTitle: { fontSize: width * 0.07, fontWeight: 'bold', marginBottom: 8 },
    qrModalTitle: { color: '#1d1e24' },
    modalSubtitle: { fontSize: width * 0.05, color: '#ccc' },
    qrCodePlaceholder: { backgroundColor: '#fff', padding: 25, borderRadius: 15, borderWidth: 1, borderColor: '#eee', marginBottom: height * 0.05 },
    closeButton: { backgroundColor: '#7A6EAF', paddingVertical: height * 0.018, paddingHorizontal: width * 0.12, borderRadius: width * 0.04 },
    closeButtonText: { color: 'white', fontWeight: 'bold', fontSize: width * 0.05 },
    wardSelectionContainer: { marginBottom: 25 },
    sectionLabel: { color: 'white', fontSize: width * 0.05, fontWeight: 'bold', marginBottom: 15 },
    optionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    optionButton: { backgroundColor: '#444', paddingVertical: 12, paddingHorizontal: 18, borderRadius: 10, borderWidth: 2, borderColor: 'transparent' },
    optionButtonSelected: { borderColor: '#5BDE4F', backgroundColor: '#333' },
    optionText: { color: 'white', fontSize: width * 0.04 },
    optionTextSelected: { color: '#5BDE4F', fontWeight: 'bold' },
    modalActions: { flexDirection: 'row', justifyContent: 'space-between', gap: 15 },
    modalActionButton: { flex: 1, paddingVertical: 15, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    cancelButton: { backgroundColor: '#EC5A6D' },
    confirmButton: { backgroundColor: '#5BDE4F' },
    disabledButton: { opacity: 0.5 },
    cancelButtonText: { color: 'white', fontWeight: 'bold', fontSize: width * 0.045 },
    confirmButtonText: { color: '#1d1e24', fontWeight: 'bold', fontSize: width * 0.045 },
    pageTitleContainer: { flexDirection: 'row', backgroundColor: '#F3DD38', width: '90%', alignSelf: 'center', paddingVertical: height * 0.015, borderRadius: width * 0.03, justifyContent: 'center', alignItems: 'center', gap: width * 0.03, marginTop: height * 0.02, marginBottom: height * 0.03 },
    pageTitleText: { fontSize: width * 0.05, fontWeight: 'bold', color: '#1d1e24' },
    dischargeModalContent: { width: '85%', borderRadius: 25, paddingVertical: height * 0.04, paddingHorizontal: width * 0.06, alignItems: 'center', elevation: 5, borderWidth: 3, borderColor: '#3498db' },
    dischargeTitle: { fontSize: width * 0.06, fontWeight: 'bold', color: 'black', textAlign: 'center', marginBottom: 15 },
    dischargeMessage: { fontSize: width * 0.045, fontWeight: '500', color: 'black', textAlign: 'center', marginBottom: 25 },
    okButton: { backgroundColor: '#FF4B4B', paddingVertical: height * 0.015, paddingHorizontal: width * 0.15, borderRadius: 15 },
    okButtonText: { color: 'black', fontWeight: 'bold', fontSize: width * 0.05 },
    summaryBox: { backgroundColor: 'rgba(255,255,255,0.7)', width: '100%', padding: 10, borderRadius: 10, marginBottom: 15 },
    summaryTitle: { fontWeight: 'bold', marginBottom: 5, color: '#333' },
    summaryText: { fontSize: width * 0.04, color: '#333', marginBottom: 2 },
    warningText: { color: '#990000', fontWeight: 'bold' },
    dischargeInput: { backgroundColor: 'white', width: '100%', minHeight: 80, borderRadius: 10, padding: 10, textAlignVertical: 'top', marginBottom: 15, borderWidth: 1, borderColor: '#ccc' },
    labelDark: { color: '#333', fontWeight: 'bold', marginBottom: 5, alignSelf: 'flex-start' }
});