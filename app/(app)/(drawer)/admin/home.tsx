import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import Header from "../../../../components/Header";
import HomeCard from "../../../../components/HomeCard";
import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../../../../firebase.config";

const router = useRouter();

export default function AdminHome() {
    // useEffect(() => {
    //     const unsub = onAuthStateChanged(auth, (user) => {
    //         console.log("Usuário logado:", user);
    //     });

    //     return () => unsub();
    // }, []);

    return (
        <View style={styles.container}>
            <Header title="Home" onMenu={() => { }} />
            <HomeCard icon='hospital' text="Manage hospital" style_button={{ backgroundColor: "#4B9FFF" }} onPress={() => router.push('admin/hospital')} />
            <HomeCard icon='user-doctor' text="Manage medics" style_button={{ backgroundColor: "#FF4B63" }} onPress={() => router.push('admin/medic/medics')} />
            <HomeCard icon='user-injured' text="Manage patients" style_button={{ backgroundColor: "#5BDE4F" }} onPress={() => router.push('admin/patient/patients')} />
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: "center",
        gap: 10,
        backgroundColor: '#282828'
    }
})