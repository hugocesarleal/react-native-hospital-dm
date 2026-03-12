import { ActivityIndicator, Dimensions, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import Header from "../../../../../components/Header";
import AddButton from "../../../../../components/addButton";
import UserCard from "../../../../../components/UserCard";
import TitleCard from "../../../../../components/TItleCard";
import { Patient } from "../../../../../interfaces/Patient";
import { collection, deleteDoc, doc, getDocs, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { db } from "../../../../../firebase.config";
import { Unsubscribe } from "firebase/auth";
import listenBeds from "../../../../../utils/listenBeds";
import { HospitalBeds } from "../../../../../interfaces/HospitalBeds";
import { HospitalWards } from "../../../../../interfaces/HospitalWards";
import listenWards from "../../../../../utils/listerWards";

const { width } = Dimensions.get("screen");

export default function AdminPatients() {
    const router = useRouter();

    const [patients, setPacients] = useState<Patient[] | []>([])
    const [beds, setBeds] = useState<HospitalBeds[] | []>([])
    const [wards, setWards] = useState<HospitalWards[] | []>([])

    function listenPatients() {
        const patientsColRef = query(collection(db, "users"), where("role", "==", "patient"), orderBy("name"))

        return onSnapshot(patientsColRef, (snapshot) => {
            const patients = snapshot.docs.map(doc => {
                const data = doc.data() as Omit<Patient, "id">
                return { id: doc.id, ...data }
            })

            setPacients(patients)
        })
    }

    const [search, setSearch] = useState('')
    const filteredPatients = patients.filter(patient => patient.name.toLowerCase().includes(search.toLowerCase()));

    const [openDropdown, setOpenDropdown] = useState<string | null>(null);
    const toggleDropdown = (id_patient: string) => {
        setOpenDropdown(openDropdown === id_patient ? null : id_patient);
    };
    const closeDropdown = () => {
        setOpenDropdown(null);
    };
    const handleOptionAction = (action: () => void) => {
        setOpenDropdown(null);
        action();
    };

    const removePatient = (id: string) => {
        const patientDocRef = doc(db, "users", id)
        deleteDoc(patientDocRef);
    }

    useEffect(() => {
        let unsubscribes: (() => void)[] = [];

        async function getWardBedsDetails() {
            const hospitalSnap = await getDocs(collection(db, 'hospital'));
            const hospitalData = hospitalSnap.docs[0]

            const unsubscribeWards = await listenWards(hospitalData.id, (wards) => {
                setWards(wards);
            });

            const unsubscribeBeds = await listenBeds(hospitalData.id, (beds) => {
                setBeds(beds);
            });

            unsubscribes.push(unsubscribeWards, unsubscribeBeds);
        }

        getWardBedsDetails();

        unsubscribes.push(listenPatients());

        return () => {
            unsubscribes.forEach(unsub => unsub && unsub());
        }
    }, [])

    if (!patients) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color="#4B9FFF" />
                <Text>Loading...</Text>
            </View>
        );
    }

    return (
        <ScrollView contentContainerStyle={styles.container} style={{ zIndex: 1, overflow: "visible" }} onTouchStart={closeDropdown}>
            <Header title="" backScreen={true} />
            <TitleCard icon="user-injured" text="Manage patients" color="#5BDE4F" />
            <View style={{ alignItems: "center", justifyContent: "center" }}>
                <View style={{ width: width * 0.7 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, marginTop: 10 }}>
                        <AddButton onPress={() => router.push('admin/patient/manage-patient')} />
                        <View style={{ flex: 1 }}>
                            <Text style={{ fontWeight: "bold", marginLeft: 20 }}></Text>
                            <TextInput
                                placeholder="Search"
                                placeholderTextColor="grey"
                                style={styles.textInput}
                                value={search}
                                onChangeText={(text) => setSearch(text)}
                                onFocus={closeDropdown}
                            />
                        </View>
                    </View>
                </View>
            </View>
            {filteredPatients.map((patient, index) => (
                <View key={patient.name} style={[styles.userCardContainer, { zIndex: 10000 - index }]}>
                    <UserCard
                        icon="circle-user"
                        text={patient.name}
                        // detail={patient.ward}
                        options={[
                            { label: 'See details', action: () => router.push({ pathname: 'admin/patient/patient-details', params: { id_patient: patient.id } }) },
                            { label: 'Edit', action: () => router.push({ pathname: 'admin/patient/manage-patient', params: { id_patient: patient.id } }) },
                            { label: 'Inactivate', action: () => removePatient(patient.id) },
                            { label: 'Delete', action: () => removePatient(patient.id) },
                        ]}
                        isOpen={openDropdown === patient.id}
                        onToggle={() => toggleDropdown(patient.id)}
                        onOptionAction={handleOptionAction}
                    />
                </View>
            ))}
        </ScrollView >
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: "center",
        gap: 10,
        zIndex: 1,
        overflow: "visible",
        flex: 1,
        backgroundColor: '#282828'
    },
    textInput: {
        padding: 10,
        borderWidth: 2,
        borderColor: "#d1d1d1ff",
        borderRadius: 8,
        width: '100%',
        backgroundColor: 'white'
    },
    userCardContainer: {
        zIndex: 9999,
    }
});
