import { FontAwesome6 } from "@expo/vector-icons";
import { Dimensions, StyleSheet, Text, View } from "react-native";
import { responsiveSize } from "../utils/responsiveSize";

const { width } = Dimensions.get('screen')

export default function TitleCard(props: {
    icon?: string;
    text?: string;
    color?: string;
}) {

    return (
        <View style={[styles.card, {backgroundColor: props.color}]}>
            <FontAwesome6 name={props.icon} size={responsiveSize(22)} />
            <Text style={styles.text}>{props.text}</Text>
        </View>
    )
}
const styles = StyleSheet.create({
    card: {
        width: width * 0.55,
        paddingVertical: 10,
        borderRadius: 10,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
        shadowColor: '#000',
        shadowOffset: {width: 2, height: 2},
        shadowOpacity: 0.2,
        shadowRadius: 5
    },
    text: {
        fontWeight: "bold",
        fontSize: responsiveSize(20)
    },
});