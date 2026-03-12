import { useEffect, useState } from "react";
import { Dimensions, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Picker } from '@react-native-picker/picker';
import Header from "../../../../components/Header";
import AccordionCard from "../../../../components/AccordionCard";
import CustomButton from "../../../../components/CustomButton";
import TitleCard from "../../../../components/TItleCard";
import { addDoc, collection, deleteDoc, doc, getDocs, onSnapshot, orderBy, query, updateDoc } from "firebase/firestore";
import { db } from "../../../../firebase.config";
import { ActivityIndicator } from "react-native";
import { HospitalServices } from "../../../../interfaces/HospitalService";
import { HospitalWards } from "../../../../interfaces/HospitalWards";
import { HospitalBeds } from "../../../../interfaces/HospitalBeds";
import listenServices from "../../../../utils/listenServices";
import listenWards from "../../../../utils/listerWards";
import listenBeds from "../../../../utils/listenBeds";

const { width } = Dimensions.get("screen");

export default function AdminHospital() {
    const [openCard, setOpenCard] = useState<string | null>(null);

    const [selectedService, setSelectedService] = useState("");
    const [serviceName, setServiceName] = useState("")

    const [selectedWard, setSelectedWard] = useState("");
    const [wardName, setWardName] = useState("")
    const [wardService, setWardService] = useState("")

    const [selectedBed, setSelectedBed] = useState("");
    const [bedName, setBedName] = useState("")
    const [bedWardId, setBedWardId] = useState("")

    const [hospital, setHospital] = useState<any>(null);
    const [hospitalName, setHospitalName] = useState("");
    const [hospitalServices, setHospitalServices] = useState<HospitalServices[] | []>();
    const [HospitalWards, setHospitalWards] = useState<HospitalWards[] | []>();
    const [HospitalBeds, setHospitalBeds] = useState<HospitalBeds[] | []>();

    const toggle = (key: string) => {
        setOpenCard(openCard === key ? null : key);
    };



    async function manageService(operation: string, hospital_id: string, service_name: string, service_id?: string) {
        if (operation === 'save') {
            const servicesColRef = collection(db, "hospital", hospital_id, "services");
            await addDoc(servicesColRef, {
                name: service_name
            })
            setSelectedService(service_name)
            setServiceName(service_name)
        } else if (operation === 'edit' && service_id) {
            const serviceDocRef = doc(db, "hospital", hospital_id, "services", service_id);
            await updateDoc(serviceDocRef, {
                name: service_name
            })
            setSelectedService(service_name)
            setServiceName(service_name)
        } else if (operation === 'delete' && service_id) {
            const serviceDocRef = doc(db, "hospital", hospital_id, "services", service_id);
            await deleteDoc(serviceDocRef)
            setSelectedService('')
            setServiceName('')
        }
    }

    async function manageWards(operation: string, hospital_id: string, ward_name: string, ward_service: string, ward_id?: string) {
        console.log(ward_service);

        if (operation === 'save') {
            const wardsColRef = collection(db, "hospital", hospital_id, "wards");
            await addDoc(wardsColRef, {
                name: ward_name,
                service: ward_service
            })
        } else if (operation === 'edit' && ward_id) {
            const wardDocRef = doc(db, "hospital", hospital_id, "wards", ward_id);
            await updateDoc(wardDocRef, {
                name: ward_name,
                service: ward_service
            })
        } else if (operation === 'delete' && ward_id) {
            const wardDocRef = doc(db, "hospital", hospital_id, "wards", ward_id);
            await deleteDoc(wardDocRef)
        }
        setSelectedWard('')
        setWardName('')
        setWardService('')
    }

    async function manageBeds(operation: string, hospital_id: string, bed_name: string, ward_id: string, bed_id?: string) {
        if (operation === 'save') {
            const bedsColRef = collection(db, "hospital", hospital_id, "beds");
            await addDoc(bedsColRef, {
                name: bed_name,
                ward_id: ward_id,
                occupied: false
            })
            setSelectedBed(bed_name)
            setBedName(bed_name)
            setBedWardId(ward_id)
        } else if (operation === 'edit' && bed_id) {
            const bedDocRef = doc(db, "hospital", hospital_id, "beds", bed_id);
            await updateDoc(bedDocRef, {
                name: bed_name,
                ward_id: ward_id
            })
            setSelectedBed(bed_name)
            setBedName(bed_name)
            setBedWardId(ward_id)
        } else if (operation === 'delete' && bed_id) {
            const bedDocRef = doc(db, "hospital", hospital_id, "beds", bed_id);
            await deleteDoc(bedDocRef)
            setSelectedBed('')
            setBedName('')
            setBedWardId('')
        }
    }

    useEffect(() => {
        let unsubscribes: (() => void)[] = [];

        async function fetchHospital() {
            const hospitalSnap = await getDocs(collection(db, 'hospital'));
            const hospitalData = hospitalSnap.docs[0]
            setHospital(hospitalData);
            setHospitalName(hospitalData.data().name)

            unsubscribes.push(listenServices(hospitalData.id, (services) => {
                setHospitalServices(services)
            }))
            unsubscribes.push(listenWards(hospitalData.id, (wards) => {
                setHospitalWards(wards)
            }))
            unsubscribes.push(listenBeds(hospitalData.id, (beds) => {
                setHospitalBeds(beds)
            }))
        }

        fetchHospital();

        return () => {
            unsubscribes.forEach(unsub => unsub && unsub());
        }
    }, []);


    if (!hospital) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color="#4B9FFF" />
                <Text>Loading...</Text>
            </View>
        );
    }

    return (
        <ScrollView contentContainerStyle={styles.container}>
            <Header title="" backScreen={true} />
            <TitleCard icon="hospital" text="Manage hospital" color="#4B9FFF" />

            <View style={{ flexDirection: 'row', gap: 5, justifyContent: "center", alignItems: "center" }}>
                <View style={{ width: "100%" }}>
                    <Text style={{ fontWeight: "bold", marginLeft: 20, color: "#fff" }}>Name</Text>
                    <TextInput
                        placeholder="Hospital name"
                        placeholderTextColor="grey"
                        style={styles.textInput}
                        value={hospitalName}
                        onChangeText={setHospitalName}
                    />
                </View>
                <View>
                    <CustomButton
                        text="Save"
                        style_button={[styles.saveButton, { marginTop: 17, padding: 8, width: "110%" }]}
                        style_text={{ fontWeight: "bold" }}
                        onPress={async () => {
                            const hospitalDocRef = doc(db, "hospital", hospital.id);
                            await updateDoc(hospitalDocRef, {
                                name: hospitalName
                            })
                        }}
                    />
                </View>
            </View>

            {/* ACCORDION SERVICES */}
            <AccordionCard
                icon="briefcase-medical"
                title="Manage services"
                expanded={openCard === "services"}
                onPress={() => toggle("services")}
                color="#4B9FFF"
            >
                <View style={{ width: "100%", alignItems: "center" }}>
                    <View style={{ width: "80%" }}>
                        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, marginTop: 10 }}>
                            <View style={{ flex: 1 }}>
                                <Text style={{ fontWeight: "bold", marginLeft: 20 }}>Service</Text>
                                <Picker
                                    selectedValue={selectedService}
                                    onValueChange={(itemValue) => {
                                        setSelectedService(itemValue)
                                        setServiceName(itemValue === "" ? "" : itemValue)
                                    }}
                                    dropdownIconColor="#000"
                                    style={styles.picker}
                                >
                                    <Picker.Item label="Create new service" value="" />
                                    {hospitalServices?.map(service => (
                                        <Picker.Item
                                            key={service.id}
                                            label={service.name}
                                            value={service.name}
                                        />
                                    ))}
                                </Picker>
                            </View>
                        </View>
                        <Text style={{ fontWeight: "bold", marginLeft: 20, marginTop: 10 }}>Name</Text>
                        <TextInput
                            placeholder={selectedService !== "" ? hospitalServices?.find(service => service.name === selectedService)?.name : "Insert name..."}
                            placeholderTextColor="grey"
                            style={styles.textInput}
                            value={serviceName}
                            onChangeText={setServiceName}
                        />
                        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", margin: 10, gap: 10 }}>
                            <CustomButton
                                text={selectedService !== "" ? "Edit" : "Save"}
                                style_button={[styles.accordionButton, { backgroundColor: selectedService !== "" ? "#4c86d1ff" : "#4cd14e" }]}
                                style_text={{ fontWeight: "bold" }}
                                onPress={() => manageService(selectedService !== "" ? "edit" : "save", hospital.id, serviceName, hospitalServices?.find(s => s.name === selectedService)?.id)}
                            />
                            <CustomButton
                                text="Inactivate"
                                style_button={[styles.accordionButton, { backgroundColor: "#FCFF56" }]}
                                style_text={{ fontWeight: "bold" }}
                                onPress={() => manageService("delete", hospital.id, serviceName, hospitalServices?.find(s => s.name === selectedService)?.id)}
                            />
                            <CustomButton
                                text="Delete"
                                style_button={[styles.accordionButton, { backgroundColor: "#FF5656" }]}
                                style_text={{ fontWeight: "bold" }}
                                onPress={() => manageService("delete", hospital.id, serviceName, hospitalServices?.find(s => s.name === selectedService)?.id)}
                            />
                        </View>
                    </View>
                </View>
            </AccordionCard >

            {/* ACCORDION WARDS */}
            <AccordionCard
                icon="door-closed"
                title="Manage wards"
                expanded={openCard === "wards"}
                onPress={() => toggle("wards")}
                color="#ffee51ff"
            >
                <View style={{ width: "100%", alignItems: "center" }}>
                    <View style={{ width: "80%" }}>
                        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, marginTop: 10 }}>
                            <View style={{ flex: 1 }}>
                                <Text style={{ fontWeight: "bold", marginLeft: 20 }}>Ward</Text>
                                <Picker
                                    selectedValue={selectedWard}
                                    onValueChange={(itemValue) => {
                                        setSelectedWard(itemValue)
                                        setWardName(itemValue === "" ? "" : HospitalWards?.find(ward => ward.id == itemValue)?.name ?? "")
                                        setWardService(itemValue === "" ? "" : HospitalWards?.find(ward => ward.id == itemValue)?.service ?? "")
                                    }}
                                    dropdownIconColor="#000"
                                    style={styles.picker}
                                >
                                    <Picker.Item label="Create new ward" value="" />
                                    {HospitalWards?.map(ward => (
                                        <Picker.Item
                                            key={ward.id}
                                            label={ward.name}
                                            value={ward.id}
                                        />
                                    ))}
                                </Picker>
                            </View>
                        </View>
                        <Text style={{ fontWeight: "bold", marginLeft: 20, marginTop: 10 }}>Name</Text>
                        <TextInput
                            placeholder={selectedWard !== "" ? HospitalWards?.find((ward) => ward.name === selectedWard)?.name : "Insert name..."}
                            placeholderTextColor="grey"
                            style={styles.textInput}
                            value={wardName}
                            onChangeText={setWardName}
                        />
                        <View style={{ flex: 1 }}>
                            <Text style={{ fontWeight: "bold", marginLeft: 20 }}>Service</Text>
                            <Picker
                                selectedValue={wardService}
                                onValueChange={(itemValue) => {
                                    setWardService(itemValue)
                                }}
                                dropdownIconColor="#000"
                                style={styles.picker}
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
                        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", margin: 10, gap: 10 }}>
                            <CustomButton
                                text={selectedWard !== "" ? "Edit" : "Save"}
                                style_button={[styles.accordionButton, { backgroundColor: selectedWard !== "" ? "#4c86d1ff" : "#4cd14e" }]}
                                style_text={{ fontWeight: "bold" }}
                                onPress={() => manageWards(selectedWard !== "" ? "edit" : "save", hospital.id, wardName, wardService, selectedWard)} />
                            <CustomButton
                                text="Inactivate"
                                style_button={[styles.accordionButton, { backgroundColor: "#FCFF56" }]}
                                style_text={{ fontWeight: "bold" }}
                                onPress={() => manageWards("delete", hospital.id, wardName, wardService, selectedWard)}
                            />
                            <CustomButton
                                text="Delete"
                                style_button={[styles.accordionButton, { backgroundColor: "#FF5656" }]}
                                style_text={{ fontWeight: "bold" }}
                                onPress={() => manageWards("delete", hospital.id, wardName, wardService, selectedWard)}
                            />
                        </View>
                    </View>
                </View>
            </AccordionCard>

            {/* ACCORDION BEDS */}
            <AccordionCard
                icon="bed"
                title="Manage beds"
                expanded={openCard === "beds"}
                onPress={() => toggle("beds")}
                color="#FF5656"
            >
                <View style={{ width: "100%", alignItems: "center" }}>
                    <View style={{ width: "80%" }}>
                        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, marginTop: 10 }}>
                            <View style={{ flex: 1 }}>
                                <Text style={{ fontWeight: "bold", marginLeft: 20 }}>Bed</Text>
                                <Picker
                                    selectedValue={selectedBed}
                                    onValueChange={(itemValue) => {
                                        setSelectedBed(itemValue)
                                        setBedName(itemValue === "" ? "" : itemValue)
                                        setBedWardId(HospitalBeds?.find(bed => bed.name === itemValue)?.ward_id?.toString() ?? "");

                                    }}
                                    dropdownIconColor="#000"
                                    style={styles.picker}
                                >
                                    <Picker.Item label="Create new bed" value="" />
                                    {HospitalBeds?.map(bed => (
                                        <Picker.Item
                                            key={bed.id}
                                            label={bed.name}
                                            value={bed.name}
                                        />
                                    ))}
                                </Picker>
                            </View>
                        </View>
                        <Text style={{ fontWeight: "bold", marginLeft: 20, marginTop: 10 }}>Name</Text>
                        <TextInput
                            placeholder={selectedBed !== "" ? HospitalBeds?.find((bed) => bed.name === selectedBed)?.name : "Insert name..."}
                            placeholderTextColor="grey"
                            style={styles.textInput}
                            value={bedName}
                            onChangeText={setBedName}
                        />
                        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, marginTop: 10 }}>
                            <View style={{ flex: 1 }}>
                                <Text style={{ fontWeight: "bold", marginLeft: 20 }}>Ward</Text>
                                <Picker
                                    selectedValue={bedWardId}
                                    onValueChange={(itemValue) => {
                                        setBedWardId(itemValue)
                                    }}
                                    dropdownIconColor="#000"
                                    style={styles.picker}
                                >
                                    <Picker.Item label="Choose a ward to link..." value="" />
                                    {HospitalWards?.map(ward => (
                                        <Picker.Item
                                            key={ward.id}
                                            label={ward.name}
                                            value={ward.id}
                                        />
                                    ))}
                                </Picker>
                            </View>
                        </View>
                        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", margin: 10, gap: 10 }}>
                            <CustomButton
                                text={selectedBed !== "" ? "Edit" : "Save"}
                                style_button={[styles.accordionButton, { backgroundColor: selectedBed !== "" ? "#4c86d1ff" : "#4cd14e" }]}
                                style_text={{ fontWeight: "bold" }}
                                onPress={() => manageBeds(selectedBed !== "" ? "edit" : "save", hospital.id, bedName, bedWardId, HospitalBeds?.find(b => b.name === selectedBed)?.id)}
                            />
                            <CustomButton
                                text="Inactivate"
                                style_button={[styles.accordionButton, { backgroundColor: "#FCFF56" }]}
                                style_text={{ fontWeight: "bold" }}
                                onPress={() => manageBeds("delete", hospital.id, bedName, bedWardId, HospitalBeds?.find(b => b.name === selectedBed)?.id)}
                            />
                            <CustomButton
                                text="Delete"
                                style_button={[styles.accordionButton, { backgroundColor: "#FF5656" }]}
                                style_text={{ fontWeight: "bold" }}
                                onPress={() => manageBeds("delete", hospital.id, bedName, bedWardId, HospitalBeds?.find(b => b.name === selectedBed)?.id)}
                            />
                        </View>
                    </View>
                </View>
            </AccordionCard>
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
        width: "100%",
        backgroundColor: 'white'
    },
    saveButton: {
        backgroundColor: "#4cd14e",
        padding: 10,
        borderRadius: 8,
        width: 100,
        alignItems: "center"
    },
    picker: {
        padding: 12,
        borderWidth: 2,
        borderColor: "#d1d1d1ff",
        borderRadius: 8,
        backgroundColor: 'white',
        width: '100%'
    },
    accordionButton: {
        padding: 5,
        borderRadius: 8,
        width: 100,
        alignItems: "center"
    }
});
