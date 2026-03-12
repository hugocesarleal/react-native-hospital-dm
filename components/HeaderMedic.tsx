import { Dimensions, Pressable, StyleSheet, Text, View } from "react-native";
import Logo from '../images/app_hospitalar.svg';
import { DrawerActions } from "@react-navigation/native";
import { useNavigation } from "expo-router";
import { FontAwesome6 } from "@expo/vector-icons";

const { width, height } = Dimensions.get('screen')

export default function Header(props: {
    title: string;
    onMenu?: () => void;
}) {

    const navigation = useNavigation();

    const openMenu = () => {
        navigation.dispatch(DrawerActions.openDrawer());
    };


    return (
        <View style={styles.container}>
            <Pressable onPress={() => openMenu()}>
                <FontAwesome6 name="bars" size={20} color="white" />
            </Pressable>
            <Logo width={100} />
            <Text style={styles.title}>{props.title}</Text>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        width: "100%",
        paddingVertical: 10,
        paddingHorizontal: 18,
        backgroundColor: "#252229ff",
        flexDirection: "row",
        alignItems: "center",
        gap: 15
    },
    title: {
        color: "white",
        fontSize: 25,
        fontWeight: "bold",
    }
});