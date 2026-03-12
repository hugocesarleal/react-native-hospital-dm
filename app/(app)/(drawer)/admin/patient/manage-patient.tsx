import { Dimensions, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { FontAwesome6 } from "@expo/vector-icons";
import { responsiveSize } from "../../../../../utils/responsiveSize";
import Header from "../../../../../components/Header";
import CustomButtom from "../../../../../components/CustomButton";
import TitleCard from "../../../../../components/TItleCard";
import { collection, doc, getDoc, getDocs, setDoc, updateDoc } from "firebase/firestore";
import { auth, db } from "../../../../../firebase.config";
import { useEffect, useState } from "react";
import { createUserWithEmailAndPassword, sendPasswordResetEmail, signOut } from "firebase/auth";
import { router, useLocalSearchParams } from "expo-router";
import listenWards from "../../../../../utils/listerWards";
import listenBeds from "../../../../../utils/listenBeds";
import { HospitalBeds } from "../../../../../interfaces/HospitalBeds";
import { HospitalWards } from "../../../../../interfaces/HospitalWards";
import { Picker } from "@react-native-picker/picker";
import { getSecondaryAuth } from "../../../../../firebase.secondary";
import { deleteApp } from "firebase/app";

const { width } = Dimensions.get("screen");

export default function AdminAddPatient() {
    const { id_patient } = useLocalSearchParams<{ id_patient?: string }>();

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [telephone, setTelephone] = useState("");
    const [patientWard, setPatientWard] = useState("");
    const [patientBed, setPatientBed] = useState("");

    const [allBeds, setAllBeds] = useState<HospitalBeds[]>([]);
    const [beds, setBeds] = useState<HospitalBeds[]>([]);
    const [wards, setWards] = useState<HospitalWards[] | []>([]);

    const [isLoadingData, setIsLoadingData] = useState(true);

    async function savePatient() {
        try {
            // if (!patientWard || !patientBed) {
            //     alert("Please select a ward and a bed.");
            //     return;
            // }

            const hospitalSnap = await getDocs(collection(db, 'hospital'));
            if (hospitalSnap.empty) return;
            const hospital_id = hospitalSnap.docs[0].id;

            if (!id_patient) {
                const { secondaryAuth, secondaryApp } = await getSecondaryAuth();
                const userCred = await createUserWithEmailAndPassword(secondaryAuth, email, "123456");
                const user = userCred.user;

                await signOut(secondaryAuth);
                await deleteApp(secondaryApp);

                await setDoc(doc(db, "users", user.uid), {
                    uid: user.uid,
                    name, 
                    email, 
                    telephone, 
                    role: "patient", 
                    ward: patientWard, 
                    bed: patientBed,
                    firstLogin: true // <--- ADICIONE ESTA LINHA
                });

                await updateDoc(doc(db, "hospital", hospital_id, "beds", patientBed), {
                    occupied: true,
                    patientId: user.uid
                });

                alert("Patient registered successfully");
            } else {
                const patientDocRef = doc(db, "users", id_patient);
                const snap = await getDoc(patientDocRef);
                const oldBedId = snap.data()?.bed;

                await updateDoc(patientDocRef, { name, telephone, ward: patientWard, bed: patientBed });

                if (oldBedId !== patientBed) {
                    if (oldBedId) {
                        await updateDoc(doc(db, "hospital", hospital_id, "beds", oldBedId), {
                            occupied: false,
                            patientId: null
                        });
                    }

                    if (patientBed) {
                        await updateDoc(doc(db, "hospital", hospital_id, "beds", patientBed), {
                            occupied: true,
                            patientId: id_patient
                        });
                    }
                }

                alert("Patient edited successfully");
            }

            router.push('admin/patient/patients');
        } catch (error) {
            console.error("Error detailed:", error);
            alert("An error occurred. Check the console.");
        }
    }

    useEffect(() => {
        let unsubscribes: (() => void)[] = [];
        async function getWardBedsDetails() {
            const hospitalSnap = await getDocs(collection(db, 'hospital'));
            const hospitalData = hospitalSnap.docs[0];
            if (!hospitalData) return;

            const unsubscribeWards = await listenWards(hospitalData.id, setWards);
            const unsubscribeBeds = await listenBeds(hospitalData.id, setAllBeds);
            unsubscribes.push(unsubscribeWards, unsubscribeBeds);
        }
        getWardBedsDetails();
        return () => unsubscribes.forEach(unsub => unsub());
    }, []);

    useEffect(() => {
        if (id_patient) {
            async function getPatient(id: string) {
                setIsLoadingData(true);
                const patientDocRef = doc(db, "users", id);
                const patientDoc = await getDoc(patientDocRef);

                if (patientDoc.exists()) {
                    const patient = patientDoc.data();
                    setName(patient.name);
                    setTelephone(patient.telephone);
                    setEmail(patient.email);
                    setPatientWard(patient.ward);
                    setPatientBed(patient.bed);
                }

                setTimeout(() => setIsLoadingData(false), 500);
            }
            getPatient(id_patient);
        } else {
            setName('');
            setEmail('');
            setTelephone('');
            setPatientWard('');
            setPatientBed('');
            setIsLoadingData(false);
        }
    }, [id_patient]);

    useEffect(() => {
        if (!patientWard) {
            setBeds([]);
            return;
        }

        const filtered = allBeds.filter(bed => {
            const isSameWard = bed.ward_id === patientWard;
            const isAvailable = !bed.occupied || bed.id === patientBed;

            return isSameWard && isAvailable;
        });

        setBeds(filtered);
    }, [patientWard, allBeds, patientBed]);


    useEffect(() => {
        if (!isLoadingData) {
            setPatientBed('');
        }
    }, [patientWard]);

    return (
        <ScrollView contentContainerStyle={styles.container}>
            <Header title="" backScreen={true} />
            <TitleCard icon="user-injured" text={!id_patient ? "Add patient" : `Edit ${name}`} color="#5BDE4F" />

            <FontAwesome6 name='circle-user' size={responsiveSize(100)}></FontAwesome6>
            <View>
                <Text style={{ fontWeight: "bold", marginLeft: 20, color: "#fff" }}>Name</Text>
                <TextInput
                    placeholder="Insert name..."
                    placeholderTextColor="grey"
                    style={styles.textInput}
                    value={name}
                    onChangeText={setName}
                />
            </View>
            <View pointerEvents={!id_patient ? "auto" : "none"}>
                <Text style={{ fontWeight: "bold", marginLeft: 20, color: "#fff" }}>Email</Text>
                <TextInput
                    placeholder="Insert email..."
                    placeholderTextColor="grey"
                    style={[styles.textInput, { backgroundColor: !id_patient ? "white" : "#e5e5e5" }]}
                    value={email}
                    onChangeText={setEmail}
                    editable={!id_patient}
                />
            </View>
            <View>
                <Text style={{ fontWeight: "bold", marginLeft: 20, color: "#fff" }}>Telephone</Text>
                <TextInput
                    placeholder="Insert telephone..."
                    placeholderTextColor="grey"
                    keyboardType="numeric"
                    style={styles.textInput}
                    value={telephone}
                    onChangeText={setTelephone}
                />
            </View>
            <View >
                <Text style={{ fontWeight: "bold", marginLeft: 20, color: "#fff" }}>Ward</Text>
                <Picker
                    selectedValue={patientWard}
                    onValueChange={(value) => setPatientWard(value)}
                    dropdownIconColor="#000"
                    style={styles.picker}
                >
                    <Picker.Item label="Select a ward..." value="" />
                    {wards.map(ward => (
                        <Picker.Item
                            key={ward.id}
                            label={ward.name}
                            value={ward.id}
                        />
                    ))}
                </Picker>
            </View>
            <View>
                <Text style={{ fontWeight: "bold", marginLeft: 20, color: "#fff" }}>Bed</Text>
                <Picker
                    selectedValue={patientBed}
                    enabled={!!patientWard && beds.length > 0}
                    onValueChange={(value) => setPatientBed(value)}
                    dropdownIconColor="#000"
                    style={styles.picker}
                >
                    <Picker.Item label={beds.length > 0 ? "Select a bed..." : "No beds available"} value="" />
                    {beds.map(bed => (
                        <Picker.Item
                            key={bed.id}
                            label={bed.name}
                            value={bed.id}
                        />
                    ))}
                </Picker>
            </View>
            <CustomButtom
                text={!id_patient ? "Create account" : "Edit patient"}
                style_button={[styles.saveButton, { marginBottom: 10, backgroundColor: !id_patient ? "#4cd14e" : "#4c86d1ff" }]}
                style_text={{ fontWeight: "bold" }}
                onPress={savePatient}
            />
        </ScrollView >
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: "center",
        gap: 10,
        backgroundColor: '#282828'
    },
    textInput: {
        padding: 10,
        borderWidth: 2,
        borderColor: "#d1d1d1ff",
        borderRadius: 8,
        width: width * 0.6,
        backgroundColor: 'white'
    },
    saveButton: {
        padding: 10,
        borderRadius: 8,
        alignItems: "center"
    },
    picker: {
        padding: 12,
        borderWidth: 2,
        borderColor: "#d1d1d1ff",
        borderRadius: 8,
        backgroundColor: 'white',
        width: width * 0.6,
    },
});
