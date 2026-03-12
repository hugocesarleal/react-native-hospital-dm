import React, { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { StyleSheet, View, ActivityIndicator } from "react-native";
import Header from "../../../../components/HeaderMedic";
import HomeCard from "../../../../components/HomeCard-FW6";
import HomeCardIon from "../../../../components/HomeCard-Ionicons";
import HomeCardFW5 from "../../../../components/HomeCard-FW5";

// Backend Imports
import { auth, db } from "../../../../firebase.config";
import { doc, getDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";

export default function DoctorHome() {
    const router = useRouter();
    const [doctorName, setDoctorName] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                try {
                    const docRef = doc(db, "users", user.uid);
                    const docSnap = await getDoc(docRef);

                    if (docSnap.exists()) {
                        setDoctorName(docSnap.data().name);
                    }
                } catch (error) {
                    console.error("Error fetching doctor profile:", error);
                } finally {
                    setLoading(false);
                }
            } else {
                // Se não houver usuário, o _layout deve lidar com o redirecionamento, 
                // mas paramos o loading aqui para não travar a tela.
                setLoading(false);
            }
        });

        return () => unsubscribe();
    }, []);

    if (loading) {
        return (
            <View style={[styles.container, { justifyContent: 'center' }]}>
                <ActivityIndicator size="large" color="#5BDE4F" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* Exibe o nome do médico se disponível, caso contrário mostra o padrão */}
            <Header title={doctorName ? `Hello, ${doctorName}` : "Health2GO"} onMenu={() => {}}/>
            
            <HomeCard 
                icon='user-injured' 
                text="Manage patients" 
                style_button={{backgroundColor: "#F3DD38"}} 
                onPress={() => router.push("/medic/patients")}
            />
            
            <HomeCardFW5 
                icon='heartbeat' 
                text="Manage requests" 
                style_button={{backgroundColor: "#FF4B63"}} 
                onPress={() => router.push("/medic/requests")}
            />
            
            <HomeCard 
                icon='book-medical' 
                text="Manage diaries" 
                style_button={{backgroundColor: "#4B9FFF"}} 
                onPress={() => router.push("/medic/diaries")}
            />
            
            <HomeCardIon 
                icon='chatbubble-ellipses' 
                text="Go to chats" 
                style_button={{backgroundColor: "#5BDE4F"}} 
                onPress={() => router.push("/medic/chats")}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        alignItems: "center",
        gap: 10,
        flex: 1, 
        backgroundColor: '#282828'
    }
})