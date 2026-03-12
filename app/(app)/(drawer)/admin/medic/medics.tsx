import { ActivityIndicator, Dimensions, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import Header from "../../../../../components/Header";
import AddButton from "../../../../../components/addButton";
import UserCard from "../../../../../components/UserCard";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import TitleCard from "../../../../../components/TItleCard";
import { Medic } from "../../../../../interfaces/Medic";
import { collection, deleteDoc, doc, getDocs, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { db } from "../../../../../firebase.config";
import { Unsubscribe } from "firebase/auth";

const { width } = Dimensions.get("screen");

export default function AdminMedics() {
    const [medics, setMedics] = useState<Medic[]>([]);

    const router = useRouter();

    function listenMedics() {
        const medicsColRef = query(collection(db, "users"), where("role", "==", "medic"), orderBy("name"));

        return onSnapshot(medicsColRef, (snapshot) => {
            const medics = snapshot.docs.map(doc => {
                const data = doc.data() as Omit<Medic, "id">
                return { id: doc.id, ...data }
            })

            setMedics(medics);
        })
    }

    useEffect(() => {
        let unsubscribe: Unsubscribe | null = null;

        unsubscribe = listenMedics();

        return () => {
            unsubscribe && unsubscribe();
        }
    }, [])

    const [search, setSearch] = useState('');
    const filteredMedics = medics?.filter(medic => medic.name.toLowerCase().includes(search.toLowerCase()));

    const [openDropdown, setOpenDropdown] = useState<string | null>(null);
    const toggleDropdown = (medicName: string) => {
        setOpenDropdown(openDropdown === medicName ? null : medicName);
    };
    const closeDropdown = () => {
        setOpenDropdown(null);
    };
    const handleOptionAction = (action: () => void) => {
        setOpenDropdown(null);
        action();
    };

    const removeMedic = (id: string) => {
        const medicDocRef = doc(db, "users", id)
        deleteDoc(medicDocRef);
    }

    if (!medics) {
            return (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <ActivityIndicator size="large" color="#4B9FFF" />
                    <Text>Loading...</Text>
                </View>
            );
        }

    return (
        <ScrollView contentContainerStyle={styles.container} onTouchStart={closeDropdown}>
            <Header title="" backScreen={true} />
            <TitleCard icon="user-doctor" text="Manage medics" color="#FF4B63" />
            <View style={{ alignItems: "center", justifyContent: "center" }}>
                <View style={{ width: width * 0.7 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, marginTop: 10 }}>
                        <AddButton onPress={() => router.push('admin/medic/manage-medic')} />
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
            {filteredMedics?.map((medic, index) => (
                <View key={medic.name} style={[styles.userCardContainer, { zIndex: 10000 - index }]}>
                    <UserCard
                        key={medic.name}
                        icon="circle-user"
                        text={medic.name}
                        options={
                            [
                                { label: 'Edit', action: () => router.push({ pathname: 'admin/medic/manage-medic', params: { id_medic: medic.id } }) },
                                { label: 'Delete', action: () => medic.id && removeMedic(medic.id) },
                            ]
                        }
                        isOpen={openDropdown === medic.name}
                        onToggle={() => toggleDropdown(medic.name)}
                        onOptionAction={handleOptionAction} />
                </View>
            ))}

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
        width: '100%',
        backgroundColor: 'white'
    },
    userCardContainer: {
        zIndex: 9999,
    }
});
