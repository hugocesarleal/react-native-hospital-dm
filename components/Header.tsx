import { Pressable, StyleSheet, Text, View } from "react-native";
import Logo from '../images/app_hospitalar.svg';
import { DrawerActions } from "@react-navigation/native";
import { useNavigation, useRouter } from "expo-router";
import { FontAwesome6 } from "@expo/vector-icons";
import { responsiveSize } from "../utils/responsiveSize";
import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "../firebase.config";
import { doc, getDoc } from "firebase/firestore";

const router = useRouter();

export default function Header(props: {
    title: string;
    backScreen?: boolean;
}) {

    const [role, setRole] = useState('');

    useEffect(() => {
        const unsub = onAuthStateChanged(auth, async (user) => {
            if (user) {
                const snap = await getDoc(doc(db, "users", user.uid));
                const role = snap.data()?.role;
                setRole(role);
            }
            return unsub;
        })
    }, []);

    const navigation = useNavigation();

    const openMenu = () => {
        navigation.dispatch(DrawerActions.openDrawer());
    };


    return (
        <View style={styles.container}>
            <Pressable onPress={() => openMenu()}>
                <FontAwesome6 name="bars" size={20} color="white" />
            </Pressable>
            {props.backScreen &&
                <Pressable onPress={() => router.back()}>
                    <FontAwesome6 name="arrow-left" size={15} color="white" />
                </Pressable>
            }
            <Pressable onPress={() => router.push(`${role}/home`)}>
                <Logo width={responsiveSize(90)} />
            </Pressable>
            <Text style={styles.title}>{props.title}</Text>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        width: "100%",
        paddingVertical: responsiveSize(2),
        paddingHorizontal: 18,
        backgroundColor: "#252229ff",
        flexDirection: "row",
        alignItems: "center",
        gap: 15
    },
    title: {
        color: "white",
        fontSize: responsiveSize(22),
        fontWeight: "bold",
    }
});