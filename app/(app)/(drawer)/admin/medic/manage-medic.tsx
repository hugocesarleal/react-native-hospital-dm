import { Dimensions, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { FontAwesome6 } from "@expo/vector-icons";
import { responsiveSize } from "../../../../../utils/responsiveSize";
import Header from "../../../../../components/Header";
import CustomButtom from "../../../../../components/CustomButton";
import TitleCard from "../../../../../components/TItleCard";
import { Picker } from '@react-native-picker/picker';
import { createUserWithEmailAndPassword, sendPasswordResetEmail, signOut, Unsubscribe } from "firebase/auth";
import { auth, db } from "../../../../../firebase.config";
import { collection, doc, getDoc, getDocs, setDoc, updateDoc } from "firebase/firestore";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { HospitalServices } from "../../../../../interfaces/HospitalService";
import listenServices from "../../../../../utils/listenServices";
import { getSecondaryAuth } from "../../../../../firebase.secondary";
import { deleteApp } from "firebase/app";

const { width } = Dimensions.get("screen");

export default function AdminAddMedics() {
    const { id_medic } = useLocalSearchParams<{ id_medic?: string }>();

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [telephone, setTelephone] = useState('');
    const [nif, setNif] = useState('');
    const [cfm, setCfm] = useState('');
    const [service, setService] = useState('');
    const [hospitalServices, setHospitalServices] = useState<HospitalServices[] | []>()

    async function getMedic(id_medic: string) {
        const medicDocRef = doc(db, "users", id_medic);
        const medicDoc = await getDoc(medicDocRef);

        if (medicDoc.exists()) {
            const medic = medicDoc.data()

            setName(medic.name)
            setTelephone(medic.telephone)
            setEmail(medic.email)
            setNif(medic.nif)
            setCfm(medic.cfm)
            setService(medic.service)
        }
    }

    async function saveMedic() {
        try {
            if (!id_medic) {
                // const tempPassword = Math.random().toString(36).slice(-8); // gera senha aleatória
                // const userCred = await createUserWithEmailAndPassword(auth, email, tempPassword);
                // await sendPasswordResetEmail(auth, email)

                const { secondaryAuth, secondaryApp } = await getSecondaryAuth();
                const userCred = await createUserWithEmailAndPassword(secondaryAuth, email, "123456");
                const user = userCred.user;

                await signOut(secondaryAuth);
                await deleteApp(secondaryApp);

                const usersColRef = doc(db, "users", user.uid)
                await setDoc(usersColRef, {
                    uid: user.uid,
                    name: name,
                    email: email,
                    telephone: telephone,
                    nif: nif,
                    cfm: cfm,
                    service: service,
                    role: "medic",
                    firstLogin: true // <--- ADICIONE ESTA LINHA
                });

                alert("Medic registered successfully")
            } else {
                const medicDocRef = doc(db, "users", id_medic);
                await updateDoc(medicDocRef, {
                    name: name,
                    email: email,
                    telephone: telephone,
                    nif: nif,
                    cfm: cfm,
                    service: service,
                })

                alert("Medic edited successfully")
            }

            router.push('admin/medic/medics')
        } catch (error) {
            console.error(error);
            !id_medic ? alert("An error occurred while creating medic") : alert("An error occurred while updating medic");
        }
    }

    useEffect(() => {
        let unsubscribe: Unsubscribe | null = null

        async function fetchHospitalServices() {
            const hospitalSnap = await getDocs(collection(db, 'hospital'));
            const hospitalData = hospitalSnap.docs[0]

            unsubscribe = listenServices(hospitalData.id, (services) => {
                setHospitalServices(services)
            })

            if (id_medic) {
                await getMedic(id_medic);
            } else {
                setName('');
                setEmail('');
                setTelephone('');
                setNif('');
                setCfm('');
                setService('');
            }
        }

        fetchHospitalServices();

        return () => {
            unsubscribe && unsubscribe();
        }
    }, [id_medic]);

    return (
        <ScrollView contentContainerStyle={styles.container}>
            <Header title="" backScreen={true} />
            <TitleCard icon="user-doctor" text={!id_medic ? "Add medic" : `Edit ${name}`} color="#FF4B63" />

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
            <View pointerEvents={!id_medic ? "auto" : "none"}>
                <Text style={{ fontWeight: "bold", marginLeft: 20, color: "#fff" }}>Email</Text>
                <TextInput
                    placeholder="Insert email..."
                    placeholderTextColor="grey"
                    style={[styles.textInput, { backgroundColor: !id_medic ? "white" : "#e5e5e5" }]}
                    value={email}
                    onChangeText={setEmail}
                    editable={!id_medic}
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
            <View>
                <Text style={{ fontWeight: "bold", marginLeft: 20, color: "#fff" }}>NIF</Text>
                <TextInput
                    placeholder="Insert NIF..."
                    placeholderTextColor="grey"
                    keyboardType="numeric"
                    style={styles.textInput}
                    value={nif}
                    onChangeText={setNif}
                />
            </View>
            <View>
                <Text style={{ fontWeight: "bold", marginLeft: 20, color: "#fff" }}>CFM</Text>
                <TextInput
                    placeholder="Insert CFM..."
                    placeholderTextColor="grey"
                    keyboardType="numeric"
                    style={styles.textInput}
                    value={cfm}
                    onChangeText={setCfm}
                />
            </View>
            <View>
                <Text style={{ fontWeight: "bold", marginLeft: 20, color: "#fff" }}>Service</Text>
                <Picker
                    dropdownIconColor="#000"
                    style={styles.picker}
                    selectedValue={service}
                    onValueChange={(itemValue) => setService(itemValue)}
                >
                    <Picker.Item label="Select a service..." value="" />
                    {hospitalServices?.map(service => (
                        <Picker.Item
                            key={service.id}
                            label={service.name}
                            value={service.id}
                        />
                    ))}
                </Picker>
            </View>

            <CustomButtom
                text={!id_medic ? "Create account" : "Edit medic"}
                style_button={[styles.saveButton, { marginBottom: 10, backgroundColor: !id_medic ? "#4cd14e" : "#4c86d1ff" }]}
                style_text={{ fontWeight: "bold" }}
                onPress={saveMedic}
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
