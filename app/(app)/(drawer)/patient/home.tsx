import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import Header from "../../../../components/Header";
import HomeCard from "../../../../components/HomeCard";
import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../../../../firebase.config";

const router = useRouter();

export default function PatientHome() {
    return (
        <View style={[styles.container, {backgroundColor: '#282828'}]}>
            <Header title="Home"/>
            <HomeCard icon='calendar-days' text="Consult history" style_button={{ backgroundColor: "#4B9FFF" }} onPress={() => router.push('patient/history')} />
            <HomeCard icon='heart-circle-plus' text="Manage requests" style_button={{ backgroundColor: "#FF4B63" }} onPress={() => router.push('patient/requests')} />
            <HomeCard icon='comment-dots' text="Manage chats" style_button={{ backgroundColor: "#5BDE4F" }} onPress={() => router.push('patient/chats')} />
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
      flex: 1,
      alignItems: "center",
      gap: 10,
    }
})